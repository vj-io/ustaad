/** Hand-drawn line icons as inline SVG paths (no icon library). */
const base = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function CameraIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...base}>
      <path d="M6 15c0-2 1-3 3-3h7l3-4h10l3 4h7c2 0 3 1 3 3v21c0 2-1 3-3 3H9c-2 0-3-1-3-3z" />
      <path d="M24 18.5c5 0 8 3.2 8 7.6s-3.3 7.8-8 7.8-8-3.4-7.9-7.9 3-7.5 7.9-7.5z" />
      <path d="M36 17.5h2.5" />
    </svg>
  );
}

export function MicIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...base}>
      <path d="M24 6c3.5 0 5.6 2.2 5.6 5.5v12c0 3.4-2.3 5.7-5.6 5.6s-5.5-2.3-5.5-5.7v-12C18.5 8.2 20.6 6 24 6z" />
      <path d="M13 22.5c0.3 7 4.6 11.4 11 11.5s10.8-4.6 11-11.6" />
      <path d="M24 34v7.5M17 42h14" />
    </svg>
  );
}

export function ChecklistIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...base}>
      <path d="M10 7.5h28c1 0 1.6.6 1.5 1.6l-.4 30c0 1.2-.6 1.6-1.6 1.6H10.4c-1 0-1.5-.5-1.5-1.5L9 9c0-1 .3-1.5 1-1.5z" />
      <path d="M14 16l2.5 2.6L21 13.5M24.5 16.5h10M14 26l2.5 2.5 4.5-5M24.5 26.5h10M15 35.5h4M24.5 35.5h8" />
    </svg>
  );
}

export function CertificateIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...base}>
      <path d="M6 9.5h36c.8 0 1.2.4 1.2 1.2l-.3 21.8c0 .8-.4 1.2-1.2 1.2H24.5M18 33.7H7c-.8 0-1.3-.4-1.2-1.2L6.2 10.5c0-.6.1-1 .8-1z" />
      <path d="M12 16h24M12 21.5h14" />
      <path d="M21 25.5c2.8 0 4.6 1.9 4.6 4.4s-2 4.5-4.6 4.5-4.6-2-4.5-4.5 1.8-4.4 4.5-4.4z" />
      <path d="M18.3 33.5l-1.8 7.5 4.5-2.4 4.4 2.5-1.7-7.6" />
    </svg>
  );
}

/** Fat hand-drawn arrow, pointing right (rotate with CSS for other directions). */
export function FatArrow({ className = "w-16 h-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 40" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 15.5c14-.8 30-.4 46-1.2l-.6-8.6L76 20.5 49.8 35.2l.4-8.4C34.6 27 18.5 27.6 4.6 26.6z" fill="var(--color-marker)" />
    </svg>
  );
}
