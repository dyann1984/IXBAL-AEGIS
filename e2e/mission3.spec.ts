import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { DEMO_DOCUMENT } from "../src/lib/demo-document";

const SHOTS = "docs/screenshots";
mkdirSync(SHOTS, { recursive: true });

test("modes are shown, deterministic is default, hybrid disabled without external keys", async ({ page }) => {
  await page.goto("/review/new");
  await expect(page.getByTestId("mode-deterministic")).toBeChecked();
  await expect(page.getByTestId("mode-hybrid")).toBeDisabled();
  await expect(page.getByText("Modo de análisis")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/03-upload-modes.png`, fullPage: true });
});

test("deterministic analysis reports its active mode honestly; chatbot answers grounded in the analysis", async ({ page }) => {
  await page.goto("/review/new");
  await page.getByTestId("file-input").setInputFiles({ name: `m3-${Date.now()}.txt`, mimeType: "text/plain", buffer: Buffer.from(DEMO_DOCUMENT.text + `\n\n(m3 ${Date.now()})`) });
  await page.getByTestId("analyze").click();
  await page.waitForURL(/\/review\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  await expect(page.getByTestId("mode-badge")).toContainText("DETERMINISTA");
  await page.getByTestId("finding-item").first().click();
  await expect(page.getByTestId("category").first()).toBeVisible();

  // floating assistant (not in the sidebar), minimizable, grounded
  await page.getByTestId("assistant-open").click();
  const box = page.getByTestId("assistant");
  await expect(box).toContainText("IXBAL");
  await expect(box).toContainText("no es abogada");
  await box.getByLabel("Usar modelo local").uncheck();
  await page.getByTestId("chat-input").fill("¿Qué dice el hallazgo sobre rescisión sin previo aviso?");
  await page.getByTestId("chat-send").click();
  const msg = page.getByTestId("assistant-msg").last();
  await expect(msg).toContainText("sin modelo", { timeout: 20_000 });
  await expect(msg).toContainText("Fuentes");
  await page.getByTestId("chat-input").fill("zzzqqq xylophone");
  await page.getByTestId("chat-send").click();
  await expect(page.getByTestId("assistant-msg").last()).toContainText("me abstengo", { timeout: 20_000 });
  await page.screenshot({ path: `${SHOTS}/05-results-assistant.png`, fullPage: false });
  await box.getByLabel("Minimizar").click();
  await expect(page.getByTestId("assistant-open")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/04-results.png`, fullPage: true });
});

test("screenshots: login, dashboard, agents center", async ({ page }) => {
  await page.goto("/login"); await page.screenshot({ path: `${SHOTS}/01-login.png`, fullPage: true });
  await page.goto("/dashboard"); await page.screenshot({ path: `${SHOTS}/02-dashboard.png`, fullPage: true });
  await page.goto("/agents"); await page.screenshot({ path: `${SHOTS}/06-agents.png`, fullPage: true });
});

// Opt-in real-model run: AEGIS_E2E_OLLAMA=1 (slow: local 4B model on a 4 GB GPU).
test("LIVE local-private: real Ollama + real official sources", async ({ page }) => {
  test.skip(process.env.AEGIS_E2E_OLLAMA !== "1", "set AEGIS_E2E_OLLAMA=1");
  test.setTimeout(1_000_000);
  const text = `CONTRATO DE ARRENDAMIENTO\n\nPRIMERA. El arrendador podrá rescindir sin previo aviso, conforme al artículo 9999 del Código Civil Federal.\n\nSEGUNDA. Las partes se sujetan al artículo 2398 del Código Civil Federal.\n\nTERCERA. La renta mensual será de $10,000.00 (cinco mil pesos 00/100 M.N.). (live ${Date.now()})`;
  await page.goto("/review/new");
  await page.getByTestId("file-input").setInputFiles({ name: `live-${Date.now()}.txt`, mimeType: "text/plain", buffer: Buffer.from(text) });
  await page.getByTestId("mode-local-private").check();
  await page.getByTestId("analyze").click();
  await page.waitForURL(/\/review\/[0-9a-f-]{36}$/, { timeout: 980_000 });
  await expect(page.getByTestId("mode-badge")).toContainText("LOCAL PRIVADO");
  await expect(page.getByTestId("references")).toContainText("Inexistente confirmada");
  await page.screenshot({ path: `${SHOTS}/07-live-local-private.png`, fullPage: true });
});
