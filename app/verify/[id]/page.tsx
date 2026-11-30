import { verifyById } from "@/lib/data";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

const STAMP = { valid: "text-valid", revoked: "text-ink", tampered: "text-tampered", not_found: "text-cannot_tell" } as const;

export default async function VerifyPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const { id } = await params;
  const { t: token } = await searchParams;
  const { t } = await getT();
  const r = await verifyById(id, token);
  const subject = (r.claims?.vc as { credentialSubject?: Record<string, string | number> } | undefined)?.credentialSubject;
  const rows: [string, string | number | undefined][] = subject
    ? [
        [t("cred.worker"), subject.name],
        [t("cred.task"), subject.task],
        [t("cred.sop"), subject.sop_version],
        [t("assess.score"), `${Math.round(Number(subject.score) * 100)}%`],
        [t("cred.issuer"), String(r.claims?.iss ?? "")],
        [t("cred.date"), r.claims?.iat ? new Date(Number(r.claims.iat) * 1000).toISOString().slice(0, 10) : ""],
        ["Attested by", subject.attested_by],
        [t("cred.hash"), subject.evidence_sha256],
      ]
    : [];
  return (
    <div className="flex flex-col gap-4 max-w-2xl">
      <h1 className="text-3xl font-bold"><span className="swash">{t("verify.title")}</span></h1>
      <div className="card flex items-center justify-center py-8">
        <strong className={`stamp text-5xl ${STAMP[r.status]}`} style={{ "--stamp": `var(--color-${r.status === "not_found" ? "cannot_tell" : r.status})` } as React.CSSProperties} data-testid="verify-status" data-status={r.status}>
          {t(`verify.${r.status}`)}
        </strong>
      </div>
      {r.revoked_at && <p className="chip self-start">revoked_at {r.revoked_at}</p>}
      <p className="postit font-semibold">{t("cred.disclaimer")}</p>
      {rows.length > 0 && (
        <dl className="card grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd className={`break-all ${k === t("cred.hash") || k === t("cred.issuer") ? "font-mono text-sm" : "font-semibold"}`}>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <a className="btn self-start" href={`/verify/${id}?format=json${token ? `&t=${token}` : ""}`}>
        {t("verify.json")}
      </a>
    </div>
  );
}
