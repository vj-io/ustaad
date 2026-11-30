"use client";
import { useT } from "./i18n-client";
import { CertificateIcon } from "./icons";
import { DEMO_ORG, SUPERVISOR_NAME } from "@/lib/demo";

/** Credential as an ID card on paper, QR on the right. */
export function CredentialCard({ id, name, task, sopVersion, date, qrSvg }: { id: string; name: string; task: string; sopVersion: number; date: string; qrSvg: string }) {
  const { t } = useT();
  return (
    <article className="card !p-0 overflow-hidden max-w-xl relative" data-testid="credential-card">
      <svg viewBox="0 0 100 100" className="absolute right-[38%] bottom-10 w-20 h-20 -rotate-12 text-observed pointer-events-none" aria-hidden="true">
        <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="200 6 40 4" />
        <circle cx="50" cy="50" r="36" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <text x="50" y="60" textAnchor="middle" fontSize="30" fontWeight="700" fill="currentColor" className="hand">उ/U</text>
      </svg>
      <header className="border-b-2 border-ink px-4 py-2 flex items-center gap-2 bg-[var(--color-marker)]">
        <CertificateIcon className="w-8 h-8" />
        <strong className="hand text-2xl">{t("app.name")}</strong>
        <span className="hand ml-auto">{t("cred.passport")}</span>
      </header>
      <div className="p-4 flex gap-4 items-start">
        <dl className="flex-1 grid gap-0.5 text-sm min-w-0">
          <dt className="text-muted">{t("cred.worker")}</dt>
          <dd className="hand text-2xl font-bold leading-tight">{name}</dd>
          <dt className="text-muted">{t("cred.task")}</dt>
          <dd className="font-semibold">{task}</dd>
          <dt className="text-muted">{t("cred.sop")}</dt>
          <dd className="font-mono">v{sopVersion}</dd>
          <dt className="text-muted">{t("cred.date")}</dt>
          <dd className="font-mono">{date}</dd>
          <dt className="text-muted">{t("cred.issuer")}</dt>
          <dd>{SUPERVISOR_NAME}, {DEMO_ORG}</dd>
          <dt className="text-muted">ID</dt>
          <dd className="font-mono break-all">{id}</dd>
        </dl>
        <figure className="w-36 sm:w-48 shrink-0 text-center">
          <div className="border-2 border-ink rounded-md p-1 bg-white" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          <figcaption className="hand text-sm">{t("cred.scan")}</figcaption>
        </figure>
      </div>
      <footer className="border-t-2 border-dashed border-ink text-xs font-semibold px-4 py-2">{t("cred.disclaimer")}</footer>
    </article>
  );
}
