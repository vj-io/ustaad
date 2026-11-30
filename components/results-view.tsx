"use client";
import { useRef } from "react";
import { useT } from "./i18n-client";
import { AiLabel, CostBadges, ModeBadge, VerdictPill, ts, verdictBg } from "./badges";
import type { Step } from "@/lib/schemas";
import type { Assessment } from "@/lib/data";

const RESULT_TEXT = { pass: "text-observed", fail: "text-skipped", review: "text-cannot_tell" } as const;

/** Two columns on desktop (video + timeline sticky on the left, verdicts on the right), stacked on phones. */
export function ResultsView({ a, steps, big = false, children }: { a: Assessment; steps: Step[]; big?: boolean; children?: React.ReactNode }) {
  const { lang, t } = useT();
  const video = useRef<HTMLVideoElement>(null);
  const duration = Math.max(...a.segments.map((s) => s.t_end), ...a.results.map((r) => r.t_end ?? 0), 1);
  const seek = (sec: number | null) => {
    if (sec === null || !video.current) return;
    video.current.currentTime = sec;
    void video.current.play().catch(() => undefined);
  };
  return (
    <section className="grid gap-6 lg:grid-cols-2 items-start" data-testid="results">
      <div className="flex flex-col gap-4 lg:sticky lg:top-4">
        {a.video_url && (
          <div className="card !p-2">
            <video ref={video} src={a.video_url} poster={a.video_url.startsWith("/seed/") ? a.video_url.replace("/videos/", "/posters/").replace(".mp4", ".jpg") : undefined} controls playsInline className="w-full rounded-md bg-ink aspect-video" />
          </div>
        )}
        <div>
          <h3 className="text-xl font-bold">{t("timeline.title")}</h3>
          <p className="text-sm text-muted">{t("timeline.hint")}</p>
          <div className="relative h-14 mt-2 border-b-2 border-ink" role="list">
            {a.results.map((r, i) => {
              const left = r.t_start !== null ? (r.t_start / duration) * 100 : (i / a.results.length) * 100;
              const width = r.t_start !== null && r.t_end !== null ? Math.max(((r.t_end - r.t_start) / duration) * 100, 3) : 100 / a.results.length - 1;
              return (
                <button
                  key={r.step_id}
                  role="listitem"
                  title={`${r.step_id} ${t(`verdict.${r.verdict}`)}`}
                  aria-label={`${r.step_id} ${t(`verdict.${r.verdict}`)} ${ts(r.t_start)}`}
                  onClick={() => seek(r.t_start)}
                  className={`${verdictBg(r.verdict)} marker-bar absolute text-white text-xs font-bold hand ${r.t_start === null ? "top-9 h-3 opacity-60" : "top-2 h-9"}`}
                  style={{ left: `${left}%`, width: `${width}%` }}
                >
                  {r.t_start !== null ? r.step_id : ""}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <strong className={`stamp ${RESULT_TEXT[a.result]} ${big ? "text-6xl" : "text-4xl"}`} data-testid="result">
            {t(`result.${a.result}`)}
          </strong>
          <span className="hand text-2xl">
            {t("assess.score")} <span className="font-mono">{Math.round(a.score * 100)}%</span>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <ModeBadge mode={a.mode} />
          <CostBadges cost={a.cost_inr} latency={a.latency_ms} />
        </div>
        <AiLabel />
        <ol className="ruled card">
          {a.results.map((r, i) => {
            const step = steps.find((s) => s.id === r.step_id);
            return (
              <li key={r.step_id} className="flex flex-col gap-1 last:border-b-0" data-testid={`step-${r.step_id}`} data-verdict={r.verdict}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="num">{i + 1}</span>
                  <span className="font-semibold">{step ? (lang === "hi" ? step.title_hi : step.title_en) : r.step_id}</span>
                  {step?.safety_critical && <span className="chip !border-skipped !border-2 font-bold">⚠ {t("step.critical")}</span>}
                  <span className="ml-auto flex items-center gap-2">
                    <button className="chip" onClick={() => seek(r.t_start)} disabled={r.t_start === null}>
                      {ts(r.t_start)}–{ts(r.t_end)}
                    </button>
                    <VerdictPill v={r.verdict} mode={a.mode} />
                  </span>
                </div>
                <p className="text-sm text-muted pl-10">
                  {t("assess.evidence")}: {a.mode === "narration" ? narrationEvidence(a, i, t) : r.evidence}
                </p>
              </li>
            );
          })}
        </ol>
        {children}
      </div>
    </section>
  );
}

/** Localised evidence for the narration check, rebuilt from the stored timestamps and segments. */
function narrationEvidence(a: Assessment, i: number, t: (k: string, v?: Record<string, string | number>) => string): string {
  const r = a.results[i];
  if (r.t_start !== null && r.t_end !== null) {
    const seg = a.segments.find((s) => s.t_start === r.t_start);
    const key = r.verdict === "out_of_order" ? "evidence.heard_late" : "evidence.heard";
    return `${t(key, { from: r.t_start.toFixed(1), to: r.t_end.toFixed(1) })}${seg ? ` “${seg.text.trim().slice(0, 80)}”` : ""}`;
  }
  const later = a.results.slice(i + 1).map((x) => x.t_start).filter((x): x is number => x !== null);
  return later.length ? t("evidence.skipped", { at: Math.min(...later).toFixed(1) }) : t("evidence.not_heard");
}

/** Hindi/English spoken feedback for skipped and out-of-order steps. */
export function feedbackLines(a: Assessment, steps: Step[], t: (k: string, v?: Record<string, string | number>) => string, missed: (s: Step) => string): string[] {
  const lines: string[] = [];
  a.results.forEach((r, i) => {
    const step = steps.find((s) => s.id === r.step_id);
    if (!step) return;
    if (r.verdict === "skipped") lines.push(t("feedback.skipped", { n: i + 1, what: missed(step) }));
    if (r.verdict === "out_of_order") lines.push(t("feedback.order", { n: i + 1, what: missed(step) }));
  });
  if (!lines.length && a.result === "pass") lines.push(t("feedback.pass"));
  return lines;
}

export function speak(text: string, lang: "hi" | "en") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "hi" ? "hi-IN" : "en-IN";
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang === "hi" ? "hi" : "en-in"));
  if (voice) u.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
