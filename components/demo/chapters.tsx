"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { feedbackLines, speak } from "@/components/results-view";
import { ts, verdictBg } from "@/components/badges";
import { missedPhrase, type Sop } from "@/lib/sops";
import type { Assessment } from "@/lib/data";
import { FAST_RATE, fill, skipPoints, tamperToken, type DemoLang } from "@/lib/demo-tour";

type T = (key: string, vars?: Record<string, string | number>) => string;
export type Tr = { lang: DemoLang; t: T; hi: T; en: T };
export type Cred = { id: string; jwt: string; qr_svg: string };
export type Api = { fail: () => Promise<Assessment>; pass: () => Promise<Assessment>; cred: () => Promise<Cred> };
type ChapterProps = { tr: Tr; playing: boolean; reduced: boolean; onDone: () => void; sop: Sop; api: Api };
type TutorRes = { answer: string; step_id: string | null; clip: { t_start: number; t_end: number } | null; safety: boolean };
type Verified = { status: "valid" | "revoked" | "tampered" | "not_found"; claims: Record<string, unknown> | null; disclaimer: string };

async function call<R>(url: string, init?: RequestInit): Promise<R> {
  const res = await fetch(url, init);
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error?.message ?? `HTTP ${res.status}`);
  return json as R;
}
export const post = <R,>(url: string, body: unknown) => call<R>(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));
const poster = (src: string) => src.replace("/videos/", "/posters/").replace(".mp4", ".jpg");

/** Speaks Hindi only when the browser has a Hindi voice; otherwise stays silent. */
function speakHi(text: string) {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  if (voices.some((v) => v.lang.toLowerCase().startsWith("hi"))) speak(text, "hi");
}

export function Caption({ tr, k }: { tr: Tr; k: string }) {
  return (
    <div className="border-l-8 border-marker pl-3">
      <p className="text-xl sm:text-2xl font-bold font-hand">{tr.hi(k)}</p>
      <p className="text-base text-muted">{tr.en(k)}</p>
    </div>
  );
}

function Stamp({ text, sub, color, testId, big, delay }: { text: string; sub?: string; color: string; testId?: string; big?: boolean; delay?: string }) {
  return (
    <span className={`stamp demo-stamp self-start ${color} ${big ? "text-3xl sm:text-5xl" : "text-xl"}`} style={{ animationDelay: delay }} data-testid={testId}>
      {text}
      {sub && <small className="block text-sm normal-case tracking-normal">{sub}</small>}
    </span>
  );
}

function ErrorBox({ tr, error, onRetry }: { tr: Tr; error: string; onRetry: () => void }) {
  return (
    <div role="alert" className="card text-skipped font-bold flex flex-wrap items-center gap-3">
      {tr.t("error", { msg: error })}
      <button className="btn" onClick={onRetry}>
        ↻ {tr.t("retry_btn")}
      </button>
    </div>
  );
}

/** Plays a seeded video when the tour plays. Before the first play (or after the end) everything is revealed. */
function useSyncedVideo(ref: React.RefObject<HTMLVideoElement | null>, playing: boolean, rate: number, muted: boolean) {
  const [time, setTime] = useState(0);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = muted;
    v.defaultPlaybackRate = rate;
    v.playbackRate = rate;
  }, [ref, rate, muted]);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (playing && !v.ended) void v.play().catch(() => undefined);
    else v.pause();
  }, [ref, playing]);
  const events = {
    onTimeUpdate: (e: React.SyntheticEvent<HTMLVideoElement>) => setTime(e.currentTarget.currentTime),
    onPlay: () => setStarted(true),
    onEnded: () => setEnded(true),
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLVideoElement>) => {
      e.currentTarget.playbackRate = rate;
    },
  };
  return { events, reveal: started && !ended ? time : Infinity, started, ended };
}

export function CaptureChapter({ tr, playing, reduced, onDone, sop }: ChapterProps) {
  const [muted, setMuted] = useState(true);
  const ref = useRef<HTMLVideoElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const vid = useSyncedVideo(ref, playing, muted ? FAST_RATE : 1, muted);
  const shown = sop.steps.filter((s) => s.t_start <= vid.reveal);
  // Keep the newest sticky note in view inside the (desktop) scrolling list; never scrolls the page.
  useEffect(() => {
    if (vid.started) list.current?.scrollTo({ top: list.current.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [shown.length, vid.started, reduced]);
  return (
    <div className="grid gap-4 md:grid-cols-[3fr_2fr]">
      <div className="flex flex-col gap-2">
        <video
          ref={ref}
          {...vid.events}
          onEnded={() => {
            vid.events.onEnded();
            onDone();
          }}
          src={sop.master_video}
          poster={poster(sop.master_video)}
          muted
          playsInline
          controls
          preload="auto"
          className="w-full rounded-xl bg-ink aspect-video"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn" onClick={() => setMuted((m) => !m)} data-testid="unmute">
            {muted ? tr.t("unmute") : tr.t("mute")}
          </button>
          <span className="chip">{sop.master_name}</span>
        </div>
        <p className="text-sm text-muted">{tr.t("ch1.label")}</p>
      </div>
      <ol ref={list} className="flex flex-col gap-3 md:max-h-[30rem] md:overflow-y-auto p-1" aria-label={tr.t("ch1.name")}>
        {shown.map((s, i) => (
          <li key={s.id} className="postit demo-pop flex flex-col gap-1" data-testid={`card-${s.id}`}>
            <div className="flex items-center gap-2">
              <span className="num">{i + 1}</span>
              <strong className="font-hand text-lg">{s.title_hi}</strong>
              <span className="chip ml-auto">{ts(s.t_start)}</span>
            </div>
            <span className="text-sm text-muted">{s.title_en}</span>
            <q className="text-sm">{s.quote}</q>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ApproveChapter({ tr, onDone, sop }: ChapterProps) {
  useEffect(() => {
    const id = setTimeout(onDone, 1500);
    return () => clearTimeout(id);
  }, [onDone]);
  return (
    <div className="card relative">
      <ol className="ruled">
        {sop.steps.map((s, i) => (
          <li key={s.id} className="flex flex-wrap items-center gap-x-3">
            <span className="num">{i + 1}</span>
            <span className="font-semibold">{s.title_hi}</span>
            <span className="text-sm text-muted">{s.title_en}</span>
            {s.safety_critical && <span className="chip text-skipped">⚠ {tr.t("safety")}</span>}
          </li>
        ))}
      </ol>
      <div className="absolute right-2 top-2 sm:right-8 sm:top-12 pointer-events-none">
        <Stamp big delay="0.5s" text={tr.hi("ch2.stamp", { v: sop.version })} sub={tr.en("ch2.stamp", { v: sop.version })} color="text-observed" testId="approved-stamp" />
      </div>
      <p className="text-sm text-muted mt-2">{tr.t("ch2.by", { who: sop.approved_by ?? "—" })}</p>
    </div>
  );
}

export function TutorChapter({ tr, playing, reduced, onDone, sop }: ChapterProps) {
  const question = tr.hi("ch3.question");
  const [typed, setTyped] = useState(() => (playing && !reduced ? 0 : question.length));
  const [text, setText] = useState(question);
  const [res, setRes] = useState<{ hi: TutorRes; en: TutorRes } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const clipEnd = useRef<number | null>(null);

  function playClip(r: TutorRes) {
    const v = video.current;
    if (!v || !r.clip) return;
    v.muted = true;
    clipEnd.current = r.clip.t_end;
    v.currentTime = r.clip.t_start;
    void v.play().catch(() => undefined);
  }

  function ask(q: string) {
    setBusy(true);
    setErr(null);
    Promise.all((["hi", "en"] as const).map((lang) => post<TutorRes>("/api/tutor", { text: q, sop_id: sop.id, lang })))
      .then(([hi, en]) => {
        setRes({ hi, en });
        speakHi(hi.answer);
        if (playing && hi.clip) playClip(hi);
        else onDone();
      })
      .catch((e) => setErr(msg(e)))
      .finally(() => setBusy(false));
  }

  useEffect(() => {
    if (typed < question.length) {
      const id = setTimeout(() => setTyped((n) => n + 1), 70);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => ask(question), 300);
    return () => clearTimeout(id);
    // Runs the typing animation once, then asks once; ask/question are fixed for this chapter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed]);

  const typing = typed < question.length;
  const cited = res?.hi.step_id ?? null;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="flex flex-col gap-3">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) ask(text);
          }}
        >
          <input
            className={`field text-xl font-hand ${typing ? "demo-caret" : ""}`}
            value={typing ? question.slice(0, typed) : text}
            readOnly={typing}
            onChange={(e) => setText(e.target.value)}
            aria-label={tr.t("ch3.question")}
            lang="hi"
          />
          <button className="btn btn-primary" disabled={busy || typing}>
            {tr.t("ch3.ask")}
          </button>
        </form>
        {busy && <p role="status">{tr.t("loading")}</p>}
        {err && <ErrorBox tr={tr} error={err} onRetry={() => ask(text)} />}
        {res && (
          <div className="card demo-pop flex flex-col gap-2" data-testid="tutor-answer">
            <p className="text-xl font-bold font-hand" lang="hi">
              🔊 {res.hi.answer}
            </p>
            <p className="text-muted">{res.en.answer}</p>
            {res.hi.clip && (
              <button className="btn self-start" onClick={() => playClip(res.hi)}>
                {tr.t("ch3.play_clip")} <span className="chip">{`${ts(res.hi.clip.t_start)}–${ts(res.hi.clip.t_end)}`}</span>
              </button>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-3">
        <video
          ref={video}
          src={sop.master_video}
          poster={poster(sop.master_video)}
          muted
          playsInline
          controls
          preload="auto"
          className="w-full rounded-xl bg-ink aspect-video"
          onTimeUpdate={(e) => {
            if (clipEnd.current !== null && e.currentTarget.currentTime >= clipEnd.current) {
              e.currentTarget.pause();
              clipEnd.current = null;
              onDone();
            }
          }}
        />
        <ol className="flex flex-col gap-1">
          {sop.steps.map((s, i) => (
            <li key={s.id} className={`flex items-center gap-2 ${cited === s.id ? "font-bold" : "text-muted"}`} data-cited={cited === s.id || undefined}>
              <span className="num">{i + 1}</span>
              <span className={cited === s.id ? "swash" : ""}>{s.title_hi}</span>
              {cited === s.id && <span className="chip demo-pop">← {tr.t("ch3.cited")}</span>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Timeline({ a, reveal, tr }: { a: Assessment; reveal: number; tr: Tr }) {
  const dur = Math.max(...a.segments.map((s) => s.t_end), ...a.results.map((r) => r.t_end ?? 0), 1);
  const pct = (x: number) => `${(x / dur) * 100}%`;
  return (
    <div className="relative h-32 mx-6" role="list">
      <div className="absolute inset-x-0 top-[4.5rem] h-10 border-2 border-ink rounded-lg bg-card" aria-hidden />
      {a.results.map(
        (r) =>
          r.t_start !== null &&
          r.t_end !== null && (
            <div key={r.step_id} role="listitem" aria-label={`${r.step_id} ${r.verdict}`} className="absolute top-[4.75rem] h-8" style={{ left: pct(r.t_start), width: pct(r.t_end - r.t_start) }}>
              <div className={`${verdictBg(r.verdict)} marker-bar h-full text-white text-xs font-bold flex items-center pl-1 overflow-hidden`} style={{ width: `${fill(reveal, r.t_start, r.t_end) * 100}%` }}>
                {r.step_id}
              </div>
            </div>
          ),
      )}
      {skipPoints(a.results)
        .filter((s) => reveal >= s.at)
        .map((s) => (
          <div key={s.step_id} role="listitem" className="absolute top-0 -translate-x-1/2 flex flex-col items-center" style={{ left: pct(s.at) }}>
            <Stamp text={tr.hi("ch4.missed")} sub={`${s.step_id} · ${ts(s.at)}`} color="text-skipped" testId="missed-stamp" />
            <div className="w-1 h-12 bg-skipped" />
          </div>
        ))}
    </div>
  );
}

export function AssessChapter({ tr, playing, onDone, sop, api, clip, run, confirm }: ChapterProps & { clip: string; run: () => Promise<Assessment>; confirm?: boolean }) {
  const [a, setA] = useState<Assessment | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [cred, setCred] = useState<Cred | null>(null);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  const vid = useSyncedVideo(ref, playing, FAST_RATE, true);
  const src = `/seed/videos/${clip}.mp4`;

  const load = () =>
    run().then(
      (x) => setA(x),
      (e) => setErr(msg(e)),
    );
  useEffect(() => {
    load();
    // One assessment per chapter visit (the shared promise dedupes it).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showResult = !!a && (vid.ended || !vid.started);
  const lines = a
    ? { hi: feedbackLines(a, sop.steps, tr.hi, (s) => missedPhrase(sop.task_key, s)), en: feedbackLines(a, sop.steps, tr.en, (s) => s.title_en) }
    : null;

  function doConfirm() {
    setBusy(true);
    setErr(null);
    api
      .cred()
      .then((c) => {
        setCred(c);
        onDone();
      })
      .catch((e) => setErr(msg(e)))
      .finally(() => setBusy(false));
  }

  useEffect(() => {
    if (!showResult || !lines) return;
    if (lines.hi.length) speakHi(lines.hi.join("। "));
    if (!confirm) onDone();
    // Speak once when the result stamp lands.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showResult]);

  useEffect(() => {
    if (!confirm || !showResult || a?.result !== "pass" || !playing || cred) return;
    const id = setTimeout(doConfirm, 1500);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showResult, playing]);

  const color = a?.result === "pass" ? "text-observed" : a?.result === "fail" ? "text-skipped" : "text-cannot_tell";
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-[3fr_2fr] items-start">
        <video ref={ref} {...vid.events} src={src} poster={poster(src)} muted playsInline controls preload="auto" className="w-full rounded-xl bg-ink aspect-video" />
        <div className="flex flex-col gap-3">
          {!a && !err && <p role="status">{tr.t("loading")}</p>}
          {showResult && a && (
            <div className="flex flex-wrap items-center gap-3">
              <Stamp big text={tr.hi(`result.${a.result}`)} sub={tr.en(`result.${a.result}`)} color={color} testId={`${a.result}-stamp`} />
              <span className="chip text-base">
                {tr.t("score")} {Math.round(a.score * 100)}%
              </span>
            </div>
          )}
          {showResult && lines && lines.hi.length > 0 && (
            <div className="card demo-pop" data-testid="feedback">
              {lines.hi.map((l) => (
                <p key={l} className="text-xl sm:text-2xl font-bold font-hand" lang="hi">
                  🔊 {l}
                </p>
              ))}
              {lines.en.map((l) => (
                <p key={l} className="text-muted">
                  {l}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
      {a && <Timeline a={a} reveal={vid.reveal} tr={tr} />}
      {err && <ErrorBox tr={tr} error={err} onRetry={() => (setErr(null), a ? doConfirm() : load())} />}
      {confirm && showResult && a?.result === "pass" && !cred && (
        <button className="btn btn-primary text-xl self-start" disabled={busy} onClick={doConfirm} data-testid="confirm">
          {busy ? tr.t("ch5.confirming") : tr.t("ch5.confirm")}
        </button>
      )}
      {cred && (
        <div className="card flex flex-wrap items-center gap-4 demo-pop" data-testid="credential">
          <div className="w-48 h-48 sm:w-56 sm:h-56 shrink-0" data-testid="qr" dangerouslySetInnerHTML={{ __html: cred.qr_svg }} />
          <div className="flex flex-col gap-2 min-w-0">
            <Stamp text={tr.hi("ch5.issued")} sub={tr.en("ch5.issued")} color="text-observed" />
            <span className="chip self-start break-all whitespace-normal">{cred.id}</span>
            <p className="text-sm">
              {tr.hi("ch6.disclaimer")}
              <br />
              <span className="text-muted">{tr.en("ch6.disclaimer")}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function Claims({ tr, claims }: { tr: Tr; claims: Record<string, unknown> }) {
  const subject = (claims.vc as { credentialSubject?: Record<string, string | number> } | undefined)?.credentialSubject ?? {};
  const rows: [string, unknown][] = [
    [tr.t("claim.name"), subject.name],
    [tr.t("claim.task"), subject.task],
    [tr.t("claim.sop"), subject.sop_version],
    [tr.t("score"), subject.score !== undefined ? `${Math.round(Number(subject.score) * 100)}%` : undefined],
    [tr.t("claim.attested"), subject.attested_by],
    [tr.t("claim.issuer"), claims.iss],
  ];
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="font-semibold break-all">{String(v ?? "—")}</dd>
        </div>
      ))}
    </dl>
  );
}

function CloseCard({ tr }: { tr: Tr }) {
  return (
    <div className="card card-2 flex flex-col items-center gap-3 text-center" data-testid="close-card">
      <p className="text-3xl sm:text-4xl font-extrabold font-hand" lang="hi">
        <span className="swash">{tr.hi("close.line")}</span>
      </p>
      <p className="text-xl">{tr.en("close.line")}</p>
      <p className="postit text-left max-w-xl">
        {tr.hi("close.capsule")}
        <br />
        <span className="text-sm text-muted">{tr.en("close.capsule")}</span>
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link className="btn btn-primary" href="/judge">
          {tr.t("close.judge")} → /judge
        </Link>
        <Link className="btn" href="/eval">
          {tr.t("close.eval")} → /eval
        </Link>
        <a className="btn" href="https://github.com/vj-io/ustaad" target="_blank" rel="noreferrer">
          {tr.t("close.repo")}
        </a>
      </div>
    </div>
  );
}

export function VerifyChapter({ tr, playing, onDone, api }: ChapterProps) {
  const [cred, setCred] = useState<Cred | null>(null);
  const [ok, setOk] = useState<Verified | null>(null);
  const [bad, setBad] = useState<(Verified & { change: ReturnType<typeof tamperToken> }) | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    api
      .cred()
      .then(async (c) => {
        setCred(c);
        setOk(await call<Verified>(`/verify/${c.id}?format=json&t=${c.jwt}`));
      })
      .catch((e) => setErr(msg(e)));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function tamper() {
    if (!cred) return;
    const change = tamperToken(cred.jwt);
    setBusy(true);
    call<Verified>(`/verify/${cred.id}?format=json&t=${change.token}`)
      .then((r) => {
        setBad({ ...r, change });
        onDone();
      })
      .catch((e) => setErr(msg(e)))
      .finally(() => setBusy(false));
  }

  useEffect(() => {
    if (!playing || !ok || bad) return;
    const id = setTimeout(tamper, 3000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, ok, bad]);

  const c = bad?.change;
  return (
    <div className="flex flex-col gap-4">
      {!ok && !err && <p role="status">{tr.t("loading")}</p>}
      {err && <ErrorBox tr={tr} error={err} onRetry={() => (setErr(null), ok ? tamper() : load())} />}
      {cred && ok && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card flex flex-col gap-3">
            <Stamp big text={tr.hi(`status.${ok.status}`)} sub={tr.en(`status.${ok.status}`)} color={ok.status === "valid" ? "text-valid" : "text-tampered"} testId={ok.status === "valid" ? "valid-stamp" : "verify-status-stamp"} />
            {ok.claims && <Claims tr={tr} claims={ok.claims} />}
            <p className="font-semibold border-l-8 border-marker pl-2">
              {ok.disclaimer}
              <br />
              <span className="text-sm text-muted" lang="hi">
                {tr.hi("ch6.disclaimer")}
              </span>
            </p>
            <a className="btn self-start" href={`/verify/${cred.id}?t=${cred.jwt}`} data-testid="verify-link">
              {tr.t("ch6.open")} ↗
            </a>
          </div>
          <div className="card flex flex-col gap-3">
            <button className="btn self-start" onClick={tamper} disabled={busy} data-testid="tamper">
              {tr.t("ch6.tamper")}
            </button>
            {bad && c && (
              <>
                <p className="font-mono text-sm break-all">
                  …{bad.change.token.slice(Math.max(0, c.index - 14), c.index)}
                  <mark className="bg-marker text-ink font-bold px-0.5">{c.to}</mark>
                  {bad.change.token.slice(c.index + 1, c.index + 15)}…
                </p>
                <p className="text-sm text-muted">{tr.t("ch6.changed", { i: c.index + 1, from: c.from, to: c.to })}</p>
                <Stamp big text={tr.hi(`status.${bad.status}`)} sub={tr.en(`status.${bad.status}`)} color={bad.status === "tampered" ? "text-tampered" : "text-valid"} testId={bad.status === "tampered" ? "tampered-stamp" : "tamper-result-stamp"} />
              </>
            )}
          </div>
        </div>
      )}
      <CloseCard tr={tr} />
    </div>
  );
}
