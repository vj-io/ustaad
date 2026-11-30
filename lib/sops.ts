import seed from "@/seed/sops.json";
import { Step } from "./schemas";
import { z } from "zod";

export interface Sop {
  id: string;
  version: number;
  status: "draft" | "approved";
  task_key: string;
  name_hi: string;
  name_en: string;
  trade: string;
  master_name: string;
  org: string;
  master_video: string;
  steps: Step[];
  seeded: boolean;
  approved_by?: string;
  approved_at?: string;
}

const SeedTask = z.object({
  key: z.string(),
  name_hi: z.string(),
  name_en: z.string(),
  trade: z.string(),
  master: z.object({ name: z.string(), org: z.string() }),
  steps: z.array(Step).min(1),
});
const SeedClip = z.object({
  file: z.string(),
  task: z.string(),
  kind: z.string(),
  trainee: z.string(),
  order: z.array(z.string()),
});
const SeedFile = z.object({ tasks: z.array(SeedTask), trainee_clips: z.array(SeedClip) });
export type SeedClip = z.infer<typeof SeedClip>;

const parsed = SeedFile.parse(seed);

/** Extra spoken-feedback phrasing for a missed step (falls back to the step title). */
const MISSED_HI: Record<string, Record<string, string>> = {
  caliper: { s2: "ज़ीरो एरर नहीं जाँचा" },
};

export function missedPhrase(taskKey: string, step: Step): string {
  return MISSED_HI[taskKey]?.[step.id] ?? step.title_hi;
}

export const SEEDED_SOPS: Sop[] = parsed.tasks.map((t) => ({
  id: t.key,
  version: 1,
  status: "approved",
  task_key: t.key,
  name_hi: t.name_hi,
  name_en: t.name_en,
  trade: t.trade,
  master_name: t.master.name,
  org: t.master.org,
  master_video: `/seed/videos/master_${t.key}.mp4`,
  steps: t.steps,
  seeded: true,
  approved_by: "Seeded (synthetic)",
}));

export const TRAINEE_CLIPS: SeedClip[] = parsed.trainee_clips;

export function seededSop(id: string): Sop | undefined {
  return SEEDED_SOPS.find((s) => s.id === id);
}
