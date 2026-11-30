import { getT } from "@/lib/i18n";
import { SEEDED_SOPS } from "@/lib/sops";
import { TutorChat } from "@/components/tutor-chat";

export default async function TutorPage({ searchParams }: { searchParams: Promise<{ sop?: string }> }) {
  const { sop } = await searchParams;
  const { t, lang } = await getT();
  const current = SEEDED_SOPS.find((s) => s.id === sop) ?? SEEDED_SOPS[0];
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold"><span className="swash">{t("tutor.title")}</span></h1>
      <nav className="flex flex-wrap gap-2" aria-label={t("tutor.pick")}>
        {SEEDED_SOPS.map((s) => (
          <a key={s.id} href={`/tutor?sop=${s.id}`} className={`btn ${s.id === current.id ? "btn-primary" : ""}`}>
            {lang === "hi" ? s.name_hi : s.name_en}
          </a>
        ))}
      </nav>
      <TutorChat key={current.id} sopId={current.id} video={current.master_video} />
    </div>
  );
}
