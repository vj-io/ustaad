import { notFound } from "next/navigation";
import { getT } from "@/lib/i18n";
import { getSop } from "@/lib/data";
import { getRole } from "@/lib/role";
import { SopEditor } from "@/components/sop-editor";

export const dynamic = "force-dynamic";

export default async function SopPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ v?: string }> }) {
  const { id } = await params;
  const { v } = await searchParams;
  if (!/^[A-Za-z0-9_-]+$/.test(id)) notFound();
  const sop = await getSop(id, v ? Number(v) : undefined);
  if (!sop) notFound();
  const { t, lang } = await getT();
  const role = await getRole();
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold"><span className="swash">{lang === "hi" ? sop.name_hi : sop.name_en}</span></h1>
      <p className="text-ink-2">
        {sop.master_name} · {sop.org}
      </p>
      <p className="flex flex-wrap gap-2 items-center">
        <span className="chip">v{sop.version}</span>
        <span className={`chip ${sop.status === "approved" ? "!border-observed !border-2 font-bold" : "!bg-marker"}`}>
          {sop.status === "approved" ? `🔒 ${t("sop.locked")}` : t("sop.status.draft")}
        </span>
        {sop.approved_by && <span className="text-sm text-muted">{t("sop.approved_by")}: {sop.approved_by}</span>}
      </p>
      <SopEditor key={`${sop.id}-${sop.version}`} sop={sop} role={role} />
    </div>
  );
}
