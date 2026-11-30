import { describe, expect, it } from "vitest";
import { score } from "@/lib/scorer";

const steps = [
  { id: "s1", safety_critical: false },
  { id: "s2", safety_critical: true },
  { id: "s3", safety_critical: false },
  { id: "s4", safety_critical: false },
  { id: "s5", safety_critical: false },
];
const all = (v: "observed" | "skipped" | "cannot_tell" | "out_of_order") => steps.map((s) => ({ step_id: s.id, verdict: v }));
const withStep = (id: string, verdict: "observed" | "skipped" | "cannot_tell" | "out_of_order") =>
  all("observed").map((r) => (r.step_id === id ? { ...r, verdict } : r));

describe("scorer (ARCHITECTURE §6)", () => {
  it("rule 1: safety-critical skip fails even with a high score", () => {
    expect(score({ steps, results: withStep("s2", "skipped"), video_quality: "ok" })).toEqual({ score: 0.8, result: "fail" });
  });
  it("rule 2: safety-critical cannot_tell goes to review", () => {
    expect(score({ steps, results: withStep("s2", "cannot_tell"), video_quality: "ok" }).result).toBe("review");
  });
  it("rule 3: poor video goes to review", () => {
    expect(score({ steps, results: all("observed"), video_quality: "poor" }).result).toBe("review");
  });
  it("rule 4: score >= 0.80 passes", () => {
    expect(score({ steps, results: withStep("s3", "skipped"), video_quality: "ok" })).toEqual({ score: 0.8, result: "pass" });
  });
  it("rule 5: score below 0.80 fails", () => {
    const results = withStep("s3", "skipped").map((r) => (r.step_id === "s4" ? { ...r, verdict: "out_of_order" as const } : r));
    expect(score({ steps, results, video_quality: "ok" })).toEqual({ score: 0.6, result: "fail" });
  });
  it("human verdict replaces the model verdict", () => {
    expect(score({ steps, results: withStep("s2", "skipped"), video_quality: "ok", human: { s2: "observed" } })).toEqual({ score: 1, result: "pass" });
  });
  it("a missing result counts as cannot_tell", () => {
    expect(score({ steps, results: [], video_quality: "ok" }).result).toBe("review");
  });
});
