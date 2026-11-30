/** Speech bubble -> numbered steps -> QR stamp, drawn on load (static under prefers-reduced-motion). */
export function HeroSketch({ labels }: { labels: [string, string, string] }) {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, pathLength: 1 };
  return (
    <svg viewBox="0 0 420 170" className="draw w-full max-w-xl text-ink" role="img" aria-label={labels.join(" → ")}>
      <g>
        <path {...s} d="M18 22c30-6 74-6 100 1 6 18 6 44 1 62-20 4-44 4-62 2l-20 20 3-21c-10-1-18-2-24-4-4-20-4-42 2-60z" fill="var(--color-card)" />
        <path {...s} d="M34 44c18-1 44-1 66 0M34 58c14 0 30 0 52 1M34 72c10-1 22 0 36 0" />
      </g>
      <path {...s} className="d2" d="M132 60c12-2 22-2 34 0m-9-9c4 3 7 6 10 9-3 3-6 6-10 10" />
      <g className="d2">
        <path {...s} className="d2" d="M186 18c26-3 52-2 78 1 3 40 3 80 0 116-26 3-52 3-78 0-3-38-3-78 0-117z" fill="var(--color-card)" />
        <path {...s} className="d2" d="M197 42c3-5 11-5 13 0 2 6-6 9-12 6M219 44h34M197 76c4-5 12-5 13 1 1 6-8 9-13 5M219 78h30M197 110c4-5 12-5 13 1 1 6-8 9-13 5M219 112h26" />
      </g>
      <path {...s} className="d3" d="M276 60c12-2 22-2 34 0m-9-9c4 3 7 6 10 9-3 3-6 6-10 10" />
      <g className="d3">
        <path {...s} className="d3" d="M330 24c26-3 50-2 72 1 3 30 3 60 0 88-24 3-48 3-72 0-3-30-3-60 0-89z" fill="var(--color-marker)" />
        <path {...s} className="d3" d="M342 36h18v18h-18zM372 36h18v18h-18zM342 84h18v18h-18zM372 72h8M384 72v10M372 92h18v10M366 60v8M352 66h8" />
      </g>
      <text x="68" y="150" textAnchor="middle" className="hand" fontSize="17" fill="currentColor">{labels[0]}</text>
      <text x="225" y="160" textAnchor="middle" className="hand" fontSize="17" fill="currentColor">{labels[1]}</text>
      <text x="366" y="140" textAnchor="middle" className="hand" fontSize="17" fill="currentColor">{labels[2]}</text>
    </svg>
  );
}

/** "Message for the 2036 Capsule" envelope note. */
export function CapsuleNote({ title, body }: { title: string; body: string }) {
  return (
    <aside className="card card-2 flex gap-4 items-start">
      <svg viewBox="0 0 64 48" className="w-16 h-12 shrink-0" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 8c18-2 38-2 56 0 1 11 1 22 0 33-19 2-38 2-56 0-1-11-1-22 0-33z" fill="var(--color-sticky)" />
        <path d="M5 9c9 8 18 14 27 18 9-4 18-10 27-18" />
        <circle cx="32" cy="28" r="6" fill="var(--color-skipped)" stroke="var(--color-ink)" />
      </svg>
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="hand text-lg">{body}</p>
      </div>
    </aside>
  );
}
