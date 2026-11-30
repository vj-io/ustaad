import { expect, test } from "@playwright/test";
import sops from "../../seed/sops.json";

const quotes = sops.tasks[0].steps.map((s) => s.quote);

test("live webcam path: stubbed hi-IN SpeechRecognition segments are graded (all 8 steps -> PASS)", async ({ page }) => {
  await page.addInitScript((lines: string[]) => {
    Object.defineProperty(window, "speechSynthesis", { value: { speak: () => undefined, cancel: () => undefined, getVoices: () => [] } });
    class FakeRecognition {
      lang = "";
      continuous = false;
      interimResults = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: (() => void) | null = null;
      start() {
        const results: { isFinal: boolean; 0: { transcript: string } }[] = [];
        lines.forEach((text, i) =>
          setTimeout(() => {
            results.push({ isFinal: true, 0: { transcript: text } });
            this.onresult?.({ resultIndex: i, results: [...results] });
          }, 150 * (i + 1)),
        );
      }
      stop() {}
    }
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = FakeRecognition;
  }, quotes);
  await page.goto("/judge");
  await page.getByText(/Or record live|लाइव रिकॉर्ड/).click();
  await page.getByRole("button", { name: /I agree|मैं सहमत हूँ/ }).click();
  await page.getByTestId("record").click();
  await expect(page.getByTestId("live-recorder").locator("li")).toHaveCount(8, { timeout: 10_000 });
  await page.getByTestId("stop").click();
  await expect(page.getByTestId("result")).toHaveText(/PASS|पास/, { timeout: 15_000 });
  await expect(page.getByTestId("step-s2")).toHaveAttribute("data-verdict", "observed");
});
