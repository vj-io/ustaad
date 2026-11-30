import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // Headless Chrome lists no voices and must not play media: stub speech and video playback.
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", { value: { speak: () => undefined, cancel: () => undefined, getVoices: () => [] } });
    HTMLMediaElement.prototype.play = function () {
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = () => undefined;
  });
});

test("judge mode: Next through all 6 chapters -> FAIL -> PASS -> credential QR -> VALID -> TAMPERED", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/demo");
  const chapter = page.getByTestId("chapter");
  const next = page.getByTestId("next");
  await expect(chapter).toHaveAttribute("data-chapter", "1");
  await expect(page.getByTestId("card-s8")).toBeVisible();

  await next.click();
  await expect(chapter).toHaveAttribute("data-chapter", "2");
  await expect(page.getByTestId("approved-stamp")).toContainText("स्वीकृत v1 · लॉक");

  await next.click();
  await expect(chapter).toHaveAttribute("data-chapter", "3");
  await expect(page.getByTestId("tutor-answer")).toBeVisible();
  await expect(page.locator("[data-cited]")).toContainText("ज़ीरो एरर");

  await next.click();
  await expect(chapter).toHaveAttribute("data-chapter", "4");
  await expect(page.getByTestId("fail-stamp")).toBeVisible();
  await expect(page.getByTestId("missed-stamp")).toContainText("छूटा!");
  await expect(page.getByTestId("feedback")).toContainText("चरण 2 छूट गया");

  await next.click();
  await expect(chapter).toHaveAttribute("data-chapter", "5");
  await expect(page.getByTestId("pass-stamp")).toBeVisible();
  await page.getByTestId("confirm").click();
  await expect(page.getByTestId("qr").locator("svg")).toBeVisible();

  await next.click();
  await expect(chapter).toHaveAttribute("data-chapter", "6");
  await expect(page.getByTestId("valid-stamp")).toBeVisible();
  await page.getByTestId("tamper").click();
  await expect(page.getByTestId("tampered-stamp")).toBeVisible();
  await expect(page.getByTestId("close-card")).toContainText("Record once. Teach forever. Certify everyone.");

  const href = await page.getByTestId("verify-link").getAttribute("href");
  const json = await (await page.request.get(`${href}&format=json`)).json();
  expect(json.status).toBe("valid");
  expect(errors).toEqual([]);
});
