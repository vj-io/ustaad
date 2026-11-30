import { notFound } from "next/navigation";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { getCredential, verifyById } from "@/lib/data";
import { getT } from "@/lib/i18n";
import { CredentialCard } from "@/components/credential-card";
import { RevokeButton } from "@/components/revoke-button";

export const dynamic = "force-dynamic";

export default async function CredentialPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t } = await getT();
  const rec = await getCredential(id);
  if (!rec) notFound();
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const qr = await QRCode.toString(`${origin}/verify/${id}?t=${rec.jwt}`, { type: "svg", margin: 1 });
  const status = await verifyById(id);
  return (
    <div className="flex flex-col gap-4 max-w-2xl">
      <CredentialCard id={rec.id} name={rec.worker_name} task={rec.task} sopVersion={rec.sop_version} date={rec.issued_at.slice(0, 10)} qrSvg={qr} />
      <p className="stamp text-xl self-start !text-ink" style={{ "--stamp": `var(--color-${status.status === "not_found" ? "cannot_tell" : status.status})` } as React.CSSProperties} data-status={status.status}>{t(`verify.${status.status}`)}</p>
      <div className="flex flex-wrap gap-2">
        <a className="btn btn-primary" href={`/verify/${id}?t=${rec.jwt}`}>{t("judge.open_verify")}</a>
        <a className="btn" href={`data:application/jwt;charset=utf-8,${encodeURIComponent(rec.jwt)}`} download={`ustaad-credential-${id}.jwt`}>{t("cred.download")}</a>
        {status.status === "valid" && <RevokeButton id={id} />}
      </div>
    </div>
  );
}
