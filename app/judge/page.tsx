import { notFound } from "next/navigation";
import { getApprovedSop } from "@/lib/data";
import { getT } from "@/lib/i18n";
import { JudgeClient } from "@/components/judge-client";

export const dynamic = "force-dynamic";

export default async function JudgePage() {
  const { lang, t } = await getT();
  const sop = await getApprovedSop("caliper");
  if (!sop) notFound();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl sm:text-6xl font-bold"><span className="swash">{t("judge.title")}</span></h1>
      <p className="hand text-xl">{t("judge.sub")}</p>
      <p className="chip self-start">
        SOP v{sop.version} · {lang === "hi" ? sop.name_hi : sop.name_en} · {sop.steps.length} {t("judge.steps")}
      </p>
      <JudgeClient sop={sop} />
    </div>
  );
}
