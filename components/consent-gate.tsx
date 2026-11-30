"use client";
import { useState } from "react";
import { useT } from "./i18n-client";

/** Blocks its children until the user agrees; writes an append-only consent record. */
export function ConsentGate({ scope, children }: { scope: string; children: React.ReactNode }) {
  const { t } = useT();
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  if (ok) return <>{children}</>;
  return (
    <div className="card space-y-3 border-l-4 !border-l-amber">
      <h2 className="text-xl font-bold">{t("consent.title")}</h2>
      <p>{t("consent.body")}</p>
      {err && <p className="text-skipped font-semibold">{t("common.error")}</p>}
      <button
        className="btn btn-primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const res = await fetch("/api/consent", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scope }) }).catch(() => null);
          setBusy(false);
          if (res?.ok) setOk(true);
          else setErr(true);
        }}
      >
        {t("consent.agree")}
      </button>
    </div>
  );
}
