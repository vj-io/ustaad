import type { AssessorOutput, Segment, Step, StepResult } from "./schemas";

/** Devanagari-tolerant normalisation: drops nukta, chandrabindu/anusvara/visarga, matras, virama, punctuation. */
export function norm(s: string): string {
  return s
    .normalize("NFD")
    .toLowerCase()
    .replace(/[ऀ-ः़ा-ॏॕ-ॗॢॣ]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOP = new Set(
  ["के", "का", "की", "को", "से", "है", "हैं", "पर", "अब", "और", "या", "फिर", "जो", "वो", "नहीं", "रहा", "करो", "कर", "लो", "दो", "में", "the", "and", "to", "a"].map(norm),
);

/** Lighter normalisation that keeps matras (for retrieval, where matra-less words collide). */
export function normLight(s: string): string {
  return s
    .normalize("NFD")
    .toLowerCase()
    .replace(/[\u0900-\u0903\u093C]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokens(s: string, light = false): string[] {
  return (light ? normLight(s) : norm(s))
    .split(" ")
    .filter((t) => t.length >= 2 && !STOP.has(norm(t)));
}

function keywordHits(text: string, keywords: string[]): number {
  const matched = [...new Set(keywords.map(norm).filter(Boolean))].filter((k) => text.includes(k));
  return matched.filter((k) => !matched.some((o) => o !== k && o.includes(k))).length;
}

/** Score of a segment against a step: distinct keyword hits + 3 x share of the segment's words found in the step. */
function stepScore(segText: string, segTokens: string[], step: Step): number {
  const hits = keywordHits(segText, step.keywords ?? []);
  if (hits === 0) return 0;
  const vocab = new Set(tokens(`${step.quote} ${step.title_hi} ${step.title_en}`));
  const overlap = segTokens.length ? segTokens.filter((t) => vocab.has(t)).length / segTokens.length : 0;
  return hits + 3 * overlap;
}

// ponytail: a segment also counts for a runner-up step scoring >= 75% of the best (merged speech); tune on eval.
const SHARE = 0.75;

/** Narration check: grades a trainee attempt from its time-stamped narration only (no video model). */
export function assessFromNarration(segments: Segment[], steps: Step[]): AssessorOutput {
  if (segments.length === 0 || segments.every((s) => !s.text.trim())) {
    return {
      video_quality: "poor",
      results: steps.map((s) => ({ step_id: s.id, verdict: "cannot_tell", t_start: null, t_end: null, evidence: "No narration heard" })),
    };
  }
  const ordered = [...segments].sort((a, b) => a.t_start - b.t_start);
  const first = new Map<string, { idx: number; seg: Segment }>();

  ordered.forEach((seg, idx) => {
    const text = norm(seg.text);
    const segTokens = tokens(seg.text);
    const scores = steps.map((s) => stepScore(text, segTokens, s));
    const best = Math.max(...scores);
    if (best <= 0) return;
    steps.forEach((s, i) => {
      if (scores[i] >= best * SHARE && !first.has(s.id)) first.set(s.id, { idx, seg });
    });
  });

  const results: StepResult[] = steps.map((step, i) => {
    const m = first.get(step.id);
    const laterMatches = steps.slice(i + 1).map((s) => first.get(s.id)).filter((x) => x !== undefined);
    if (!m) {
      if (laterMatches.length > 0) {
        const next = laterMatches.reduce((a, b) => (a.idx <= b.idx ? a : b));
        return { step_id: step.id, verdict: "skipped", t_start: null, t_end: null, evidence: `Not heard; a later step was heard at ${next.seg.t_start.toFixed(1)} s` };
      }
      return { step_id: step.id, verdict: "cannot_tell", t_start: null, t_end: null, evidence: "Not heard, and no later step was heard" };
    }
    const displaced = laterMatches.some((l) => l.idx < m.idx);
    return {
      step_id: step.id,
      verdict: displaced ? "out_of_order" : "observed",
      t_start: m.seg.t_start,
      t_end: m.seg.t_end,
      evidence: `${displaced ? "Heard after a later step" : "Heard"} at ${m.seg.t_start.toFixed(1)}–${m.seg.t_end.toFixed(1)} s: “${m.seg.text.trim().slice(0, 80)}”`,
    };
  });
  return { video_quality: "ok", results };
}

/** Ground-truth verdicts for a clip performing `order`, using the same displacement rule as the check. */
export function labelsFromOrder(stepIds: string[], order: string[]): Record<string, "observed" | "skipped" | "out_of_order" | "cannot_tell"> {
  const pos = new Map(order.map((id, i) => [id, i]));
  const out: Record<string, "observed" | "skipped" | "out_of_order" | "cannot_tell"> = {};
  stepIds.forEach((id, i) => {
    const p = pos.get(id);
    const later = stepIds.slice(i + 1).map((l) => pos.get(l)).filter((x) => x !== undefined);
    if (p === undefined) out[id] = later.length ? "skipped" : "cannot_tell";
    else out[id] = later.some((l) => l < p) ? "out_of_order" : "observed";
  });
  return out;
}
