import { describe, expect, it } from "vitest";
import { computeMetrics, type StepRow } from "@/eval/metrics";

const row = (label: StepRow["label"], predicted: StepRow["predicted"], safety_critical = false): StepRow => ({ clip: "c", step_id: "s", safety_critical, label, predicted, evidence: "" });

describe("eval metrics", () => {
  it("computes agreement, critical-skip recall, cannot_tell rate and confusion", () => {
    const m = computeMetrics([row("observed", "observed"), row("skipped", "skipped", true), row("skipped", "observed", true), row("observed", "cannot_tell")]);
    expect(m.per_step_agreement).toBe(0.5);
    expect(m.critical_skip_recall).toBe(0.5);
    expect(m.cannot_tell_rate).toBe(0.25);
    expect(m.confusion.skipped.observed).toBe(1);
    expect(m.n_steps).toBe(4);
  });
  it("returns nulls on an empty run", () => {
    const m = computeMetrics([]);
    expect(m.per_step_agreement).toBeNull();
    expect(m.critical_skip_recall).toBeNull();
  });
});
