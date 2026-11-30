import Link from "next/link";
import { getReview, getSop, listAssessments } from "@/lib/data";
import { getT } from "@/lib/i18n";
import { getRole } from "@/lib/role";
import { ReviewForm } from "@/components/review-form";
import { listJson } from "@/lib/store";
import type { CredentialRecord } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const { lang, t } = await getT();
  const role = await getRole();
  const all = (await listAssessments()).sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
  const reviews = new Map((await Promise.all(all.map(async (a) => [a.id, await getReview(a.id)] as const))));
  const creds = await listJson<CredentialRecord>("credentials/");
  const selected = all.find((a) => a.id === id) ?? all.find((a) => !reviews.get(a.id));
  const sop = selected ? await getSop(selected.sop_id, selected.sop_version) : null;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl font-bold"><span className="swash">{t("review.title")}</span></h1>
      {role !== "supervisor" && <p className="card font-semibold">{t("review.need_supervisor")}</p>}
      {all.length === 0 && <p className="text-muted">{t("review.none")}</p>}
      <ul className="flex flex-wrap gap-2">
        {all.slice(0, 20).map((a) => (
          <li key={a.id}>
            <Link href={`/review?id=${a.id}`} className={`chip !text-sm inline-block !whitespace-normal ${a.id === selected?.id ? "!bg-marker" : ""}`}>
              {a.trainee_name} · {t(`result.${a.result}`)} · {reviews.get(a.id) ? t("review.done") : t("review.pending")}
            </Link>
          </li>
        ))}
      </ul>
      {selected && sop && (
        <ReviewForm
          a={selected}
          steps={sop.steps}
          title={lang === "hi" ? selected.task_name_hi : selected.task_name_en}
          review={reviews.get(selected.id) ?? null}
          credentialId={creds.find((c) => c.assessment_id === selected.id)?.id ?? null}
          isSupervisor={role === "supervisor"}
        />
      )}
    </div>
  );
}
