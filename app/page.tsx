import Link from "next/link";
import { getT } from "@/lib/i18n";
import { listJson } from "@/lib/store";
import type { CredentialRecord } from "@/lib/data";
import { CameraIcon, CertificateIcon, ChecklistIcon, MicIcon } from "@/components/icons";
import { CapsuleNote, HeroSketch } from "@/components/hero-sketch";

export const dynamic = "force-dynamic";

const FLOW = [
  { key: "capture", Icon: CameraIcon, href: "/capture" },
  { key: "teach", Icon: MicIcon, href: "/tutor" },
  { key: "test", Icon: ChecklistIcon, href: "/judge" },
  { key: "certify", Icon: CertificateIcon, href: "/review" },
] as const;

async function sampleCredential(): Promise<CredentialRecord | null> {
  try {
    const all = await listJson<CredentialRecord>("credentials/");
    return all.sort((a, b) => (b.issued_at ?? "").localeCompare(a.issued_at ?? ""))[0] ?? null;
  } catch {
    return null;
  }
}

function FlowArrow({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 60 40" className={`draw ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <path pathLength={1} d="M4 21c10-3 24-4 46-1" />
      <path pathLength={1} className="d2" d="M38 9c5 4 9 7 13 11-4 3-8 7-12 12" />
    </svg>
  );
}

export default async function Landing() {
  const { t } = await getT();
  const sample = await sampleCredential();
  return (
    <div className="flex flex-col gap-8">
      <section className="grid gap-6 lg:grid-cols-[3fr_2fr] items-center pt-2">
        <div className="flex flex-col gap-3">
          <h1 className="text-5xl sm:text-7xl font-bold leading-tight">
            <span className="swash">{t("landing.banner")}</span>
          </h1>
          <p className="hand text-2xl sm:text-4xl font-bold leading-snug" lang="hi">{t("landing.tag_hi")}</p>
          <p className="text-lg text-muted" lang="en">{t("landing.tag_en")}</p>
        </div>
        <HeroSketch labels={[t("hero.speak"), t("hero.steps"), t("hero.proof")]} />
      </section>

      <section aria-labelledby="flow-h">
        <h2 id="flow-h" className="text-2xl font-bold mb-3">{t("landing.loop")}</h2>
        <ol className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] items-center gap-2">
          {FLOW.map(({ key, Icon, href }, i) => (
            <li key={key} className="contents">
              <Link href={href} className={`card ${i % 2 ? "card-2" : ""} flex md:flex-col items-center md:items-start gap-3 hover:-translate-y-0.5 transition-transform`}>
                <span className="num shrink-0">{i + 1}</span>
                <Icon className="w-12 h-12 shrink-0" />
                <span>
                  <strong className="hand text-2xl block">{t(`flow.${key}`)}</strong>
                  <span className="text-sm text-muted">{t(`flow.${key}_note`)}</span>
                </span>
              </Link>
              {i < FLOW.length - 1 && <FlowArrow className="w-14 h-10 justify-self-center rotate-90 md:rotate-0 text-ink" />}
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-4">
        <Link href="/demo" className="btn btn-primary text-2xl !min-h-16 !px-8">
          {t("landing.cta_demo")} →
        </Link>
        <Link href="/judge" className="btn text-xl !min-h-14">
          {t("landing.cta")} →
        </Link>
        <p className="hand text-lg text-muted">{t("landing.cta_note")}</p>
      </section>

      <section className="grid gap-5 md:grid-cols-[1fr_2fr]">
        <div className="card card-2 flex flex-col gap-1">
          <p className="hand text-6xl font-bold"><span className="swash">4.2%</span></p>
          <p className="font-semibold">{t("problem.text")}</p>
          <p className="text-sm text-muted">{t("problem.source")}</p>
        </div>
        <div className="card flex flex-col gap-2">
          <h2 className="text-2xl font-bold">{t("trust.title")}</h2>
          <ul className="ruled">
            {["1", "2", "3"].map((k) => (
              <li key={k} className="flex gap-3 items-start">
                <span className="num">✓</span>
                <span>{t(`trust.${k}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CapsuleNote title={t("capsule.title")} body={t("capsule.body")} />

      <section className="postit flex flex-col gap-2" aria-labelledby="limits-h">
        <h2 id="limits-h" className="text-xl font-bold">{t("limits.title")}</h2>
        <p>{t("limits.text")}</p>
        <p className="text-sm">{t("landing.synthetic")}</p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href="/eval" className="btn">{t("landing.eval_link")}</Link>
          {sample && (
            <Link href={`/verify/${sample.id}?t=${sample.jwt}`} className="btn">{t("landing.verify_link")}</Link>
          )}
        </div>
      </section>
    </div>
  );
}
