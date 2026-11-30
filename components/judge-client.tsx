"use client";
import { useEffect, useState } from "react";
import { useT } from "./i18n-client";
import { setCookie } from "./header";
import { ResultsView, feedbackLines, speak } from "./results-view";
import { LiveRecorder } from "./live-recorder";
import { ConsentGate } from "./consent-gate";
import { CredentialCard } from "./credential-card";
import { CameraIcon } from "./icons";
import { missedPhrase, type Sop } from "@/lib/sops";
import type { Assessment } from "@/lib/data";
import type { Segment } from "@/lib/schemas";

type Cred = { id: string; jwt: string; qr_svg: string };

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message ?? "error");
  return json as T;
}

export function JudgeClient({ sop }: { sop: Sop }) {
  const { lang, t } = useT();
  const [started, setStarted] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [a, setA] = useState<Assessment | null>(null);
  const [cred, setCred] = useState<Cred | null>(null);
  const [stopped, setStopped] = useState<number | null>(null);

  useEffect(() => {
    if (started === null || stopped !== null) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [started, stopped]);

  const missed = (s: Sop["steps"][number]) => (lang === "hi" ? missedPhrase(sop.task_key, s) : s.title_en);

  async function grade(clip: string | null, segments?: Segment[], videoUrl?: string | null) {
    setStarted((s) => s ?? Date.now());
    setBusy(true);
    setError(null);
    setCred(null);
    try {
      const body = clip ? { sop_id: sop.id, clip } : { sop_id: sop.id, segments, trainee_name: "Judge live attempt" };
      const res = await post<Assessment>("/api/assessments", body);
      setA(videoUrl ? { ...res, video_url: videoUrl } : res);
      const lines = feedbackLines(res, sop.steps, t, missed);
      if (lines.length) speak(lines.join("। "), lang);
    } catch {
      setError(t("assess.error"));
    } finally {
      setBusy(false);
    }
  }

  async function confirmAndIssue() {
    if (!a) return;
    setBusy(true);
    setError(null);
    try {
      setCookie("role", "supervisor");
      await post(`/api/assessments/${a.id}/review`, { overrides: [], confirm: true });
      setCred(await post<Cred>("/api/credentials", { assessment_id: a.id }));
      setStopped(Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  const elapsed = started ? ((stopped ?? (now || started)) - started) / 1000 : 0;
  const lines = a ? feedbackLines(a, sop.steps, t, missed) : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="card flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn btn-primary text-xl !min-h-14" disabled={busy} onClick={() => grade("trainee_caliper_skip_1")} data-testid="fallback">
            ▶ {t("judge.fallback")}
          </button>
          {a && a.result !== "pass" && (
            <button className="btn text-xl !min-h-14" disabled={busy} onClick={() => grade("trainee_caliper_correct_1")} data-testid="retry">
              ↻ {t("judge.retry")}
            </button>
          )}
          {started && (
            <span className="chip !text-base ml-auto" data-testid="elapsed">
              ⏱ {t("judge.elapsed")} {elapsed.toFixed(1)} s
            </span>
          )}
        </div>
        <p className="text-sm text-muted">{t("judge.script_note")}</p>
        <details>
          <summary className="hand font-bold cursor-pointer min-h-12 flex items-center gap-2">
            <CameraIcon className="w-7 h-7" /> {t("judge.live_title")}
          </summary>
          <ConsentGate scope="judge_recording">
            <LiveRecorder disabled={busy} onDone={(segs, url) => grade(null, segs, url)} />
          </ConsentGate>
        </details>
      </div>
      {busy && <p className="hand text-2xl font-bold" role="status">{t("judge.grading")}</p>}
      {error && <p className="text-skipped font-bold" role="alert">{error}</p>}
      {!a && !busy && (
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          <div className="card !p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/seed/posters/trainee_caliper_skip_1.jpg" alt={t("judge.poster_alt")} className="w-full rounded-md aspect-video object-cover bg-ink" />
          </div>
          <ol className="ruled card">
            {sop.steps.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2 last:border-b-0">
                <span className="num">{i + 1}</span>
                <span>{lang === "hi" ? s.title_hi : s.title_en}</span>
                {s.safety_critical && <span className="chip !border-skipped !border-2 font-bold ml-auto">⚠ {t("step.critical")}</span>}
              </li>
            ))}
          </ol>
        </div>
      )}
      {a && (
        <ResultsView a={a} steps={sop.steps} big>
          {lines.length > 0 && (
            <div className="postit hand text-2xl font-bold" data-testid="feedback">
              {lines.map((l) => (
                <p key={l}>🔊 {l}</p>
              ))}
            </div>
          )}
          {a.result === "pass" && !cred && (
            <button className="btn btn-primary text-2xl !min-h-16" disabled={busy} onClick={confirmAndIssue} data-testid="confirm">
              ✓ {t("judge.confirm")}
            </button>
          )}
          {cred && (
            <div className="flex flex-col gap-3" data-testid="credential">
              <p className="hand text-3xl font-bold"><span className="swash">{t("judge.issued")}</span></p>
              <CredentialCard id={cred.id} name={a.trainee_name} task={lang === "hi" ? a.task_name_hi : a.task_name_en} sopVersion={a.sop_version} date={new Date().toISOString().slice(0, 10)} qrSvg={cred.qr_svg} />
              <div className="flex flex-wrap gap-2">
                <a className="btn btn-primary" href={`/verify/${cred.id}?t=${cred.jwt}`} data-testid="verify-link">
                  {t("judge.open_verify")}
                </a>
                <a className="btn" href={`/credential/${cred.id}`}>
                  {t("cred.title")}
                </a>
              </div>
            </div>
          )}
        </ResultsView>
      )}
    </div>
  );
}
