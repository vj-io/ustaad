"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { setCookie } from "@/components/header";
import { CHAPTER_COUNT, DEMO_MESSAGES, HOLD_MS, PASS_CLIP, SKIP_CLIP, clampChapter, demoT, type DemoLang } from "@/lib/demo-tour";
import type { Sop } from "@/lib/sops";
import type { Assessment } from "@/lib/data";
import { ApproveChapter, AssessChapter, CaptureChapter, Caption, TutorChapter, VerifyChapter, post, type Api, type Cred, type Tr } from "./chapters";

const NAMES = ["ch1.name", "ch2.name", "ch3.name", "ch4.name", "ch5.name", "ch6.name"];
const Q = "(prefers-reduced-motion: reduce)";

function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(Q);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(Q).matches,
    () => false,
  );
}

export function DemoTour({ sop, lang }: { sop: Sop; lang: DemoLang }) {
  const tr: Tr = { lang, t: demoT(DEMO_MESSAGES[lang]), hi: demoT(DEMO_MESSAGES.hi), en: demoT(DEMO_MESSAGES.en) };
  const { t } = tr;
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [doneIdx, setDoneIdx] = useState(-1);
  const reduced = useReducedMotion();

  // One real API call per step of the story; chapters share the promise, failures are retryable.
  const cache = useRef(new Map<string, Promise<unknown>>());
  const once = useCallback(<T,>(key: string, fn: () => Promise<T>): Promise<T> => {
    if (!cache.current.has(key)) {
      const p = fn();
      cache.current.set(key, p);
      p.catch(() => cache.current.delete(key));
    }
    return cache.current.get(key) as Promise<T>;
  }, []);
  const api: Api = useMemo(() => {
    const pass = () => once("pass", () => post<Assessment>("/api/assessments", { sop_id: sop.id, clip: PASS_CLIP }));
    return {
      fail: () => once("fail", () => post<Assessment>("/api/assessments", { sop_id: sop.id, clip: SKIP_CLIP })),
      pass,
      cred: () =>
        once("cred", async () => {
          const a = await pass();
          await once("review", () => {
            // Same as /judge: the demo acts as the supervisor for the confirm step.
            setCookie("role", "supervisor");
            return post(`/api/assessments/${a.id}/review`, { overrides: [], confirm: true });
          });
          return post<Cred>("/api/credentials", { assessment_id: a.id });
        }),
    };
  }, [once, sop.id]);

  const go = useCallback((i: number) => {
    window.speechSynthesis?.cancel();
    setIdx(clampChapter(i));
    setDoneIdx(-1);
  }, []);

  useEffect(() => {
    window.speechSynthesis?.getVoices(); // starts the async voice list load in Chrome
  }, []);

  useEffect(() => {
    if (!playing || reduced || doneIdx !== idx) return;
    const id = setTimeout(() => (idx < CHAPTER_COUNT - 1 ? go(idx + 1) : setPlaying(false)), HOLD_MS);
    return () => clearTimeout(id);
  }, [playing, reduced, doneIdx, idx, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, video") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === "ArrowRight") go(idx + 1);
      else if (e.key === "ArrowLeft") go(idx - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, go]);

  const onDone = useCallback(() => setDoneIdx(idx), [idx]);
  const chapter = { tr, playing, reduced, onDone, sop, api };

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl sm:text-5xl font-extrabold font-hand">
          <span className="swash">{tr.hi("title")}</span>
        </h1>
        <p className="text-lg text-muted">{tr.en("title")}</p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <button className="btn" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label={t("prev")}>
          ◀ <span className="hidden sm:inline">{t("prev")}</span>
        </button>
        <button className="btn btn-primary text-xl min-w-32" onClick={() => setPlaying((p) => !p)} data-testid="play" aria-pressed={playing}>
          {playing ? `❚❚ ${t("pause")}` : `▶ ${t("play")}`}
        </button>
        <button className="btn" onClick={() => go(idx + 1)} disabled={idx === CHAPTER_COUNT - 1} data-testid="next" aria-label={t("next")}>
          <span className="hidden sm:inline">{t("next")}</span> ▶
        </button>
        <button className="btn ml-auto" onClick={() => go(3)} data-testid="skip">
          ⏭ {t("skip")}
        </button>
      </div>

      <nav className="relative flex justify-between items-center px-1 py-2" aria-label={t("chapter", { n: idx + 1 })}>
        <div className="demo-thread" aria-hidden>
          <span style={{ width: `${(idx / (CHAPTER_COUNT - 1)) * 100}%` }} />
        </div>
        {NAMES.map((k, i) => (
          <button key={k} className="demo-dot" aria-current={i === idx ? "step" : undefined} onClick={() => go(i)} title={`${tr.hi(k)} / ${tr.en(k)}`} aria-label={`${i + 1}. ${t(k)}`}>
            {i + 1}
          </button>
        ))}
      </nav>

      <section className="demo-stage p-3 sm:p-5 flex flex-col gap-4" data-testid="chapter" data-chapter={idx + 1} aria-live="polite">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <span className="chip">{t("chapter", { n: idx + 1 })}</span>
          <h2 className="text-2xl sm:text-4xl font-extrabold font-hand">{tr.hi(NAMES[idx])}</h2>
          <span className="text-lg text-muted">{tr.en(NAMES[idx])}</span>
        </div>
        <Caption tr={tr} k={`ch${idx + 1}.caption`} />
        {idx === 0 && <CaptureChapter key={0} {...chapter} />}
        {idx === 1 && <ApproveChapter key={1} {...chapter} />}
        {idx === 2 && <TutorChapter key={2} {...chapter} />}
        {idx === 3 && <AssessChapter key={3} {...chapter} clip={SKIP_CLIP} run={api.fail} />}
        {idx === 4 && <AssessChapter key={4} {...chapter} clip={PASS_CLIP} run={api.pass} confirm />}
        {idx === 5 && <VerifyChapter key={5} {...chapter} />}
      </section>

      {!playing && idx === 0 && <p className="text-muted">{t("start_hint")}</p>}
      <p className="text-sm text-muted hidden sm:block">{t("keys")}</p>
    </div>
  );
}
