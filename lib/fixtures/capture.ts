import { SEEDED_SOPS } from "../sops";
import type { StepGraph } from "../schemas";

/** Mock-mode Capture output for the three seeded master videos only: the seeded steps, labelled "Pre-computed (mock)". */
export function captureFixture(taskKey: string): StepGraph | null {
  const sop = SEEDED_SOPS.find((s) => s.task_key === taskKey);
  return sop ? { task: sop.name_en, steps: sop.steps } : null;
}
