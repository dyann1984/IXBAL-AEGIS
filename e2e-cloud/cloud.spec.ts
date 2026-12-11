import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { DEMO_DOCUMENT } from "../src/lib/demo-document";

const envFile = (() => { try { return Object.fromEntries(readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })); } catch { return {} as Record<string, string>; } })();
const E = (k: string) => process.env[k] ?? envFile[k] ?? "";
const A = { email: E("TEST_USER_A_EMAIL"), password: E("TEST_USER_A_PASSWORD") };
const B = { email: E("TEST_USER_B_EMAIL"), password: E("TEST_USER_B_PASSWORD") };
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");

async function login(page: Page, u: { email: string; password: string }) {
  await page.goto("/login");
  await page.locator("#email").fill(u.email);
  await page.locator("#password").fill(u.password);
  await page.locator('form button[type="submit"]').first().click();
  await page.waitForURL(/\/dashboard/, { timeout: 30_000 });
}

test.describe.serial("cloud persistence + isolation (real Supabase)", () => {
  let id = ""; let uid = ""; let doc: Buffer; const t0 = Date.now();
  test("A: login → upload → analyze → accept → logout → login → recover → export → integrity", async ({ browser }) => {
    test.skip(!A.email, "TEST_USER_A_* not configured");
    const ctx = await browser.newContext(); const page = await ctx.newPage();
    await login(page, A);
    doc = Buffer.from(DEMO_DOCUMENT.text + `\n\n(cloud ${Date.now()})`);
    await page.goto("/review/new");
    await page.getByTestId("file-input").setInputFiles({ name: `cloud-${Date.now()}.txt`, mimeType: "text/plain", buffer: doc });
    await page.getByTestId("analyze").click();
    await page.waitForURL(/\/review\/([0-9a-f-]{36})$/, { timeout: 90_000 });
    id = /review\/([0-9a-f-]{36})/.exec(page.url())![1];
    await page.locator('[data-testid="finding-item"]:has-text("agreement-error")').click();
    await expect(page.getByTestId("finding-detail").getByText("Evidencias")).toBeVisible();
    await page.getByTestId("accept").click();
    await expect(page.locator('[data-testid="finding-item"]:has-text("agreement-error")')).toContainText("aceptado");
    await page.screenshot({ path: "docs/screenshots/cloud-01-results-persisted.png", fullPage: true });
    // logout
    await page.getByTestId("logout").click();
    await page.waitForURL(/\/login/);
    await page.goto(`/review/${id}`);
    await expect(page).toHaveURL(/\/login/); // session really ended
    // login again (fresh context = clean session)
    const ctx2 = await browser.newContext(); const p2 = await ctx2.newPage();
    await login(p2, A);
    await p2.goto("/documents");
    await expect(p2.locator(`a[href*="${id}"]`).first()).toBeVisible();
    await p2.goto(`/review/${id}`);
    await expect(p2.locator('[data-testid="finding-item"]:has-text("agreement-error")')).toContainText("aceptado"); // decision persisted
    const r = await p2.request.post(`/api/review/${id}`, { headers: { origin: new URL(p2.url()).origin } });
    expect(r.status()).toBe(200);
    const body = await r.json();
    expect(body.text).toContain("se obliga a mantener");
    expect(body.text).not.toContain("se obligan a mantener");
    expect(body.originalSha256).toBe(sha(doc));
    // original in private storage is byte-identical
    const sb = createClient(E("NEXT_PUBLIC_SUPABASE_URL"), E("NEXT_PUBLIC_SUPABASE_ANON_KEY"), { auth: { persistSession: false } });
    const s = await sb.auth.signInWithPassword(A); expect(s.error).toBeNull(); uid = s.data.user!.id;
    const dl = await sb.storage.from("documents").download(`${uid}/${id}/original.bin`);
    expect(dl.error).toBeNull();
    expect(sha(Buffer.from(await dl.data!.arrayBuffer()))).toBe(sha(doc));
    const row = await sb.from("user_analyses").select("sha256,size_bytes").eq("id", id).single();
    expect(row.data?.sha256).toBe(sha(doc));
    await p2.screenshot({ path: "docs/screenshots/cloud-02-recovered.png", fullPage: true });
    await ctx.close(); await ctx2.close();
    console.log(`cloud flow ms=${Date.now() - t0}`);
  });

  test("B cannot reach A's analysis, files or rows", async ({ browser }) => {
    test.skip(!B.email || !id, "needs B and A's id");
    const ctx = await browser.newContext(); const page = await ctx.newPage();
    await login(page, B);
    const origin = new URL(page.url()).origin;
    expect((await page.request.get(`/api/review/${id}`)).status()).toBe(404);
    expect((await page.request.post(`/api/review/${id}`, { headers: { origin } })).status()).toBe(404);
    expect((await page.request.delete(`/api/review/${id}`, { headers: { origin } })).status()).toBe(404);
    expect((await page.request.post(`/api/review/${id}/decision`, { headers: { origin }, data: { findingId: "x", approval: "accepted" } })).status()).toBe(404);
    expect((await page.request.get(`/api/chronos/ics?doc=${id}`)).status()).toBe(404);
    const r = await page.goto(`/review/${id}`); expect(r?.status()).toBe(404);
    await page.goto("/documents"); await expect(page.locator(`a[href*="${id}"]`)).toHaveCount(0);
    const sb = createClient(E("NEXT_PUBLIC_SUPABASE_URL"), E("NEXT_PUBLIC_SUPABASE_ANON_KEY"), { auth: { persistSession: false } });
    await sb.auth.signInWithPassword(B);
    expect((await sb.from("user_analyses").select("id").eq("id", id)).data).toHaveLength(0);
    expect((await sb.storage.from("documents").download(`${uid}/${id}/original.bin`)).error).not.toBeNull();
    await ctx.close();
  });

  test("A deletes the test document: row and storage object are gone", async ({ browser }) => {
    test.skip(!A.email || !id, "needs A and id");
    const ctx = await browser.newContext(); const page = await ctx.newPage();
    await login(page, A);
    const origin = new URL(page.url()).origin;
    expect((await page.request.delete(`/api/review/${id}`, { headers: { origin } })).status()).toBe(200);
    expect((await page.request.get(`/api/review/${id}`)).status()).toBe(404);
    const sb = createClient(E("NEXT_PUBLIC_SUPABASE_URL"), E("NEXT_PUBLIC_SUPABASE_ANON_KEY"), { auth: { persistSession: false } });
    await sb.auth.signInWithPassword(A);
    expect((await sb.from("user_analyses").select("id").eq("id", id)).data).toHaveLength(0);
    expect((await sb.storage.from("documents").list(`${uid}/${id}`)).data ?? []).toHaveLength(0);
    await ctx.close();
  });
});
