"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "./i18n-client";
import { AiLabel, ModeBadge, VerdictPill, ts } from "./badges";
import type { Assessment, Review } from "@/lib/data";
import type { Step, Verdict } from "@/lib/schemas";

const VERDICTS: Verdict[] = ["observed", "skipped", "out_of_order", "cannot_tell"];

export function ReviewForm({ a, steps, title, review, credentialId, isSupervisor }: { a: Assessment; steps: Step[]; title: string; review: Review | null; credentialId: string | null; isSupervisor: boolean }) {
  const { lang, t } = useT();
  const router = useRouter();
  const [ov, setOv] = useState<Record<string, { v: Verdict | ""; reason: string }>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function call(url: string, body: unknown) {
    setBusy(true);
    setError(null);
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(json?.error?.message ?? t("common.error"));
      return null;
    }
    return json;
  }

  const overrides = Object.entries(ov)
    .filter(([, o]) => o.v)
    .map(([step_id, o]) => ({ step_id, human_verdict: o.v as Verdict, reason: o.reason.trim() }));
  const missingReason = overrides.some((o) => o.reason.length < 3);

  return (
    <section className="card flex flex-col gap-3" data-testid="review-form">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-xl font-bold">{title} · {a.trainee_name}</h2>
        <ModeBadge mode={a.mode} />
        <span className="chip">{t("assess.result")}: {t(`result.${a.result}`)}</span>
      </div>
      <AiLabel />
      <ol className="flex flex-col gap-2">
        {a.results.map((r, i) => {
          const step = steps.find((s) => s.id === r.step_id);
          const o = ov[r.step_id] ?? { v: "", reason: "" };
          const human = review?.overrides.find((x) => x.step_id === r.step_id);
          return (
            <li key={r.step_id} className="border-t border-line pt-2 flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono">{i + 1}.</span>
                <span className="font-semibold">{step ? (lang === "hi" ? step.title_hi : step.title_en) : r.step_id}</span>
                <span className="chip">{ts(r.t_start)}</span>
                <VerdictPill v={r.verdict} mode={a.mode} />
                {human && <span className="chip">→ {t(`verdict.${human.human_verdict}`)} ({human.reason})</span>}
              </div>
              {!review && isSupervisor && (
                <div className="flex flex-wrap gap-2">
                  <select
                    aria-label={`${t("review.override")} ${r.step_id}`}
                    className="field sm:w-48"
                    value={o.v}
                    onChange={(e) => setOv({ ...ov, [r.step_id]: { ...o, v: e.target.value as Verdict | "" } })}
                  >
                    <option value="">{t("review.keep")}</option>
                    {VERDICTS.filter((v) => v !== r.verdict).map((v) => (
                      <option key={v} value={v}>{t(`verdict.${v}`)}</option>
                    ))}
                  </select>
                  {o.v && (
                    <input className="field flex-1" required minLength={3} placeholder={t("review.reason")} value={o.reason} onChange={(e) => setOv({ ...ov, [r.step_id]: { ...o, reason: e.target.value } })} />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {error && <p role="alert" className="text-skipped font-bold">{error}</p>}
      {!review && isSupervisor && (
        <button className="btn btn-primary" disabled={busy || missingReason} onClick={async () => { if (await call(`/api/assessments/${a.id}/review`, { overrides, confirm: true })) router.refresh(); }}>
          {t("review.confirm")}
        </button>
      )}
      {review && <p className="font-bold">{t("review.done")}: {t(`result.${review.result}`)} · {Math.round(review.score * 100)}%</p>}
      {review?.result === "pass" && isSupervisor && !credentialId && (
        <button className="btn btn-primary" disabled={busy} onClick={async () => { const c = await call("/api/credentials", { assessment_id: a.id }); if (c) router.push(`/credential/${c.id}`); }}>
          {t("review.issue")}
        </button>
      )}
      {credentialId && <a className="btn self-start" href={`/credential/${credentialId}`}>{t("cred.title")}</a>}
    </section>
  );
}
