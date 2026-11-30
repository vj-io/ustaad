import Link from "next/link";
import { listAssessments } from "@/lib/data";
import { getT } from "@/lib/i18n";
import { TRAINEE_CLIPS } from "@/lib/sops";
import { AssessRunner } from "@/components/assess-runner";

export const dynamic = "force-dynamic";

export default async function AssessPage() {
  const { lang, t } = await getT();
  const list = (await listAssessments()).sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? "")).slice(0, 30);
  const clips = TRAINEE_CLIPS.map((c) => ({ clip: c.file.replace(/\.mp4$/, ""), task: c.task, trainee: c.trainee, kind: c.kind }));
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-4xl font-bold"><span className="swash">{t("assess.title")}</span></h1>
      <AssessRunner clips={clips} />
      <section>
        <h2 className="text-xl font-bold mb-2">{t("assess.list")}</h2>
        {list.length === 0 && <p className="text-muted">{t("assess.none")}</p>}
        <ul className="flex flex-col gap-2">
          {list.map((a) => (
            <li key={a.id}>
              <Link href={`/assess/${a.id}`} className="card flex flex-wrap gap-2 items-center">
                <span className="font-semibold">{a.trainee_name}</span>
                <span>{lang === "hi" ? a.task_name_hi : a.task_name_en}</span>
                <span className="chip">{t(`result.${a.result}`)}</span>
                <span className="chip ml-auto">{a.created_at.slice(0, 16).replace("T", " ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
