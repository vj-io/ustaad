import { notFound } from "next/navigation";
import Link from "next/link";
import { getAssessment, getReview, getSop } from "@/lib/data";
import { getT } from "@/lib/i18n";
import { ResultsClient } from "@/components/results-client";

export const dynamic = "force-dynamic";

export default async function AssessmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { lang, t } = await getT();
  const a = await getAssessment(id);
  if (!a) notFound();
  const sop = await getSop(a.sop_id, a.sop_version);
  const review = await getReview(id);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold">
        {lang === "hi" ? a.task_name_hi : a.task_name_en} · {a.trainee_name}
      </h1>
      {a.clip && <p className="text-sm text-muted">{t("judge.script_note")}</p>}
      <ResultsClient a={a} steps={sop?.steps ?? []} />
      <p className="chip self-start">{review ? `${t("review.done")}: ${t(`result.${review.result}`)}` : t("review.pending")}</p>
      <Link className="btn self-start" href={`/review?id=${a.id}`}>{t("review.title")}</Link>
    </div>
  );
}
