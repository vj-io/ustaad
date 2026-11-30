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
      <h1 className="text-3xl sm:text-5xl font-extrabold">{t("judge.title")}</h1>
      <p className="text-lg">{t("judge.sub")}</p>
      <p className="chip self-start">
        SOP v{sop.version} · {lang === "hi" ? sop.name_hi : sop.name_en} · {sop.steps.length} {t("judge.steps")}
      </p>
      <JudgeClient sop={sop} />
    </div>
  );
}
