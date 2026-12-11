import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { DEMO_DOCUMENT } from "../src/lib/demo-document";

const SHOTS = "docs/screenshots";
mkdirSync(SHOTS, { recursive: true });

test("Royal Edition: capture all 10 required screens + responsive overflow check", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  // 01. Login
  await page.goto("/login", { waitUntil: "networkidle" });
  await expect(page.locator("img[src='/images/pyramid-royal.jpg']")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/royal-01-login.png`, fullPage: true });

  // 02. Dashboard
  await page.goto("/dashboard", { waitUntil: "networkidle" });
  await page.screenshot({ path: `${SHOTS}/royal-02-dashboard.png`, fullPage: true });

  // 03. Carga documental
  await page.goto("/review/new", { waitUntil: "networkidle" });
  await page.screenshot({ path: `${SHOTS}/royal-03-upload.png`, fullPage: true });

  // Analyze a synthetic document to populate 04, 05, 06, 07, 08, 09 with real data
  await page.getByTestId("file-input").setInputFiles({
    name: `royal-${Date.now()}.txt`,
    mimeType: "text/plain",
    buffer: Buffer.from(DEMO_DOCUMENT.text + `\n\n(royal ${Date.now()})`),
  });
  await page.getByTestId("analyze").click();
  await page.waitForURL(/\/review\/([0-9a-f-]{36})$/, { timeout: 60_000 });
  const id = /review\/([0-9a-f-]{36})/.exec(page.url())![1];

  // 04. Resultados
  await page.getByTestId("finding-item").first().click();
  await page.screenshot({ path: `${SHOTS}/royal-04-results.png`, fullPage: true });

  // 09. Chatbot (open on the review page, grounded)
  await page.getByTestId("assistant-open").click();
  await expect(page.getByTestId("assistant")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/royal-09-chatbot.png`, fullPage: false });

  // 05. Agentes
  await page.goto("/agents", { waitUntil: "networkidle" });
  await page.screenshot({ path: `${SHOTS}/royal-05-agents.png`, fullPage: true });

  // 06. Document Studio
  await page.goto(`/studio?id=${id}`, { waitUntil: "networkidle" });
  await page.screenshot({ path: `${SHOTS}/royal-06-studio.png`, fullPage: true });

  // 07. CHRONOS
  await page.goto(`/chronos?doc=${id}`, { waitUntil: "networkidle" });
  await page.screenshot({ path: `${SHOTS}/royal-07-chronos.png`, fullPage: true });

  // 08. Seguridad
  await page.goto("/security", { waitUntil: "networkidle" });
  await page.screenshot({ path: `${SHOTS}/royal-08-security.png`, fullPage: true });

  // 10. Versión móvil (390x844)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard", { waitUntil: "networkidle" });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(overflow, "Mobile horizontal overflow on /dashboard").toBe(false);
  await page.screenshot({ path: `${SHOTS}/royal-10-mobile.png`, fullPage: true });
});
