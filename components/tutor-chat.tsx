"use client";
import { useRef, useState } from "react";
import { useT } from "./i18n-client";
import { ModeBadge, ts } from "./badges";

interface Answer {
  answer: string;
  step_id: string | null;
  clip: { t_start: number; t_end: number } | null;
  safety: boolean;
}
interface Msg {
  who: "me" | "ustaad";
  text: string;
  step_id?: string | null;
  clip?: Answer["clip"];
  safety?: boolean;
}

/** Minimal typing for the Web Speech API (not in lib.dom for every browser). */
interface SpeechRec {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}
type SpeechRecCtor = new () => SpeechRec;

function speechCtor(): SpeechRecCtor | null {
  const w = window as unknown as { SpeechRecognition?: SpeechRecCtor; webkitSpeechRecognition?: SpeechRecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function speak(text: string, lang: "hi" | "en") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "hi" ? "hi-IN" : "en-IN";
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-").startsWith(u.lang.slice(0, 2)));
  if (voice) u.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export function TutorChat({ sopId, video }: { sopId: string; video: string }) {
  const { t, lang } = useT();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stopAt = useRef<number | null>(null);

  async function ask(q: string) {
    if (!q.trim()) return;
    setBusy(true);
    setMsgs((m) => [...m, { who: "me", text: q }]);
    setText("");
    try {
      const res = await fetch("/api/tutor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: q, sop_id: sopId, lang }) });
      if (!res.ok) throw new Error(String(res.status));
      const a = (await res.json()) as Answer;
      setMsgs((m) => [...m, { who: "ustaad", text: a.answer, step_id: a.step_id, clip: a.clip, safety: a.safety }]);
      speak(a.answer, lang);
      if (a.clip) play(a.clip.t_start, a.clip.t_end);
    } catch {
      setMsgs((m) => [...m, { who: "ustaad", text: t("tutor.error") }]);
    } finally {
      setBusy(false);
    }
  }

  function play(start: number, end: number) {
    const v = videoRef.current;
    if (!v) return;
    stopAt.current = end;
    v.currentTime = start;
    void v.play().catch(() => undefined);
  }

  function listen() {
    const Ctor = speechCtor();
    if (!Ctor) {
      setMsgs((m) => [...m, { who: "ustaad", text: t("tutor.no_mic") }]);
      return;
    }
    const rec = new Ctor();
    rec.lang = lang === "hi" ? "hi-IN" : "en-IN";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const q = Array.from(e.results).map((r) => r[0]?.transcript ?? "").join(" ");
      void ask(q);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    setListening(true);
    rec.start();
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-2">
        {videoError ? (
          <p className="card text-muted">{t("tutor.video_missing")}</p>
        ) : (
          <video
            ref={videoRef}
            src={video}
            controls
            playsInline
            preload="metadata"
            className="w-full rounded-md bg-ink border-2 border-ink aspect-video"
            onError={() => setVideoError(true)}
            onTimeUpdate={(e) => {
              if (stopAt.current !== null && e.currentTarget.currentTime >= stopAt.current) {
                e.currentTarget.pause();
                stopAt.current = null;
              }
            }}
          />
        )}
        <ModeBadge mode="browser_speech" />
      </div>
      <div className="space-y-3">
        <div className="card min-h-48 space-y-2" aria-live="polite">
          {msgs.length === 0 && <p className="text-muted">{t("tutor.example")}</p>}
          {msgs.map((m, i) => (
            <div key={i} className={`rounded-2xl px-3 py-2 max-w-[90%] ${m.who === "me" ? "ml-auto card card-2 !py-2" : m.safety ? "card !border-skipped !border-4 font-bold" : "postit !py-2"}`}>
              <p>{m.text}</p>
              {m.step_id && m.clip && (
                <button className="chip mt-1" onClick={() => play(m.clip!.t_start, m.clip!.t_end)}>
                  {m.step_id} · {ts(m.clip.t_start)}–{ts(m.clip.t_end)} ▶
                </button>
              )}
            </div>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(text);
          }}
        >
          <label htmlFor="q" className="sr-only">{t("tutor.ask")}</label>
          <input id="q" className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("tutor.placeholder")} />
          <button className="btn btn-primary" disabled={busy}>{t("tutor.ask")}</button>
        </form>
        <button className="btn w-full !min-h-16 text-lg" onClick={listen} disabled={busy || listening} aria-pressed={listening}>
          🎙 {listening ? t("tutor.listening") : t("tutor.mic")}
        </button>
      </div>
    </div>
  );
}
