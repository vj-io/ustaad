import { Transcript, type Segment } from "./schemas";
import { TRAINEE_CLIPS } from "./sops";
import correct from "@/seed/scripts/trainee_caliper_correct_1.json";
import skip from "@/seed/scripts/trainee_caliper_skip_1.json";
import order from "@/seed/scripts/trainee_caliper_order_1.json";
import extSkip from "@/seed/scripts/trainee_extinguisher_skip_1.json";
import grinder from "@/seed/scripts/trainee_grinder_correct_1.json";

const SCRIPTS: Record<string, unknown> = {
  trainee_caliper_correct_1: correct,
  trainee_caliper_skip_1: skip,
  trainee_caliper_order_1: order,
  trainee_extinguisher_skip_1: extSkip,
  trainee_grinder_correct_1: grinder,
};

/**
 * Narration script of a synthetic trainee clip (real audio timings). step_id labels are stripped
 * so the narration check never sees them.
 */
export function scriptSegments(clip: string): Segment[] | null {
  const raw = SCRIPTS[clip];
  if (!raw) return null;
  return Transcript.parse(raw).segments.map(({ t_start, t_end, text }) => ({ t_start, t_end, text }));
}

export function clipInfo(clip: string) {
  return TRAINEE_CLIPS.find((c) => c.file === `${clip}.mp4`);
}

export const SCRIPT_CLIPS = Object.keys(SCRIPTS);
