import { z } from "zod";

/** Single gateway for every model call: timeout, one retry, ₹ cost log, daily budget cap. */
export const MODELS = {
  video: process.env.MODEL_VIDEO ?? "gemini-3.8-flash",
  cheap: process.env.MODEL_CHEAP ?? "gemini-3.5-flash-lite",
  stt: process.env.MODEL_STT ?? "saaras:v4",
  tts: process.env.MODEL_TTS ?? "bulbul:v4-flash",
};

export type AiMode = "gemini" | "narration";

export function aiMode(): AiMode {
  return process.env.AI_MODE === "real" && process.env.GEMINI_API_KEY ? "gemini" : "narration";
}

export class BudgetExceeded extends Error {}

// ponytail: in-memory per-instance spend ledger; move to the store if several instances must share one cap.
const spend = { day: "", inr: 0 };

export function budgetInr(): number {
  return Number(process.env.DAILY_AI_BUDGET_INR ?? 500);
}

export function spentTodayInr(now = new Date()): number {
  const day = now.toISOString().slice(0, 10);
  return spend.day === day ? spend.inr : 0;
}

export function recordSpend(inr: number, now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  if (spend.day !== day) Object.assign(spend, { day, inr: 0 });
  spend.inr += inr;
}

export function assertBudget(estimateInr: number, now = new Date()) {
  if (spentTodayInr(now) + estimateInr > budgetInr()) throw new BudgetExceeded("Daily AI budget reached");
}

export function resetSpendForTests() {
  Object.assign(spend, { day: "", inr: 0 });
}

export interface CallResult<T> {
  value: T;
  cost_inr: number;
  latency_ms: number;
}

/** Runs `fn` with a timeout and one retry, enforcing and logging the budget. */
export async function callModel<T>(
  name: string,
  estimateInr: number,
  fn: (signal: AbortSignal) => Promise<T>,
  timeoutMs = 40_000,
): Promise<CallResult<T>> {
  assertBudget(estimateInr);
  const started = Date.now();
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const value = await fn(AbortSignal.timeout(timeoutMs));
      recordSpend(estimateInr);
      const latency_ms = Date.now() - started;
      console.info(JSON.stringify({ model_call: name, cost_inr: estimateInr, latency_ms, attempt }));
      return { value, cost_inr: estimateInr, latency_ms };
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`${name} failed`);
}

const GEMINI = "https://generativelanguage.googleapis.com";

/** Builds the Gemini Interactions request for one uploaded video (agentic processing, JSON output). */
export function buildGeminiVideoRequest(fileUri: string, prompt: string, schema: object, model = MODELS.video) {
  return {
    url: `${GEMINI}/v1beta/interactions`,
    init: {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY ?? "",
        "Api-Revision": "2026-05-20",
      },
      body: JSON.stringify({
        model,
        input: [
          { type: "video", uri: fileUri, mime_type: "video/mp4", processing: "agentic" },
          { type: "text", text: prompt },
        ],
        response_format: { type: "text", mime_type: "application/json", schema },
      }),
    },
  };
}

/** Finds the first string in a response body that parses as JSON matching `schema`. */
export function extractJson<T>(body: unknown, schema: z.ZodType<T>): T | null {
  const stack: unknown[] = [body];
  while (stack.length) {
    const v = stack.pop();
    if (typeof v === "string") {
      try {
        const parsed = schema.safeParse(JSON.parse(v));
        if (parsed.success) return parsed.data;
      } catch {
        /* not JSON */
      }
    } else if (v && typeof v === "object") stack.push(...Object.values(v));
  }
  return null;
}

/** Uploads a video through the Files API (resumable) and waits until it is ACTIVE. */
export async function geminiUpload(bytes: ArrayBuffer, signal: AbortSignal): Promise<string> {
  const key = process.env.GEMINI_API_KEY ?? "";
  const start = await fetch(`${GEMINI}/upload/v1beta/files`, {
    method: "POST",
    signal,
    headers: {
      "x-goog-api-key": key,
      "X-Goog-Upload-Protocol": "resumable",
      "X-Goog-Upload-Command": "start",
      "X-Goog-Upload-Header-Content-Length": String(bytes.byteLength),
      "X-Goog-Upload-Header-Content-Type": "video/mp4",
      "content-type": "application/json",
    },
    body: JSON.stringify({ file: { display_name: "ustaad-attempt" } }),
  });
  const uploadUrl = start.headers.get("x-goog-upload-url");
  if (!uploadUrl) throw new Error(`Gemini upload start failed (${start.status})`);
  const done = await fetch(uploadUrl, {
    method: "POST",
    signal,
    headers: { "X-Goog-Upload-Offset": "0", "X-Goog-Upload-Command": "upload, finalize" },
    body: bytes,
  });
  const file = z.object({ file: z.object({ uri: z.string(), name: z.string(), state: z.string().optional() }) }).parse(await done.json());
  let state = file.file.state ?? "PROCESSING";
  while (state === "PROCESSING") {
    await new Promise((r) => setTimeout(r, 2000));
    const poll = await fetch(`${GEMINI}/v1beta/${file.file.name}`, { headers: { "x-goog-api-key": key }, signal });
    state = z.object({ state: z.string() }).parse(await poll.json()).state;
  }
  if (state !== "ACTIVE") throw new Error(`Gemini file state ${state}`);
  return file.file.uri;
}

/** One structured call with a single repair attempt on schema failure. */
export async function geminiJson<T>(fileUri: string, prompt: string, jsonSchema: object, schema: z.ZodType<T>, signal: AbortSignal): Promise<T> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const p = attempt === 0 ? prompt : `${prompt}\n\nYour previous answer did not match the JSON schema. Return ONLY valid JSON.`;
    const { url, init } = buildGeminiVideoRequest(fileUri, p, jsonSchema);
    const res = await fetch(url, { ...init, signal });
    if (!res.ok) throw new Error(`Gemini ${res.status}`);
    const value = extractJson(await res.json(), schema);
    if (value) return value;
  }
  throw new Error("Gemini output failed schema validation twice");
}
