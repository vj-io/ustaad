import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { assessFromNarration, labelsFromOrder } from "../lib/narration";
import { Transcript } from "../lib/schemas";
import { SEEDED_SOPS, TRAINEE_CLIPS } from "../lib/sops";
import { computeMetrics, type StepRow } from "./metrics";

const root = path.join(__dirname, "..");
const rows: StepRow[] = [];
const clips: { clip: string; task: string; kind: string; transcript_source: string; n_segments: number; agreement: number }[] = [];
const missing: string[] = [];

for (const clip of TRAINEE_CLIPS) {
  const base = clip.file.replace(/\.mp4$/, "");
  const file = path.join(root, "seed", "transcripts", `${base}.json`);
  if (!existsSync(file)) {
    missing.push(clip.file);
    continue;
  }
  const transcript = Transcript.parse(JSON.parse(readFileSync(file, "utf8")));
  const sop = SEEDED_SOPS.find((s) => s.id === clip.task);
  if (!sop) throw new Error(`unknown task ${clip.task}`);
  const out = assessFromNarration(transcript.segments, sop.steps);
  const labels = labelsFromOrder(sop.steps.map((s) => s.id), clip.order);
  const clipRows: StepRow[] = sop.steps.map((s) => {
    const r = out.results.find((x) => x.step_id === s.id);
    return { clip: clip.file, step_id: s.id, safety_critical: s.safety_critical, label: labels[s.id], predicted: r?.verdict ?? "cannot_tell", evidence: r?.evidence ?? "" };
  });
  rows.push(...clipRows);
  clips.push({
    clip: clip.file,
    task: clip.task,
    kind: clip.kind,
    transcript_source: transcript.source,
    n_segments: transcript.segments.length,
    agreement: clipRows.filter((r) => r.label === r.predicted).length / clipRows.length,
  });
}

const metrics = computeMetrics(rows);
const result = {
  method: "Narration check (keyword match on speech-to-text of synthetic TTS narration); not a video model",
  date: new Date().toISOString(),
  n_clips: clips.length,
  ...metrics,
  clips,
  known_failures: rows.filter((r) => r.label !== r.predicted),
  missing_clips: missing,
};
mkdirSync(path.join(root, "eval", "results"), { recursive: true });
writeFileSync(path.join(root, "eval", "results", "latest.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ n_clips: result.n_clips, n_steps: result.n_steps, per_step_agreement: result.per_step_agreement, critical_skip_recall: result.critical_skip_recall, cannot_tell_rate: result.cannot_tell_rate, known_failures: result.known_failures.length, missing }, null, 1));
