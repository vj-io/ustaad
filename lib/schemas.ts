import { z } from "zod";

export const Step = z.object({
  id: z.string(),
  title_hi: z.string(),
  title_en: z.string(),
  quote: z.string(),
  tools: z.array(z.string()),
  acceptance: z.string(),
  safety_critical: z.boolean(),
  t_start: z.number().nonnegative(),
  t_end: z.number().nonnegative(),
  keywords: z.array(z.string()).optional(),
});
export type Step = z.infer<typeof Step>;

export const StepGraph = z.object({
  task: z.string(),
  steps: z.array(Step).min(1),
});
export type StepGraph = z.infer<typeof StepGraph>;

export const Verdict = z.enum(["observed", "skipped", "out_of_order", "cannot_tell"]);
export type Verdict = z.infer<typeof Verdict>;

export const StepResult = z
  .object({
    step_id: z.string(),
    verdict: Verdict,
    t_start: z.number().nullable(),
    t_end: z.number().nullable(),
    evidence: z.string(),
  })
  .refine(
    (r) => r.verdict === "skipped" || r.verdict === "cannot_tell" || (r.t_start !== null && r.t_end !== null),
    { message: "observed / out_of_order verdicts need timestamps" },
  );
export type StepResult = z.infer<typeof StepResult>;

export const AssessorOutput = z.object({
  results: z.array(StepResult),
  video_quality: z.enum(["ok", "poor"]),
});
export type AssessorOutput = z.infer<typeof AssessorOutput>;

export const Segment = z.object({
  t_start: z.number().nonnegative(),
  t_end: z.number().nonnegative(),
  text: z.string().max(2000),
});
export type Segment = z.infer<typeof Segment>;

export const Transcript = z.object({
  clip: z.string(),
  source: z.string(),
  segments: z.array(Segment),
});
export type Transcript = z.infer<typeof Transcript>;

export const Role = z.enum(["master", "trainee", "supervisor", "cluster_officer"]);
export type Role = z.infer<typeof Role>;

export const Mode = z.enum(["gemini", "narration", "mock"]);
export type Mode = z.infer<typeof Mode>;

export const Override = z.object({
  step_id: z.string(),
  human_verdict: Verdict,
  reason: z.string().trim().min(3).max(500),
});
export type Override = z.infer<typeof Override>;
