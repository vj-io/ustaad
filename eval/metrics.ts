import type { Verdict } from "../lib/schemas";

export const VERDICTS: Verdict[] = ["observed", "skipped", "out_of_order", "cannot_tell"];

export interface StepRow {
  clip: string;
  step_id: string;
  safety_critical: boolean;
  label: Verdict;
  predicted: Verdict;
  evidence: string;
}

export interface Metrics {
  n_steps: number;
  per_step_agreement: number | null;
  critical_skip_recall: number | null;
  cannot_tell_rate: number | null;
  confusion: Record<Verdict, Record<Verdict, number>>;
}

export function computeMetrics(rows: StepRow[]): Metrics {
  const confusion = Object.fromEntries(VERDICTS.map((l) => [l, Object.fromEntries(VERDICTS.map((p) => [p, 0]))])) as Record<Verdict, Record<Verdict, number>>;
  for (const r of rows) confusion[r.label][r.predicted]++;
  const n = rows.length;
  const critSkips = rows.filter((r) => r.safety_critical && r.label === "skipped");
  return {
    n_steps: n,
    per_step_agreement: n ? rows.filter((r) => r.label === r.predicted).length / n : null,
    critical_skip_recall: critSkips.length ? critSkips.filter((r) => r.predicted === "skipped").length / critSkips.length : null,
    cannot_tell_rate: n ? rows.filter((r) => r.predicted === "cannot_tell").length / n : null,
    confusion,
  };
}
