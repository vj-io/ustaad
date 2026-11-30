import Link from "next/link";
import { getT } from "@/lib/i18n";
import { listSops } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function SopList() {
  const { t, lang } = await getT();
  const sops = await listSops();
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold"><span className="swash">{t("sop.list")}</span></h1>
      <ul className="grid gap-3 sm:grid-cols-2">
        {sops.map((s) => (
          <li key={s.id}>
            <Link href={`/sop/${s.id}`} className="card block hover:border-ink">
              <p className="text-lg font-bold">{lang === "hi" ? s.name_hi : s.name_en}</p>
              <p className="text-sm text-muted">{s.master_name} · {s.trade}</p>
              <p className="mt-1 flex gap-2">
                <span className="chip">v{s.version}</span>
                <span className={`chip ${s.status === "approved" ? "!border-observed !border-2 font-bold" : "!bg-marker"}`}>{t(`sop.status.${s.status}`)}</span>
                <span className="chip">{t("sop.n_steps", { n: s.steps.length })}</span>
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
