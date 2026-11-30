"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "./i18n-client";
import { ModeBadge } from "./badges";
import type { Segment } from "@/lib/schemas";

interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}


/** Webcam + mic attempt with live hi-IN speech recognition; segments carry recording-relative timestamps. */
export function LiveRecorder({ onDone, disabled, capSeconds = 30 }: { onDone: (segments: Segment[], videoUrl: string | null) => void; disabled: boolean; capSeconds?: number }) {
  const CAP_S = capSeconds;
  const { t } = useT();
  const preview = useRef<HTMLVideoElement>(null);
  const stopRef = useRef<() => void>(() => undefined);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [lines, setLines] = useState<Segment[]>([]);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => stopRef.current(), []);

  async function start() {
    setError(null);
    const Ctor = recognitionCtor();
    if (!Ctor) {
      setError(t("judge.no_speech"));
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: true });
    } catch {
      setError(t("judge.no_camera"));
      return;
    }
    if (preview.current) {
      preview.current.srcObject = stream;
      void preview.current.play().catch(() => undefined);
    }
    const chunks: Blob[] = [];
    const recorder = typeof MediaRecorder !== "undefined" ? new MediaRecorder(stream) : null;
    recorder?.addEventListener("dataavailable", (e) => chunks.push(e.data));
    recorder?.start();
    const t0 = performance.now();
    const now = () => (performance.now() - t0) / 1000;
    const segs: Segment[] = [];
    const startedAt = new Map<number, number>();
    const rec = new Ctor();
    rec.lang = "hi-IN";
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (!startedAt.has(i)) startedAt.set(i, Math.max(0, now() - 1));
        const r = e.results[i];
        if (r.isFinal) {
          segs.push({ t_start: Number(startedAt.get(i)!.toFixed(1)), t_end: Number(now().toFixed(1)), text: r[0].transcript });
          setLines([...segs]);
        } else live += r[0].transcript;
      }
      setInterim(live);
    };
    rec.onerror = () => undefined;
    rec.start();
    setRecording(true);
    setLines([]);
    const tick = setInterval(() => {
      setElapsed(now());
      if (now() >= CAP_S) finish();
    }, 250);
    let done = false;
    function finish() {
      if (done) return;
      done = true;
      clearInterval(tick);
      rec.stop();
      stream.getTracks().forEach((tr) => tr.stop());
      setRecording(false);
      // Give the recogniser a moment to deliver its last final result.
      setTimeout(() => {
        const finishVideo = (url: string | null) => onDone(segs, url);
        if (recorder && recorder.state !== "inactive") {
          recorder.addEventListener("stop", () => finishVideo(URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }))));
          recorder.stop();
        } else finishVideo(null);
      }, 800);
    }
    stopRef.current = finish;
  }

  return (
    <div className="card flex flex-col gap-3" data-testid="live-recorder">
      <div className="flex flex-wrap items-center gap-2">
        {!recording ? (
          <button className="btn btn-primary" disabled={disabled} onClick={start} data-testid="record">
            ● {t("judge.record")}
          </button>
        ) : (
          <button className="btn" onClick={() => stopRef.current()} data-testid="stop">
            ■ {t("judge.stop")} ({Math.max(0, CAP_S - elapsed).toFixed(0)} s)
          </button>
        )}
        <ModeBadge mode="browser_speech" />
      </div>
      {error && <p role="alert" className="text-skipped font-bold">{error}</p>}
      <video ref={preview} muted playsInline className={`w-full rounded-md bg-ink border-2 border-ink aspect-video ${recording ? "" : "hidden"}`} />
      {(recording || lines.length > 0) && (
        <div aria-live="polite">
          <p className="font-semibold">{t("judge.live")}</p>
          <ul className="text-lg">
            {lines.map((l) => (
              <li key={`${l.t_start}-${l.text}`}>
                <span className="chip">{l.t_start.toFixed(1)} s</span> {l.text}
              </li>
            ))}
            {interim && <li className="text-muted">{interim}…</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
