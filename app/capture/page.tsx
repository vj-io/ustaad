import { getT } from "@/lib/i18n";
import { SEEDED_SOPS } from "@/lib/sops";
import { ConsentGate } from "@/components/consent-gate";
import { CaptureFlow } from "@/components/capture-flow";
import { NarrationCapture } from "@/components/narration-capture";

export default async function CapturePage() {
  const { t, lang } = await getT();
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold"><span className="swash">{t("capture.title")}</span></h1>
      <p className="text-xl font-bold text-ink-2">💡 {t("capture.tip")}</p>
      <ConsentGate scope="capture.master_recording">
        <div className="flex flex-col gap-6">
          <CaptureFlow tasks={SEEDED_SOPS.map((s) => ({ key: s.task_key, name: lang === "hi" ? s.name_hi : s.name_en, video: s.master_video }))} />
          <NarrationCapture />
        </div>
      </ConsentGate>
    </div>
  );
}
