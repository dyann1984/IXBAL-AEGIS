import { expect, test } from "@playwright/test";
import { DEMO_DOCUMENT } from "../src/lib/demo-document";

test("E2E: upload → analyze → select finding → review correction → accept → corrected version → report", async ({ page }) => {
  await page.goto("/review/new");
  await expect(page.getByTestId("local-banner")).toBeVisible();
  await page.getByTestId("file-input").setInputFiles({ name: `contrato-${Date.now()}.txt`, mimeType: "text/plain", buffer: Buffer.from(DEMO_DOCUMENT.text + `\n\n(ref ${Date.now()})`) });
  await page.getByTestId("analyze").click();
  await page.waitForURL(/\/review\/[0-9a-f-]{36}$/, { timeout: 60_000 });

  const items = page.getByTestId("finding-item");
  await expect(items.first()).toBeVisible();
  expect(await items.count()).toBeGreaterThanOrEqual(8);
  await expect(page.getByTestId("agent-runs")).toContainText("X-RAY");

  // select a finding → detail with the original → error → evidence → correction chain
  await page.locator('[data-testid="finding-item"]:has-text("agreement-error")').click();
  const detail = page.getByTestId("finding-detail");
  await expect(detail).toContainText("se obligan");
  await expect(detail).toContainText("obliga");
  await expect(detail.getByText("Evidencias")).toBeVisible();
  await expect(page.locator("mark[data-fid]").first()).toBeVisible();

  await page.getByTestId("accept").click();
  await expect(page.locator('[data-testid="finding-item"]:has-text("agreement-error")')).toContainText("aceptado");
  await page.screenshot({ path: "test-results/e2e-review.png", fullPage: true });

  await page.getByTestId("generate").click();
  const corrected = page.getByTestId("corrected");
  await expect(corrected).toContainText("obligan");
  await expect(corrected).toContainText("obliga");
  await expect(corrected).toContainText("el documento original no se modifica");

  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("report").click()]);
  expect(dl.suggestedFilename()).toMatch(/^reporte-.*\.md$/);

  // decision persisted across reload
  await page.reload();
  await expect(page.locator('[data-testid="finding-item"]:has-text("agreement-error")')).toContainText("aceptado");
});

test("filters narrow the findings list", async ({ page }) => {
  await page.goto("/demo");
  const all = await page.getByTestId("finding-item").count();
  await page.getByRole("button", { name: "Alto", exact: true }).click();
  const high = await page.getByTestId("finding-item").count();
  expect(high).toBeGreaterThan(0);
  expect(high).toBeLessThan(all);
});

test("invalid file (executable renamed .pdf) is rejected with a clear error", async ({ page }) => {
  await page.goto("/review/new");
  await page.getByTestId("file-input").setInputFiles({ name: "malware.pdf", mimeType: "application/pdf", buffer: Buffer.concat([Buffer.from("MZ"), Buffer.alloc(200, 1)]) });
  await page.getByTestId("analyze").click();
  await expect(page.locator("p[role=alert]")).toContainText(/formato permitido/);
  await expect(page).toHaveURL(/\/review\/new$/);
});

test("oversized file is rejected client-side before upload", async ({ page }) => {
  await page.goto("/review/new");
  await page.getByTestId("file-input").setInputFiles({ name: "big.txt", mimeType: "text/plain", buffer: Buffer.alloc(2 * 1024 * 1024, 97) });
  await expect(page.locator("p[role=alert]")).toContainText(/límite/);
});

test("demo mode works without registration, runs the real pipeline, accepts a change and exports a report", async ({ page }) => {
  await page.goto("/demo");
  await expect(page.getByRole("note")).toContainText("pipeline real");
  await page.locator('[data-testid="finding-item"]:has-text("legal-citation")').click();
  await expect(page.getByTestId("finding-detail")).toContainText("9999");
  await expect(page.getByTestId("finding-detail")).toContainText("fuentes oficiales");
  await page.locator('[data-testid="finding-item"]:has-text("agreement-error")').click();
  await page.getByTestId("accept").click();
  await page.getByTestId("generate").click();
  await expect(page.getByTestId("corrected")).toContainText("obliga");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("report").click()]);
  expect(dl.suggestedFilename()).toBe("reporte-demo.md");
  await page.screenshot({ path: "test-results/e2e-demo.png", fullPage: true });
});

test("authorization & CSRF: foreign ids → 404, cross-origin writes → 403, bad ids → 404", async ({ request, baseURL }) => {
  const foreign = await request.get(`/api/review/${crypto.randomUUID()}`);
  expect(foreign.status()).toBe(404);
  expect((await request.get(`/api/review/not-a-uuid`)).status()).toBe(404);
  const csrf = await request.post("/api/analyze", { headers: { Origin: "https://evil.example" }, multipart: { file: { name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("hola") } } });
  expect(csrf.status()).toBe(403);
  const noOrigin = await request.delete(`/api/review/${crypto.randomUUID()}`);
  expect(noOrigin.status()).toBe(403);
  expect(baseURL).toContain("localhost");
});

test("security headers are present", async ({ request }) => {
  const r = await request.get("/login");
  expect(r.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(r.headers()["x-content-type-options"]).toBe("nosniff");
});
