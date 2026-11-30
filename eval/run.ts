import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { assessFromNarration, labelsFromOrder } from "../lib/narration";
import { Transcript } from "../lib/schemas";
import { SEEDED_SOPS, TRAINEE_CLIPS } from "../lib/sops";
import { computeMetrics, type StepRow } from "./metrics";

const root = path.join(__dirname, "..");
function evalSet(dir: "scripts" | "transcripts", name: string, method: string) {
  const rows: StepRow[] = [];
  const clips: { clip: string; task: string; kind: string; transcript_source: string; n_segments: number; agreement: number }[] = [];
  const missing: string[] = [];
  for (const clip of TRAINEE_CLIPS) {
    const base = clip.file.replace(/\.mp4$/, "");
    const file = path.join(root, "seed", dir, `${base}.json`);
    if (!existsSync(file)) {
      missing.push(clip.file);
      continue;
    }
    const transcript = Transcript.parse(JSON.parse(readFileSync(file, "utf8")));
    // step_id labels (present in seed/scripts) are stripped: the matcher only sees time + text.
    const segments = transcript.segments.map(({ t_start, t_end, text }) => ({ t_start, t_end, text }));
    const sop = SEEDED_SOPS.find((s) => s.id === clip.task);
    if (!sop) throw new Error(`unknown task ${clip.task}`);
    const out = assessFromNarration(segments, sop.steps);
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
  return { name, method, n_clips: clips.length, ...computeMetrics(rows), clips, known_failures: rows.filter((r) => r.label !== r.predicted), missing_clips: missing };
}

const runs = [
  evalSet("scripts", "script", "Narration check on the narrated scripts of the synthetic clips (real audio timings, labels stripped). Tests the matcher logic only."),
  evalSet("transcripts", "whisper-small", "Narration check on whisper-small speech-to-text of the synthetic TTS narration. Real STT; no video model."),
];
const result = { date: new Date().toISOString(), labels: "derived from seed/sops.json trainee_clips[].order", runs };
mkdirSync(path.join(root, "eval", "results"), { recursive: true });
writeFileSync(path.join(root, "eval", "results", "latest.json"), JSON.stringify(result, null, 2) + "\n");
for (const r of runs) console.log(JSON.stringify({ run: r.name, n_clips: r.n_clips, n_steps: r.n_steps, per_step_agreement: r.per_step_agreement, critical_skip_recall: r.critical_skip_recall, cannot_tell_rate: r.cannot_tell_rate, known_failures: r.known_failures.length, missing: r.missing_clips }));
