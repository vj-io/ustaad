import { afterEach, describe, expect, it, vi } from "vitest";
import { buildGeminiVideoRequest, geminiJson } from "@/lib/models";
import { AssessorOutput } from "@/lib/schemas";

const good = { results: [{ step_id: "s1", verdict: "observed", t_start: 1, t_end: 2, evidence: "wipes jaws" }], video_quality: "ok" };
const schema = { type: "object" };

afterEach(() => vi.unstubAllGlobals());

describe("gemini request builder (stubbed fetch, not live-tested)", () => {
  it("builds an Interactions call with an agentic video part and a JSON schema", () => {
    process.env.GEMINI_API_KEY = "test-key";
    const { url, init } = buildGeminiVideoRequest("files/abc", "grade it", schema, "gemini-3.8-flash");
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/interactions");
    expect(init.headers["x-goog-api-key"]).toBe("test-key");
    const body = JSON.parse(init.body);
    expect(body.model).toBe("gemini-3.8-flash");
    expect(body.input[0]).toMatchObject({ type: "video", uri: "files/abc", processing: "agentic" });
    expect(body.response_format).toMatchObject({ mime_type: "application/json", schema });
  });

  it("returns Zod-validated output and repairs once on a schema failure", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    const calls: string[] = [];
    const replies = [{ outputs: [{ text: '{"results": "nope"}' }] }, { outputs: [{ text: JSON.stringify(good) }] }];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      calls.push(String(init.body));
      expect(url).toContain("/v1beta/interactions");
      return new Response(JSON.stringify(replies[calls.length - 1]), { status: 200 });
    }));
    const out = await geminiJson("files/abc", "grade it", schema, AssessorOutput, AbortSignal.timeout(5000));
    expect(out.results[0].verdict).toBe("observed");
    expect(calls).toHaveLength(2);
    expect(calls[1]).toContain("did not match the JSON schema");
  });

  it("gives up after the repair attempt", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ outputs: [{ text: "not json" }] }), { status: 200 })));
    await expect(geminiJson("files/abc", "x", schema, AssessorOutput, AbortSignal.timeout(5000))).rejects.toThrow("schema validation twice");
  });
});
