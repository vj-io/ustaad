"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "./i18n-client";
import { ConsentGate } from "./consent-gate";

type Clip = { clip: string; task: string; trainee: string; kind: string };

export function AssessRunner({ clips }: { clips: Clip[] }) {
  const { t } = useT();
  const router = useRouter();
  const [clip, setClip] = useState(clips[0]?.clip ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chosen = clips.find((c) => c.clip === clip);
  return (
    <ConsentGate scope="assessment_recording">
      <div className="card flex flex-col gap-3">
        <label className="font-semibold" htmlFor="clip">{t("assess.pick")}</label>
        <select id="clip" className="field" value={clip} onChange={(e) => setClip(e.target.value)}>
          {clips.map((c) => (
            <option key={c.clip} value={c.clip}>
              {c.clip} · {c.trainee}
            </option>
          ))}
        </select>
        {chosen && <video key={clip} src={`/seed/videos/${clip}.mp4`} poster={`/seed/posters/${clip}.jpg`} controls playsInline className="w-full rounded-md bg-ink border-2 border-ink aspect-video" />}
        <p className="text-sm text-muted">{t("judge.script_note")}</p>
        <button
          className="btn btn-primary"
          disabled={busy || !chosen}
          onClick={async () => {
            setBusy(true);
            setError(null);
            const res = await fetch("/api/assessments", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sop_id: chosen?.task, clip }) });
            const json = await res.json();
            setBusy(false);
            if (!res.ok) setError(t("assess.error"));
            else router.push(`/assess/${json.id}`);
          }}
        >
          {busy ? t("judge.grading") : t("assess.run")}
        </button>
        {error && <p role="alert" className="text-skipped font-bold">{error}</p>}
      </div>
    </ConsentGate>
  );
}
