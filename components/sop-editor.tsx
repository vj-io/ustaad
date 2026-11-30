"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "./i18n-client";
import { ts } from "./badges";
import type { Sop } from "@/lib/sops";
import type { Role, Step } from "@/lib/schemas";

export function SopEditor({ sop, role }: { sop: Sop; role: Role }) {
  const { t } = useT();
  const router = useRouter();
  const [steps, setSteps] = useState<Step[]>(sop.steps);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const locked = sop.status === "approved";

  function update(i: number, patch: Partial<Step>) {
    setSteps((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    setDirty(true);
  }
  function move(i: number, d: -1 | 1) {
    setSteps((s) => {
      const j = i + d;
      if (j < 0 || j >= s.length) return s;
      const c = [...s];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
    setDirty(true);
  }

  async function call(url: string, method: string, body: unknown) {
    setBusy(true);
    setMsg(null);
    const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    setBusy(false);
    if (!res) return setMsg(t("common.error"));
    const data = (await res.json()) as { version?: number; error?: { message: string } };
    if (!res.ok) return setMsg(data.error?.message ?? t("common.error"));
    return data;
  }

  async function save() {
    const data = await call(`/api/sops/${sop.id}`, "PATCH", { steps });
    if (data?.version) router.push(`/sop/${sop.id}?v=${data.version}`);
  }
  async function approve() {
    const data = await call(`/api/sops/${sop.id}/approve`, "POST", { version: sop.version });
    if (data?.version) router.refresh();
  }

  return (
    <div className="grid gap-4 md:grid-cols-[2fr_3fr]">
      <div className="md:sticky md:top-4 self-start space-y-2">
        {videoError ? (
          <p className="card text-muted">{t("tutor.video_missing")}</p>
        ) : (
          <video src={sop.master_video} controls playsInline preload="metadata" className="w-full rounded-md bg-ink aspect-video border-2 border-ink" onError={() => setVideoError(true)} />
        )}
        {locked ? (
          <p className="text-sm text-ink-2">{t("sop.locked_hint")}</p>
        ) : (
          <button className="btn btn-primary w-full" onClick={approve} disabled={busy || dirty || role !== "supervisor"}>
            {t("sop.approve", { v: sop.version })}
          </button>
        )}
        {!locked && role !== "supervisor" && <p className="text-sm text-muted">{t("review.need_supervisor")}</p>}
        <button className="btn w-full" onClick={save} disabled={busy || !dirty}>
          {locked ? t("sop.save_new") : t("sop.save")}
        </button>
        {msg && <p className="text-skipped font-semibold" role="alert">{msg}</p>}
      </div>
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={s.id} className="postit space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="num">{i + 1}</span>
              <span className="chip">{s.id}</span>
              <span className="chip">{ts(s.t_start)}–{ts(s.t_end)}</span>
              <label className="flex items-center gap-1 text-sm font-semibold ml-auto min-h-12">
                <input type="checkbox" className="size-5" checked={s.safety_critical} onChange={(e) => update(i, { safety_critical: e.target.checked })} />
                {t("sop.safety")}
              </label>
              <button className="btn !min-h-12 !px-3" aria-label={t("sop.up")} onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
              <button className="btn !min-h-12 !px-3" aria-label={t("sop.down")} onClick={() => move(i, 1)} disabled={i === steps.length - 1}>↓</button>
            </div>
            <label className="block text-sm font-semibold">
              {t("sop.title_hi")}
              <input className="field" value={s.title_hi} onChange={(e) => update(i, { title_hi: e.target.value })} />
            </label>
            <label className="block text-sm font-semibold">
              {t("sop.title_en")}
              <input className="field" value={s.title_en} onChange={(e) => update(i, { title_en: e.target.value })} />
            </label>
            <label className="block text-sm font-semibold">
              {t("sop.quote")}
              <textarea className="field" rows={2} value={s.quote} onChange={(e) => update(i, { quote: e.target.value })} />
            </label>
            <label className="block text-sm font-semibold">
              {t("sop.tools")}
              <input className="field" value={s.tools.join(", ")} onChange={(e) => update(i, { tools: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} />
            </label>
            <label className="block text-sm font-semibold">
              {t("sop.acceptance")}
              <input className="field" value={s.acceptance} onChange={(e) => update(i, { acceptance: e.target.value })} />
            </label>
          </li>
        ))}
      </ol>
    </div>
  );
}
