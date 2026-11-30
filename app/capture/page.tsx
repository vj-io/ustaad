import { getT } from "@/lib/i18n";
import { SEEDED_SOPS } from "@/lib/sops";
import { ConsentGate } from "@/components/consent-gate";
import { CaptureFlow } from "@/components/capture-flow";

export default async function CapturePage() {
  const { t, lang } = await getT();
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">{t("capture.title")}</h1>
      <p className="text-xl font-bold text-ink-2">💡 {t("capture.tip")}</p>
      <ConsentGate scope="capture.master_recording">
        <CaptureFlow tasks={SEEDED_SOPS.map((s) => ({ key: s.task_key, name: lang === "hi" ? s.name_hi : s.name_en, video: s.master_video }))} />
      </ConsentGate>
    </div>
  );
}
