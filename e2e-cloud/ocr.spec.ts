import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const envFile = Object.fromEntries(readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));

// Finding (MISSION 007): image OCR never completed on the Vercel runtime (170 s, no result). The API now fails fast and says so.
test("OCR on the deployed runtime: image upload fails fast with an honest message (OCR unverified in cloud)", async ({ page }) => {
  await page.goto("/login");
  await page.locator("#email").fill(envFile.TEST_USER_A_EMAIL);
  await page.locator("#password").fill(envFile.TEST_USER_A_PASSWORD);
  await page.locator('form button[type="submit"]').first().click();
  await page.waitForURL(/\/dashboard/);
  const t0 = Date.now();
  const r = await page.request.post("/api/analyze", {
    headers: { origin: new URL(page.url()).origin },
    multipart: { file: { name: "ocr-sample.png", mimeType: "image/png", buffer: readFileSync("tests/fixtures/ocr-sample.png") }, mode: "deterministic" },
  });
  console.log("OCR_RESULT status=" + r.status() + " ms=" + (Date.now() - t0));
  expect(r.status()).toBe(422);
  expect((await r.json()).code).toBe("OCR_UNAVAILABLE");
});
