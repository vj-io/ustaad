"use client";
import { useState } from "react";
import Link from "next/link";
import { useT } from "./i18n-client";
import { ModeBadge, ts } from "./badges";
import type { Step } from "@/lib/schemas";

interface Task {
  key: string;
  name: string;
  video: string;
}

export function CaptureFlow({ tasks }: { tasks: Task[] }) {
  const { t, lang } = useT();
  const [key, setKey] = useState(tasks[0]?.key ?? "");
  const [steps, setSteps] = useState<Step[]>([]);
  const [shown, setShown] = useState(0);
  const [sopId, setSopId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const task = tasks.find((x) => x.key === key);

  async function analyse() {
    setBusy(true);
    setErr(false);
    setSteps([]);
    setShown(0);
    setSopId(null);
    const res = await fetch("/api/capture", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ task_key: key }) }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return setErr(true);
    const data = (await res.json()) as { sop_id: string; step_graph: { steps: Step[] } };
    setSteps(data.step_graph.steps);
    setSopId(data.sop_id);
    data.step_graph.steps.forEach((_, i) => setTimeout(() => setShown(i + 1), 250 * (i + 1)));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("capture.pick")}>
        {tasks.map((x) => (
          <button key={x.key} role="radio" aria-checked={x.key === key} className={`btn ${x.key === key ? "btn-primary" : ""}`} onClick={() => { setKey(x.key); setVideoError(false); }}>
            {x.name}
          </button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="relative">
          {videoError || !task ? (
            <p className="card text-muted">{t("tutor.video_missing")}</p>
          ) : (
            <video key={task.video} src={task.video} controls playsInline preload="metadata" className="w-full rounded-md bg-ink border-2 border-ink aspect-video" onError={() => setVideoError(true)} />
          )}
          <p className="text-xs text-muted mt-1">{t("capture.seeded_note")}</p>
        </div>
        <div className="space-y-3">
          <button className="btn btn-primary w-full" onClick={analyse} disabled={busy}>
            {busy ? t("common.loading") : t("capture.analyse")}
          </button>
          {err && <p className="text-skipped font-semibold">{t("common.error")}</p>}
          {steps.length > 0 && <ModeBadge mode="mock" />}
          <ol className="space-y-2">
            {steps.slice(0, shown).map((s, i) => (
              <li key={s.id} className="card">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold">{i + 1}.</span>
                  <span className="font-bold">{lang === "hi" ? s.title_hi : s.title_en}</span>
                  <span className="chip">{ts(s.t_start)}–{ts(s.t_end)}</span>
                  {s.safety_critical && <span className="chip !border-skipped !border-2 font-bold">⚠ {t("sop.safety")}</span>}
                </div>
                <p className="text-sm text-ink-2 mt-1">“{s.quote}”</p>
              </li>
            ))}
          </ol>
          {sopId && shown >= steps.length && (
            <Link href={`/sop/${sopId}`} className="btn btn-primary w-full">
              {t("capture.open_sop")}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
