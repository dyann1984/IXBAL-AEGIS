# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: flow.spec.ts >> authorization & CSRF: foreign ids → 404, cross-origin writes → 403, bad ids → 404
- Location: e2e\flow.spec.ts:80:1

# Error details

```
Error: expect(received).toContain(expected) // indexOf

Expected substring: "3200"
Received string:    "http://localhost:3299"
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | import { DEMO_DOCUMENT } from "../src/lib/demo-document";
  3  | 
  4  | test("E2E: upload → analyze → select finding → review correction → accept → corrected version → report", async ({ page }) => {
  5  |   await page.goto("/review/new");
  6  |   await expect(page.getByTestId("local-banner")).toBeVisible();
  7  |   await page.getByTestId("file-input").setInputFiles({ name: `contrato-${Date.now()}.txt`, mimeType: "text/plain", buffer: Buffer.from(DEMO_DOCUMENT.text + `\n\n(ref ${Date.now()})`) });
  8  |   await page.getByTestId("analyze").click();
  9  |   await page.waitForURL(/\/review\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  10 | 
  11 |   const items = page.getByTestId("finding-item");
  12 |   await expect(items.first()).toBeVisible();
  13 |   expect(await items.count()).toBeGreaterThanOrEqual(8);
  14 |   await expect(page.getByTestId("agent-runs")).toContainText("X-RAY");
  15 | 
  16 |   // select a finding → detail with the original → error → evidence → correction chain
  17 |   await page.locator('[data-testid="finding-item"]:has-text("agreement-error")').click();
  18 |   const detail = page.getByTestId("finding-detail");
  19 |   await expect(detail).toContainText("se obligan");
  20 |   await expect(detail).toContainText("obliga");
  21 |   await expect(detail.getByText("Evidencias")).toBeVisible();
  22 |   await expect(page.locator("mark[data-fid]").first()).toBeVisible();
  23 | 
  24 |   await page.getByTestId("accept").click();
  25 |   await expect(page.locator('[data-testid="finding-item"]:has-text("agreement-error")')).toContainText("aceptado");
  26 |   await page.screenshot({ path: "test-results/e2e-review.png", fullPage: true });
  27 | 
  28 |   await page.getByTestId("generate").click();
  29 |   const corrected = page.getByTestId("corrected");
  30 |   await expect(corrected).toContainText("obligan");
  31 |   await expect(corrected).toContainText("obliga");
  32 |   await expect(corrected).toContainText("el documento original no se modifica");
  33 | 
  34 |   const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("report").click()]);
  35 |   expect(dl.suggestedFilename()).toMatch(/^reporte-.*\.md$/);
  36 | 
  37 |   // decision persisted across reload
  38 |   await page.reload();
  39 |   await expect(page.locator('[data-testid="finding-item"]:has-text("agreement-error")')).toContainText("aceptado");
  40 | });
  41 | 
  42 | test("filters narrow the findings list", async ({ page }) => {
  43 |   await page.goto("/demo");
  44 |   const all = await page.getByTestId("finding-item").count();
  45 |   await page.getByRole("button", { name: "Alto", exact: true }).click();
  46 |   const high = await page.getByTestId("finding-item").count();
  47 |   expect(high).toBeGreaterThan(0);
  48 |   expect(high).toBeLessThan(all);
  49 | });
  50 | 
  51 | test("invalid file (executable renamed .pdf) is rejected with a clear error", async ({ page }) => {
  52 |   await page.goto("/review/new");
  53 |   await page.getByTestId("file-input").setInputFiles({ name: "malware.pdf", mimeType: "application/pdf", buffer: Buffer.concat([Buffer.from("MZ"), Buffer.alloc(200, 1)]) });
  54 |   await page.getByTestId("analyze").click();
  55 |   await expect(page.locator("p[role=alert]")).toContainText(/formato permitido/);
  56 |   await expect(page).toHaveURL(/\/review\/new$/);
  57 | });
  58 | 
  59 | test("oversized file is rejected client-side before upload", async ({ page }) => {
  60 |   await page.goto("/review/new");
  61 |   await page.getByTestId("file-input").setInputFiles({ name: "big.txt", mimeType: "text/plain", buffer: Buffer.alloc(2 * 1024 * 1024, 97) });
  62 |   await expect(page.locator("p[role=alert]")).toContainText(/límite/);
  63 | });
  64 | 
  65 | test("demo mode works without registration, runs the real pipeline, accepts a change and exports a report", async ({ page }) => {
  66 |   await page.goto("/demo");
  67 |   await expect(page.getByRole("note")).toContainText("pipeline real");
  68 |   await page.locator('[data-testid="finding-item"]:has-text("legal-citation")').click();
  69 |   await expect(page.getByTestId("finding-detail")).toContainText("9999");
  70 |   await expect(page.getByTestId("finding-detail")).toContainText("fuentes oficiales");
  71 |   await page.locator('[data-testid="finding-item"]:has-text("agreement-error")').click();
  72 |   await page.getByTestId("accept").click();
  73 |   await page.getByTestId("generate").click();
  74 |   await expect(page.getByTestId("corrected")).toContainText("obliga");
  75 |   const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("report").click()]);
  76 |   expect(dl.suggestedFilename()).toBe("reporte-demo.md");
  77 |   await page.screenshot({ path: "test-results/e2e-demo.png", fullPage: true });
  78 | });
  79 | 
  80 | test("authorization & CSRF: foreign ids → 404, cross-origin writes → 403, bad ids → 404", async ({ request, baseURL }) => {
  81 |   const foreign = await request.get(`/api/review/${crypto.randomUUID()}`);
  82 |   expect(foreign.status()).toBe(404);
  83 |   expect((await request.get(`/api/review/not-a-uuid`)).status()).toBe(404);
  84 |   const csrf = await request.post("/api/analyze", { headers: { Origin: "https://evil.example" }, multipart: { file: { name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("hola") } } });
  85 |   expect(csrf.status()).toBe(403);
  86 |   const noOrigin = await request.delete(`/api/review/${crypto.randomUUID()}`);
  87 |   expect(noOrigin.status()).toBe(403);
> 88 |   expect(baseURL).toContain("3200");
     |                   ^ Error: expect(received).toContain(expected) // indexOf
  89 | });
  90 | 
  91 | test("security headers are present", async ({ request }) => {
  92 |   const r = await request.get("/login");
  93 |   expect(r.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  94 |   expect(r.headers()["x-content-type-options"]).toBe("nosniff");
  95 | });
  96 | 
```