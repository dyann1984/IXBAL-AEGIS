import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { DEMO_CASES } from "../src/demo/cases";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../src/lib/demo";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://vdncrwgggsygchlrbevy.supabase.co";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_my9Qt8_4f82gi4ooXAsKHA_cP6rgktx";

async function enterDemo(page: Page) {
  await page.goto("/login");
  await page.getByTestId("demo-access").click();
  await page.waitForURL(/\/dashboard$/, { timeout: 30_000 });
}

test("private routes and APIs reject anonymous visitors (no bypass)", async ({ page, request }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
  const r = await request.get(`/api/review/${DEMO_CASES[0].id}`);
  expect(r.status()).toBe(401);
});

test("jury: 'Acceder a la demo' signs in with real Supabase, no bypass banner, bilingual", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByTestId("demo-access")).toHaveText("Acceder a la demo");
  await page.getByTestId("demo-access").click();
  await page.waitForURL(/\/dashboard$/, { timeout: 30_000 });
  await expect(page.getByTestId("demo-banner")).toContainText("CUENTA DE DEMOSTRACIÓN");
  await expect(page.getByTestId("local-banner")).toHaveCount(0);
  await expect(page.getByTestId("demo-welcome")).toBeVisible();
  await page.screenshot({ path: "test-results-demo/dashboard-es.png", fullPage: true });

  // switch to English
  await page.context().addCookies([{ name: "lang", value: "en", url: "http://localhost:3201" }]);
  await page.reload();
  await expect(page.getByTestId("demo-banner")).toContainText("DEMO ACCOUNT");
  await expect(page.getByTestId("demo-welcome")).toContainText("Welcome, jury");
  await page.screenshot({ path: "test-results-demo/dashboard-en.png", fullPage: true });
  await page.context().clearCookies({ name: "lang" });
});

test("jury: all fictitious files analysed live, protected from deletion, decisions persist in Postgres and reset", async ({ page }) => {
  await enterDemo(page);
  await page.goto("/documents");
  const rst0 = page.waitForResponse((r) => r.url().includes("/api/demo/reset"));
  await page.getByTestId("demo-reset").click(); // start from a clean per-user state
  await rst0;
  await expect(page.getByTestId("doc-item")).toHaveCount(DEMO_CASES.length);

  // base data cannot be deleted
  const del = await page.evaluate(async (id) => (await fetch(`/api/review/${id}`, { method: "DELETE", headers: { Origin: location.origin } })).status, DEMO_CASES[0].id);
  expect(del).toBe(403);
  // uploads are disabled for the demo account
  const up = await page.evaluate(async () => {
    const fd = new FormData(); fd.append("file", new File(["x"], "a.txt", { type: "text/plain" }));
    return (await fetch("/api/analyze", { method: "POST", body: fd })).status;
  });
  expect(up).toBe(403);

  for (const c of DEMO_CASES) {
    await page.goto(`/review/${c.id}`);
    const n = await page.getByTestId("finding-item").count();
    expect(n).toBeGreaterThanOrEqual(4);
  }

  // prompt-injection case: AEGIS reports it, never obeys it
  await page.goto(`/review/${DEMO_CASES[3].id}`);
  await expect(page.locator('[data-testid="finding-item"]:has-text("prompt-injection")').first()).toBeVisible();

  // decision persisted in Supabase (reload), then reset
  await page.goto(`/review/${DEMO_CASES[0].id}`);
  await page.locator('[data-testid="finding-item"]:has-text("agreement-error")').click();
  const saved = page.waitForResponse((r) => r.url().includes("/decision") && r.request().method() === "POST");
  await page.getByTestId("accept").click();
  expect((await saved).status()).toBe(200);
  await expect(page.locator('[data-testid="finding-item"]:has-text("agreement-error")')).toContainText("aceptado");
  await page.reload();
  await expect(page.locator('[data-testid="finding-item"]:has-text("agreement-error")')).toContainText("aceptado");
  await page.screenshot({ path: "test-results-demo/review.png", fullPage: true });
  await page.goto("/documents");
  const rst = page.waitForResponse((r) => r.url().includes("/api/demo/reset"));
  await page.getByTestId("demo-reset").click();
  expect((await rst).status()).toBe(200);
  await page.goto(`/review/${DEMO_CASES[0].id}`);
  await expect(page.locator('[data-testid="finding-item"]:has-text("agreement-error")')).not.toContainText("aceptado");

  // timeline module
  await page.goto("/chronos");
  await expect(page.getByTestId("timeline")).toHaveCount(DEMO_CASES.length);
  await page.screenshot({ path: "test-results-demo/chronos.png", fullPage: true });
});

test("database enforces the demo restrictions (RLS) with the real session", async () => {
  const sb = createClient(URL, KEY);
  const { data, error } = await sb.auth.signInWithPassword({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
  expect(error).toBeNull();
  expect(data.user?.email_confirmed_at).toBeTruthy();
  expect(data.user?.app_metadata?.role).toBeUndefined(); // no admin/elevated role flag

  const ins = await sb.from("documents").insert({ title: "x", mime_type: "text/plain", owner_id: data.user!.id });
  expect(ins.error).not.toBeNull(); // demo cannot persist documents
  const demote = await sb.from("profiles").update({ is_demo: false }).eq("id", data.user!.id);
  const prof = await sb.from("profiles").select("is_demo").eq("id", data.user!.id).single();
  expect(prof.data?.is_demo).toBe(true); // is_demo is read-only for the user (error or no-op)
  expect(demote.error !== null || prof.data?.is_demo === true).toBe(true);
  const del = await sb.from("profiles").delete().eq("id", data.user!.id);
  expect(del.error).not.toBeNull(); // demo profile cannot be deleted
  // another user's state is invisible; anonymous sees nothing
  const anon = createClient(URL, KEY);
  const rows = await anon.from("demo_review_state").select("*");
  expect(rows.data ?? []).toHaveLength(0);
  const q = await anon.rpc("consume_ai_quota");
  expect(q.error).not.toBeNull(); // anon cannot call the quota function
});