import Link from "next/link";
import { getT } from "@/lib/i18n";

export default async function Landing() {
  const { t } = await getT();
  const loop = ["l1", "l2", "l3", "l4", "l5", "l6", "l7"];
  const links = ["/capture", "/sop/caliper", "/tutor", "/assess", "/review", "/judge", "/judge"];
  return (
    <div className="flex flex-col gap-6">
      <section className="bg-ink text-paper rounded-2xl p-6 flex flex-col gap-4">
        <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">{t("landing.title")}</h1>
        <p className="text-lg">{t("landing.sub")}</p>
        <Link href="/judge" className="btn btn-primary text-xl self-start">
          {t("landing.cta")} →
        </Link>
      </section>
      <section>
        <h2 className="text-xl font-bold mb-2">{t("landing.loop")}</h2>
        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {loop.map((k, i) => (
            <li key={k}>
              <Link href={links[i]} className="card flex items-center gap-3 min-h-12 font-semibold">
                <span className="font-mono text-amber bg-ink rounded-full w-8 h-8 flex items-center justify-center">{i + 1}</span>
                {t(`landing.${k}`)}
              </Link>
            </li>
          ))}
        </ol>
      </section>
      <p className="text-sm text-muted">{t("landing.synthetic")}</p>
    </div>
  );
}
