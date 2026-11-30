import { getT } from "@/lib/i18n";
import { SEEDED_SOPS } from "@/lib/sops";
import { SYNTHETIC_ORGS, heatmap } from "@/lib/cluster";

const BUCKETS = ["bg-skipped", "bg-out_of_order", "bg-amber", "bg-observed/70", "bg-observed"];

export default async function ClusterPage() {
  const { t, lang } = await getT();
  const cells = heatmap();
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold"><span className="swash">{t("cluster.title")}</span></h1>
      <p className="stamp text-2xl !text-ink">{t("common.synthetic")}</p>
      <p className="text-ink-2">{t("cluster.sub")}</p>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="p-2 text-left">{t("cluster.unit")}</th>
              {SEEDED_SOPS.map((s) => (
                <th key={s.id} className="p-2 text-left">{lang === "hi" ? s.name_hi : s.name_en}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SYNTHETIC_ORGS.map((o) => (
              <tr key={o.id} className="border-t border-line">
                <th className="p-2 text-left font-semibold">
                  {o.name}
                  <br />
                  <span className="text-muted font-normal">{o.place}</span>
                </th>
                {SEEDED_SOPS.map((s) => {
                  const c = cells.find((x) => x.org === o.name && x.task === s.name_en)!;
                  const b = BUCKETS[Math.min(4, Math.floor(c.pass_rate * 5))];
                  return (
                    <td key={s.id} className="p-1">
                      <div className="border-2 border-ink rounded-md p-2 text-center min-h-12 bg-card">
                        <span className={`${b} marker-bar block h-2.5 mb-1`} aria-hidden="true" />
                        <span className="font-mono font-bold text-lg">{Math.round(c.pass_rate * 100)}%</span>
                        <br />
                        <span className="font-mono text-xs">n={c.n}</span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted">{t("cluster.legend")}</p>
    </div>
  );
}
