"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "./i18n-client";

export function RevokeButton({ id }: { id: string }) {
  const { t } = useT();
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-wrap gap-2 w-full"
      onSubmit={async (e) => {
        e.preventDefault();
        const res = await fetch(`/api/credentials/${id}/revoke`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reason }) });
        if (!res.ok) setError((await res.json())?.error?.message ?? t("common.error"));
        else router.refresh();
      }}
    >
      <input className="field flex-1" required minLength={3} placeholder={t("review.reason")} value={reason} onChange={(e) => setReason(e.target.value)} />
      <button className="btn">{t("cred.revoke")}</button>
      {error && <p role="alert" className="text-skipped w-full">{error}</p>}
    </form>
  );
}
