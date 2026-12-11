import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { extractDocument } from "../src/core/extract";
import { DEMO_DOCUMENT } from "../src/lib/demo-document";

test("E2E 004: upload → analyze → select error → open evidence → accept → Doc Studio → export corrected PDF with the correction inside", async ({ page }) => {
  await page.goto("/review/new");
  await page.getByTestId("file-input").setInputFiles({ name: `m4-${Date.now()}.txt`, mimeType: "text/plain", buffer: Buffer.from(DEMO_DOCUMENT.text + `\n\n(m4 ${Date.now()})`) });
  await page.getByTestId("analyze").click();
  await page.waitForURL(/\/review\/([0-9a-f-]{36})$/, { timeout: 60_000 });
  const id = /review\/([0-9a-f-]{36})/.exec(page.url())![1];

  await page.locator('[data-testid="finding-item"]:has-text("agreement-error")').click();
  const detail = page.getByTestId("finding-detail");
  await expect(detail.getByText("Evidencias")).toBeVisible();   // evidence opened
  await page.getByTestId("accept").click();
  await expect(page.locator('[data-testid="finding-item"]:has-text("agreement-error")')).toContainText("aceptado");

  await page.goto(`/studio?id=${id}`);
  await expect(page.getByTestId("studio")).toBeVisible();
  await page.getByTestId("tab-diff").click();
  await expect(page.getByTestId("legal-diff").locator('[data-testid="diff-item"]').first()).toBeVisible();
  await page.getByTestId("load-corrected").click();
  await expect(page.getByTestId("editor")).toContainText("se obliga a mantener");
  await expect(page.getByTestId("editor")).not.toContainText("se obligan a mantener");

  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-pdf").click()]);
  const path = await dl.path();
  const bytes = readFileSync(path!);
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  const doc = await extractDocument(bytes, "application/pdf", undefined, { ocr: false });
  const text = doc.pages.map((p) => p.text).join("\n");
  expect(text).toContain("se obliga a mantener");
  expect(text).not.toContain("se obligan a mantener");
  expect(dl.suggestedFilename()).toMatch(/corregido\.pdf$/);

  const [dx] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-docx").click()]);
  expect(readFileSync((await dx.path())!).subarray(0, 2).toString()).toBe("PK");
  await page.screenshot({ path: "docs/screenshots/08-doc-studio.png", fullPage: true });

  // original untouched: the review page still shows the original wording
  await page.goto(`/review/${id}`);
  await expect(page.getByText("se obligan a mantener").first()).toBeVisible();

  // CHRONOS calendar + ICS
  await page.goto(`/chronos?doc=${id}`);
  await expect(page.getByTestId("calendar")).toBeVisible();
  await page.screenshot({ path: "docs/screenshots/09-chronos.png", fullPage: true });
  const ics = await page.request.get(`/api/chronos/ics?doc=${id}`);
  expect(ics.status()).toBe(200);
  expect(await ics.text()).toContain("BEGIN:VEVENT");

  // report PDF
  await page.goto(`/studio?id=${id}`);
  await page.getByTestId("tab-report").click();
  const [rp] = await Promise.all([page.waitForEvent("download"), page.getByTestId("report-pdf").click()]);
  const rdoc = await extractDocument(readFileSync((await rp.path())!), "application/pdf", undefined, { ocr: false });
  expect(rdoc.pages.map((p) => p.text).join(" ")).toContain("Reporte jurídico de revisión preventiva");
});

test("Studio PDF tools in the browser: open, merge, rotate, download", async ({ page }) => {
  await page.goto("/studio");
  await page.getByTestId("tab-pdf").click();
  const mk = async (label: string) => {
    const { PDFDocument } = await import("pdf-lib");
    const d = await PDFDocument.create(); d.addPage().drawText(label); d.addPage().drawText(label + "2");
    return Buffer.from(await d.save());
  };
  await page.getByTestId("pdf-open").setInputFiles({ name: "a.pdf", mimeType: "application/pdf", buffer: await mk("A") });
  await expect(page.getByTestId("pdf-frame")).toBeVisible();
  await page.getByTestId("pdf-merge").setInputFiles({ name: "b.pdf", mimeType: "application/pdf", buffer: await mk("B") });
  await expect(page.getByText("Página 1/4")).toBeVisible();
  await page.getByTitle("Rotar 90°").click();
  await expect(page.getByTestId("studio-status")).toContainText("rotada");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("pdf-download").click()]);
  const { PDFDocument } = await import("pdf-lib");
  const out = await PDFDocument.load(readFileSync((await dl.path())!));
  expect(out.getPageCount()).toBe(4);
  expect(out.getPage(0).getRotation().angle).toBe(90);
});
