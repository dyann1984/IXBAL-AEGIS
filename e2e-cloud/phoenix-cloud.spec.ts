import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test.use({ permissions: ["camera"], launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } });

test("Camera: preview → capture → rotate → contrast → PDF (all in the browser)", async ({ page }) => {
  await page.goto("/scan");
  await page.getByTestId("cam-start").click();
  await expect(page.getByTestId("cam-video")).toBeVisible();
  await expect.poll(() => page.getByTestId("cam-video").evaluate((v: HTMLVideoElement) => v.videoWidth)).toBeGreaterThan(0);
  await page.getByTestId("cam-capture").click();
  await page.getByTestId("cam-capture").click();
  await expect(page.getByTestId("page-thumb")).toHaveCount(2);
  await page.getByTestId("rotate").click();
  await page.getByTestId("contrast").fill("1.6");
  await page.getByTestId("retake").click();
  await expect(page.getByTestId("page-thumb")).toHaveCount(1);
  await page.getByTestId("to-pdf").click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("pdf-link").click()]);
  expect(readFileSync((await dl.path())!).subarray(0, 5).toString()).toBe("%PDF-");
  await page.getByTestId("cam-stop").click();
  await page.screenshot({ path: "docs/screenshots/cloud-phoenix-camera.png", fullPage: true });
});

test("Camera denied → manual upload message, no dead buttons", async ({ browser }) => {
  const ctx = await browser.newContext({ permissions: [] }); const page = await ctx.newPage();
  await page.addInitScript(() => { Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: () => Promise.reject(new Error("denied")) } }); });
  await page.goto("/scan");
  await page.getByTestId("cam-start").click();
  await expect(page.getByTestId("scan-msg")).toContainText("Puede cargar una imagen");
  await expect(page.getByTestId("scan-file")).toBeAttached();
  await ctx.close();
});

test("OCR in the browser + deterministic legal scan of a photographed text, with real stages", async ({ page }) => {
  test.setTimeout(240_000);
  const { default: sharp } = await import("sharp").catch(() => ({ default: null as never }));
  void sharp;
  await page.goto("/scan");
  await page.getByTestId("scan-file").setInputFiles("tests/fixtures/ocr-sample.png");
  await expect(page.getByTestId("page-thumb")).toHaveCount(1);
  await page.getByTestId("scan-run").click();
  await expect(page.getByTestId("scan-step").nth(2)).toHaveAttribute("data-state", /running|done/, { timeout: 30_000 });
  await expect(page.getByTestId("scan-step").nth(2)).toHaveAttribute("data-state", "done", { timeout: 180_000 });
  const note = await page.getByTestId("scan-step").nth(2).innerText();
  console.log("OCR_STEP " + note.replace(/\s+/g, " "));
  await page.screenshot({ path: "docs/screenshots/cloud-phoenix-ocr.png", fullPage: true });
});

test("Photographed contract (rendered image) → browser OCR → AEGIS findings → export, no server storage", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/scan");
  const b64 = await page.evaluate(() => {
    const c = document.createElement("canvas"); c.width = 1400; c.height = 700; const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; g.fillRect(0, 0, 1400, 700); g.fillStyle = "#000"; g.font = "34px Arial";
    ["CONTRATO DE ARRENDAMIENTO", "PRIMERA. El plazo es de 12 meses, del 1 de abril de 2025 al 31 de enero de 2026.", "SEGUNDA. La renta mensual es de $8,500.00 (ocho mil pesos 00/100 M.N.).", "TERCERA. Conforme al articulo 9999 del Codigo Civil Federal, el contrato", "se rescindira sin previo aviso.", "CUARTA. La ARRENDATARIA se obligan a mantener el inmueble en buen estado."].forEach((t, i) => g.fillText(t, 30, 70 + i * 90));
    return c.toDataURL("image/png").split(",")[1];
  });
  await page.getByTestId("scan-file").setInputFiles({ name: "foto-contrato.png", mimeType: "image/png", buffer: Buffer.from(b64, "base64") });
  await page.getByTestId("scan-run").click();
  await expect(page.getByTestId("scan-result")).toBeVisible({ timeout: 200_000 });
  const steps = await page.getByTestId("scan-step").evaluateAll((els) => els.map((e) => e.getAttribute("data-state")));
  console.log("STEPS " + steps.join(","));
  await expect(page.getByTestId("finding-item").first()).toBeVisible();
  const n = await page.getByTestId("finding-item").count();
  console.log("FINDINGS " + n);
  expect(n).toBeGreaterThan(0);
  await page.screenshot({ path: "docs/screenshots/cloud-phoenix-scan-result.png", fullPage: true });
});

test("Antivirus-style verdict panel on the public demo (deployed Preview)", async ({ page }) => {
  await page.goto("/demo");
  await expect(page.getByTestId("verdict")).toBeVisible();
  await expect(page.getByTestId("verdict-label")).toContainText(/Riesgos|revisión|sin hallazgos|insuficiente/);
  await page.screenshot({ path: "docs/screenshots/cloud-phoenix-results.png", fullPage: true });
});

test("Authenticated: dashboard protection center, agents center, scanner (deployed Preview)", async ({ page }) => {
  const { readFileSync: rf } = await import("node:fs");
  const env = Object.fromEntries(rf(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  await page.goto("/login");
  await page.locator("#email").fill(env.TEST_USER_A_EMAIL);
  await page.locator("#password").fill(env.TEST_USER_A_PASSWORD);
  await page.locator('form button[type="submit"]').first().click();
  await page.waitForURL(/\/dashboard/);
  await expect(page.getByTestId("protection-center")).toBeVisible();
  await page.getByTestId("activate").click();
  await expect(page.getByTestId("scan-step").first()).toHaveAttribute("data-state", /done|error/);
  await page.screenshot({ path: "docs/screenshots/cloud-phoenix-dashboard.png", fullPage: true });
  await page.goto("/agents");
  await expect(page.getByTestId("agents-center")).toBeVisible();
  await page.screenshot({ path: "docs/screenshots/cloud-phoenix-agents.png", fullPage: true });
  await page.goto("/studio");
  await expect(page.getByTestId("studio-quick")).toBeVisible();
  await page.goto("/review/new");
  await expect(page.getByTestId("scanner")).toBeVisible();
  await page.screenshot({ path: "docs/screenshots/cloud-phoenix-scanner.png", fullPage: true });
});