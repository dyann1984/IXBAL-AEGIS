import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { extractDocument } from "../src/core/extract";

const SH = "docs/screenshots/cloud-jury";
const T: Record<string, number> = {};
const time = async <R,>(k: string, f: () => Promise<R>) => { const s = Date.now(); const r = await f(); T[k] = Date.now() - s; return r; };

test("JURY (clean session, deployed URL): public /demo with live analysis", async ({ page }) => {
  await time("open home", async () => { await page.goto("/"); });
  await page.screenshot({ path: `${SH}-01-home.png` });
  await time("/demo live analysis", async () => { await page.goto("/demo"); await expect(page.getByRole("note")).toContainText("pipeline real"); });
  await page.screenshot({ path: `${SH}-02-demo.png`, fullPage: true });
  await page.locator('[data-testid="finding-item"]:has-text("legal-citation")').click();
  await expect(page.getByTestId("finding-detail")).toContainText("9999");
  await expect(page.getByTestId("finding-detail")).toContainText("fuentes oficiales");
  await page.locator('[data-testid="finding-item"]:has-text("agreement-error")').click();
  await page.getByTestId("accept").click();
  await page.getByTestId("generate").click();
  await expect(page.getByTestId("corrected")).toContainText("obliga");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("report").click()]);
  expect(dl.suggestedFilename()).toBe("reporte-demo.md");
  await page.screenshot({ path: `${SH}-03-demo-corrected.png`, fullPage: true });
});

test("JURY (clean session, deployed URL): demo account full journey + isolation", async ({ page, request }) => {
  await page.goto("/login");
  await time("demo login", async () => { await page.getByTestId("demo-access").click(); await page.waitForURL(/\/dashboard/, { timeout: 30_000 }); });
  await expect(page.getByTestId("demo-banner")).toBeVisible();
  await page.screenshot({ path: `${SH}-04-dashboard.png`, fullPage: true });
  await page.goto("/review/new");
  await page.getByTestId("open-case").first().click();
  await time("case analysis page", async () => { await page.waitForURL(/\/review\//); await expect(page.getByTestId("finding-item").first()).toBeVisible({ timeout: 60_000 }); });
  const id = /review\/([^/?]+)/.exec(page.url())![1];
  await page.screenshot({ path: `${SH}-05-results.png`, fullPage: true });
  await page.goto("/agents"); await page.screenshot({ path: `${SH}-06-agents.png`, fullPage: true });
  await page.goto(`/review/${id}`);
  await page.getByTestId("finding-item").first().click();
  await expect(page.getByTestId("finding-detail")).toBeVisible();
  const accept = page.getByTestId("accept"); if (await accept.isVisible()) await accept.click();
  // Doc Studio: corrected PDF
  await page.goto(`/studio?id=${id}`);
  await page.getByTestId("tab-diff").click();
  await page.getByTestId("load-corrected").click();
  const [pdf] = await Promise.all([page.waitForEvent("download"), time("export corrected PDF", async () => { await page.getByTestId("export-pdf").click(); })]);
  const bytes = readFileSync((await pdf.path())!);
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  const doc = await extractDocument(bytes, "application/pdf", undefined, { ocr: false });
  expect(doc.pages.map((p) => p.text).join(" ").length).toBeGreaterThan(200);
  await page.screenshot({ path: `${SH}-07-studio.png`, fullPage: true });
  // CHRONOS + ICS
  await page.goto("/chronos"); await page.screenshot({ path: `${SH}-08-chronos.png`, fullPage: true });
  const ics = await page.request.get("/api/chronos/ics"); expect(ics.status()).toBe(200);
  // chatbot (deterministic, grounded)
  await page.goto(`/review/${id}`);
  await page.getByTestId("assistant-open").click();
  await page.getByLabel("Usar modelo local").uncheck().catch(() => {});
  await page.getByTestId("chat-input").fill("¿Qué dice el hallazgo sobre rescisión sin previo aviso?");
  await time("chatbot reply", async () => { await page.getByTestId("chat-send").click(); await expect(page.getByTestId("assistant-msg").last()).toContainText(/Fuentes|me abstengo|sin modelo/, { timeout: 30_000 }); });
  await page.screenshot({ path: `${SH}-09-chatbot.png` });
  await page.goto("/security"); await page.screenshot({ path: `${SH}-10-security.png`, fullPage: true });
  // isolation: demo cannot upload, cannot reach foreign ids, cannot delete
  const origin = new URL(page.url()).origin;
  expect((await page.request.post("/api/analyze", { headers: { origin }, multipart: { file: { name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("x".repeat(50)) } } })).status()).toBe(403);
  expect((await page.request.get("/api/review/11111111-1111-4111-8111-111111111111")).status()).toBe(404);
  expect((await page.request.delete(`/api/review/${id}`, { headers: { origin } })).status()).toBe(403);
  // protected routes for an anonymous client
  const anon = await request.get("/api/providers", { maxRedirects: 0 }); expect([401, 403, 307, 308]).toContain(anon.status());
  console.log("TIMINGS_MS " + JSON.stringify(T));
});
