import hi from "@/messages/demo.hi.json";
import en from "@/messages/demo.en.json";
import type { StepResult } from "./schemas";

export type DemoLang = "hi" | "en";
export type DemoMessages = Record<string, string>;
export const DEMO_MESSAGES: Record<DemoLang, DemoMessages> = { hi, en };

export const CHAPTER_COUNT = 6;
export const SKIP_CLIP = "trainee_caliper_skip_1";
export const PASS_CLIP = "trainee_caliper_correct_1";
/** Muted seeded videos play this fast so the whole tour fits in about 2 minutes. */
export const FAST_RATE = 3;
/** Pause after a chapter finishes before auto-advancing. */
export const HOLD_MS = 2500;

export function demoT(m: DemoMessages, fallback: DemoMessages = DEMO_MESSAGES.en) {
  return (key: string, vars?: Record<string, string | number>) => {
    let s = m[key] ?? fallback[key] ?? key;
    for (const [k, v] of Object.entries(vars ?? {})) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
}

export const clampChapter = (i: number) => Math.max(0, Math.min(CHAPTER_COUNT - 1, i));

/** 0..1 share of a step bar that is filled at video time t. */
export function fill(t: number, start: number, end: number): number {
  return Math.min(1, Math.max(0, (t - start) / Math.max(end - start, 0.001)));
}

/**
 * Where in the trainee video each skipped step should have happened: the start of the next
 * step that was heard, else the end of the previous one, else 0.
 */
export function skipPoints(results: Pick<StepResult, "step_id" | "verdict" | "t_start" | "t_end">[]): { step_id: string; at: number }[] {
  return results.flatMap((r, i) => {
    if (r.verdict !== "skipped") return [];
    const next = results.slice(i + 1).find((x) => x.t_start !== null);
    const prev = results.slice(0, i).reverse().find((x) => x.t_end !== null);
    return [{ step_id: r.step_id, at: next?.t_start ?? prev?.t_end ?? 0 }];
  });
}

/** Changes exactly one character in the middle of the JWT payload, so the signature no longer matches. */
export function tamperToken(jwt: string): { token: string; index: number; from: string; to: string } {
  const [h, p, s] = jwt.split(".");
  const i = Math.floor(p.length / 2);
  const from = p[i];
  const to = from === "A" ? "B" : "A";
  return { token: [h, p.slice(0, i) + to + p.slice(i + 1), s].join("."), index: h.length + 1 + i, from, to };
}
