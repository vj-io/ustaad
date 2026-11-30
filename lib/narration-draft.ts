import { tokens } from "./narration";
import type { Segment, Step } from "./schemas";

/** Each final speech segment of a master's narration becomes one draft step (edit before approving). */
export function draftStepsFromNarration(segments: Segment[]): Step[] {
  return segments
    .filter((s) => s.text.trim())
    .map((s, i) => ({
      id: `s${i + 1}`,
      title_hi: s.text.trim().split(/\s+/).slice(0, 5).join(" "),
      title_en: `Step ${i + 1} (narration draft)`,
      quote: s.text.trim(),
      tools: [],
      acceptance: "",
      safety_critical: false,
      t_start: s.t_start,
      t_end: Math.max(s.t_end, s.t_start),
      keywords: [...new Set(tokens(s.text, true).filter((w) => w.length >= 3))].slice(0, 5),
    }));
}
