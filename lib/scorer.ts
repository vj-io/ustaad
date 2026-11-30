import type { Step, StepResult, Verdict } from "./schemas";

export type ScoreResult = "pass" | "fail" | "review";

export interface ScorerInput {
  steps: Pick<Step, "id" | "safety_critical">[];
  results: Pick<StepResult, "step_id" | "verdict">[];
  video_quality: "ok" | "poor";
  human?: Record<string, Verdict>;
}

/** ARCHITECTURE §6. Pure, no model calls. A step with no result counts as cannot_tell. */
export function score(input: ScorerInput): { score: number; result: ScoreResult } {
  const byId = new Map(input.results.map((r) => [r.step_id, r.verdict]));
  const effective = (id: string): Verdict => input.human?.[id] ?? byId.get(id) ?? "cannot_tell";
  const total = input.steps.length;
  const observed = input.steps.filter((s) => effective(s.id) === "observed").length;
  const value = total === 0 ? 0 : observed / total;
  const critical = input.steps.filter((s) => s.safety_critical);

  if (critical.some((s) => effective(s.id) === "skipped")) return { score: value, result: "fail" };
  if (critical.some((s) => effective(s.id) === "cannot_tell")) return { score: value, result: "review" };
  if (input.video_quality === "poor") return { score: value, result: "review" };
  if (value >= 0.8) return { score: value, result: "pass" };
  return { score: value, result: "fail" };
}
