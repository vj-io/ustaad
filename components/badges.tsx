"use client";
import { useT } from "./i18n-client";
import type { Verdict } from "@/lib/schemas";

export type ModeKey = "gemini" | "narration" | "mock" | "browser_speech";

export function ModeBadge({ mode }: { mode: ModeKey }) {
  const { t } = useT();
  return <span className="chip hand !text-sm font-bold !border-dashed">{t(`mode.${mode}`)}</span>;
}

export function AiLabel() {
  const { t } = useT();
  return <p className="hand text-lg font-bold"><span className="swash">{t("ai.suggestion")}</span></p>;
}

export function CostBadges({ cost, latency }: { cost: number; latency: number }) {
  const { t } = useT();
  return (
    <span className="flex gap-2">
      <span className="chip">{t("badge.cost")} ₹{cost.toFixed(2)}</span>
      <span className="chip">{t("badge.latency")} {latency < 1000 ? `${Math.round(latency)} ms` : `${(latency / 1000).toFixed(1)} s`}</span>
    </span>
  );
}

const BG: Record<Verdict, string> = {
  observed: "bg-observed",
  skipped: "bg-skipped",
  out_of_order: "bg-out_of_order",
  cannot_tell: "bg-cannot_tell",
};

export function verdictBg(v: Verdict) {
  return BG[v];
}

/** In narration mode an "observed" step was heard, not seen, so it is labelled "Heard". */
export function VerdictPill({ v, mode }: { v: Verdict; mode?: ModeKey }) {
  const { t } = useT();
  const label = v === "observed" && mode === "narration" ? t("verdict.heard") : t(`verdict.${v}`);
  return (
    <span className="stamp text-sm !text-ink" style={{ "--stamp": `var(--color-${v})` } as React.CSSProperties}>
      {label}
    </span>
  );
}

export function ts(sec: number | null) {
  if (sec === null) return "—";
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}
