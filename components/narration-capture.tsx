"use client";
import { useState } from "react";
import Link from "next/link";
import { useT } from "./i18n-client";
import { LiveRecorder } from "./live-recorder";
import { ts } from "./badges";
import type { Step } from "@/lib/schemas";

/** Record a new master narration; each final speech segment becomes a draft step. */
export function NarrationCapture() {
  const { t } = useT();
  const [name, setName] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [sopId, setSopId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <section className="card flex flex-col gap-3" data-testid="narration-capture">
      <h2 className="text-2xl font-bold">{t("capture.new_title")}</h2>
      <label className="font-semibold" htmlFor="task-name">{t("capture.task_name")}</label>
      <input id="task-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("capture.task_name_ph")} />
      <LiveRecorder
        disabled={busy || name.trim().length < 2}
        capSeconds={120}
        onDone={async (segments) => {
          setBusy(true);
          setError(null);
          const res = await fetch("/api/capture/narration", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, segments }) });
          const json = await res.json();
          setBusy(false);
          if (!res.ok) return setError(json?.error?.message ?? t("common.error"));
          setSteps(json.steps);
          setSopId(json.sop_id);
        }}
      />
      {error && <p role="alert" className="text-skipped font-bold">{error}</p>}
      {steps.length > 0 && (
        <>
          <p className="hand text-xl font-bold"><span className="swash">{t("capture.narration_draft")}</span></p>
          <ol className="flex flex-col gap-2">
            {steps.map((s, i) => (
              <li key={s.id} className="postit flex gap-2 items-start">
                <span className="num">{i + 1}</span>
                <span className="flex-1">{s.quote}</span>
                <span className="chip">{ts(s.t_start)}–{ts(s.t_end)}</span>
              </li>
            ))}
          </ol>
          {sopId && <Link className="btn btn-primary self-start" href={`/sop/${sopId}`}>{t("capture.open_editor")}</Link>}
        </>
      )}
    </section>
  );
}
