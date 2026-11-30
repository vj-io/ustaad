import { readFile } from "node:fs/promises";
import path from "node:path";
import { getT } from "@/lib/i18n";
import type { Metrics, StepRow } from "@/eval/metrics";
import { VERDICTS } from "@/eval/metrics";

export const dynamic = "force-dynamic";

interface EvalRun extends Metrics {
  name: string;
  method: string;
  n_clips: number;
  clips: { clip: string; kind: string; transcript_source: string; n_segments: number; agreement: number }[];
  known_failures: StepRow[];
  missing_clips: string[];
}

async function loadRuns(): Promise<{ date: string; runs: EvalRun[] } | null> {
  try {
    return JSON.parse(await readFile(path.join(process.cwd(), "eval", "results", "latest.json"), "utf8")) as { date: string; runs: EvalRun[] };
  } catch {
    return null;
  }
}

const pct = (v: number | null) => (v === null ? "—" : `${(v * 100).toFixed(1)}%`);

export default async function EvalPage() {
  const { t } = await getT();
  const data = await loadRuns();
  const runs = data?.runs?.filter((r) => r.n_clips > 0) ?? [];
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold">{t("eval.title")}</h1>
      <p className="card border-l-4 !border-l-amber font-semibold">{t("eval.honesty")}</p>
      {runs.length === 0 && <p className="card">{t("eval.no_run")}</p>}
      {runs.map((run) => (
        <section key={run.name} className="space-y-4 border-t-4 border-ink pt-4" data-testid={`eval-run-${run.name}`}>
          <h2 className="text-2xl font-extrabold">{t(`eval.run.${run.name}`)}</h2>
          <p className="text-sm text-muted">
            {run.method} · <span className="font-mono">{data?.date}</span> · {t("eval.n", { clips: run.n_clips, steps: run.n_steps })}
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["eval.agreement", pct(run.per_step_agreement), "≥ 85%"],
              ["eval.recall", pct(run.critical_skip_recall), "100%"],
              ["eval.cannot_tell", pct(run.cannot_tell_rate), "≤ 15%"],
            ].map(([k, v, target]) => (
              <div key={k} className="card">
                <p className="text-sm font-semibold text-muted">{t(k)}</p>
                <p className="text-4xl font-extrabold font-mono">{v}</p>
                <p className="text-sm">
                  {t("eval.target")}: <span className="font-mono">{target}</span>
                </p>
              </div>
            ))}
          </div>
          <section className="card overflow-x-auto">
            <h2 className="text-xl font-bold mb-2">{t("eval.confusion")}</h2>
            <table className="text-sm">
              <thead>
                <tr>
                  <th className="p-2 text-left">{t("eval.label_vs_pred")}</th>
                  {VERDICTS.map((v) => (
                    <th key={v} className="p-2">{t(`verdict.${v}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {VERDICTS.map((l) => (
                  <tr key={l} className="border-t border-line">
                    <th className="p-2 text-left">{t(`verdict.${l}`)}</th>
                    {VERDICTS.map((p) => (
                      <td key={p} className={`p-2 text-center font-mono ${l === p ? "font-bold" : ""}`}>{run.confusion[l][p]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="card overflow-x-auto">
            <h2 className="text-xl font-bold mb-2">{t("eval.clips")}</h2>
            <table className="text-sm w-full">
              <tbody>
                {run.clips.map((c) => (
                  <tr key={c.clip} className="border-t border-line">
                    <td className="p-2 font-mono">{c.clip}</td>
                    <td className="p-2">{c.kind}</td>
                    <td className="p-2 font-mono">{c.transcript_source}</td>
                    <td className="p-2 font-mono">{pct(c.agreement)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {run.missing_clips.length > 0 && (
              <p className="text-sm mt-2">
                {t("eval.missing")}: <span className="font-mono">{run.missing_clips.join(", ")}</span>
              </p>
            )}
          </section>
          <section className="card">
            <h2 className="text-xl font-bold mb-2">{t("eval.failures")}</h2>
            {run.known_failures.length === 0 ? (
              <p>{t("eval.no_failures")}</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {run.known_failures.map((f) => (
                  <li key={`${f.clip}-${f.step_id}`} className="border-t border-line pt-2">
                    <span className="font-mono">{f.clip} · {f.step_id}</span> — {t("eval.label")}: {t(`verdict.${f.label}`)}, {t("eval.predicted")}: {t(`verdict.${f.predicted}`)}
                    <br />
                    <span className="text-muted">{f.evidence}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </section>
      ))}
    </div>
  );
}
