import { notFound } from "next/navigation";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { getCredential, verifyById } from "@/lib/data";
import { getT } from "@/lib/i18n";
import { DEMO_ORG, SUPERVISOR_NAME } from "@/lib/role";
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
      <article className="rounded-2xl overflow-hidden border-2 border-ink bg-card shadow-lg" data-testid="credential-card">
        <header className="bg-ink text-paper px-4 py-2 flex items-center justify-between">
          <strong className="text-amber text-xl">{t("app.name")}</strong>
          <span className="text-sm">{t("cred.title")}</span>
        </header>
        <div className="p-4 flex gap-4 items-start">
          <dl className="flex-1 grid gap-1 text-sm">
            <dt className="text-muted">{t("cred.worker")}</dt>
            <dd className="text-xl font-extrabold">{rec.worker_name}</dd>
            <dt className="text-muted">{t("cred.task")}</dt>
            <dd className="font-semibold">{rec.task}</dd>
            <dt className="text-muted">{t("cred.sop")}</dt>
            <dd className="font-mono">v{rec.sop_version}</dd>
            <dt className="text-muted">{t("cred.date")}</dt>
            <dd className="font-mono">{rec.issued_at.slice(0, 10)}</dd>
            <dt className="text-muted">{t("cred.issuer")}</dt>
            <dd>{SUPERVISOR_NAME}, {DEMO_ORG}</dd>
            <dt className="text-muted">ID</dt>
            <dd className="font-mono break-all">{rec.id}</dd>
          </dl>
          <figure className="w-40 sm:w-56 shrink-0 text-center">
            <div dangerouslySetInnerHTML={{ __html: qr }} />
            <figcaption className="text-xs">{t("cred.scan")}</figcaption>
          </figure>
        </div>
        <footer className="bg-amber text-ink text-xs font-semibold px-4 py-2">{t("cred.disclaimer")}</footer>
      </article>
      <p className="chip self-start" data-status={status.status}>{t(`verify.${status.status}`)}</p>
      <div className="flex flex-wrap gap-2">
        <a className="btn btn-primary" href={`/verify/${id}?t=${rec.jwt}`}>{t("judge.open_verify")}</a>
        <a className="btn" href={`data:application/jwt;charset=utf-8,${encodeURIComponent(rec.jwt)}`} download={`ustaad-credential-${id}.jwt`}>{t("cred.download")}</a>
        {status.status === "valid" && <RevokeButton id={id} />}
      </div>
    </div>
  );
}
