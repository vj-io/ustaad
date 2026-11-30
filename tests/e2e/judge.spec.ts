import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // Headless Chrome lists no voices; stub speech so the flow is deterministic.
  await page.addInitScript(() => {
    const spoken: string[] = [];
    (window as unknown as { __spoken: string[] }).__spoken = spoken;
    Object.defineProperty(window, "speechSynthesis", {
      value: { speak: (u: SpeechSynthesisUtterance) => spoken.push(u.text), cancel: () => undefined, getVoices: () => [] },
    });
  });
});

test("judge fallback -> FAIL (s2 skipped) -> retry -> PASS -> confirm -> credential -> verify Valid; tampered JWT shows Tampered", async ({ page, context }) => {
  await context.addCookies([{ name: "role", value: "trainee", url: "http://localhost:3000" }]);
  const started = Date.now();
  await page.goto("/judge");
  await page.getByTestId("fallback").click();
  await expect(page.getByTestId("result")).toHaveText(/FAIL|फ़ेल/);
  await expect(page.getByTestId("step-s2")).toHaveAttribute("data-verdict", "skipped");
  await expect(page.getByTestId("feedback")).toContainText("चरण 2 छूट गया — ज़ीरो एरर नहीं जाँचा");
  const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.join(" "));
  expect(spoken).toContain("चरण 2 छूट गया");

  await page.getByTestId("retry").click();
  await expect(page.getByTestId("result")).toHaveText(/PASS|पास/);
  await page.getByTestId("confirm").click();
  await expect(page.getByTestId("credential")).toBeVisible();
  const href = await page.getByTestId("verify-link").getAttribute("href");
  expect(href).toMatch(/^\/verify\/[a-z0-9]+\?t=ey[\w.-]+$/);
  expect(Date.now() - started).toBeLessThan(45_000);

  await page.goto(href!);
  await expect(page.getByTestId("verify-status")).toHaveAttribute("data-status", "valid");

  const json = await (await page.request.get(`${href}&format=json`)).json();
  expect(json.status).toBe("valid");
  const id = href!.split("/").pop()!.split("?")[0];
  const cred = await (await page.request.get(`/api/verify/${id}`)).json();
  expect(cred.claims.jti).toBe(id);

  // Tamper: re-sign nothing, just flip the payload score and present the forged token.
  const res = await page.request.post("/api/credentials", { data: { assessment_id: "x" } });
  expect(res.status()).toBeGreaterThanOrEqual(400);
  const jwtRes = await page.goto(`/credential/${id}`);
  expect(jwtRes?.ok()).toBe(true);
  const download = await page.locator('a[download]').getAttribute("href");
  const jwt = decodeURIComponent(download!.split(",")[1]);
  const [h, p, s] = jwt.split(".");
  const body = JSON.parse(Buffer.from(p, "base64url").toString());
  body.vc.credentialSubject.score = 0.1;
  const forged = [h, Buffer.from(JSON.stringify(body)).toString("base64url"), s].join(".");
  await page.goto(`/verify/${id}?t=${forged}`);
  await expect(page.getByTestId("verify-status")).toHaveAttribute("data-status", "tampered");
});
