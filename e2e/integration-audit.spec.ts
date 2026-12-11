import { expect, test } from "@playwright/test";
import { DEMO_DOCUMENT } from "../src/lib/demo-document";

const ALL_AGENTS = [
  "ixbal-core",
  "xray",
  "kin",
  "balam",
  "chronos",
  "ahtzib",
  "helios",
  "redteam",
  "aegis",
];

test("Integration audit: ES/EN switch, all nav links, and 9 agents reflect real runs", async ({ page }) => {
  // 1. Bilingual ES/EN on /login
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  await page.getByRole("button", { name: "en", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.getByRole("button", { name: "es", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();

  // 2. Analyze a real document so all 9 agents have real runs
  await page.goto("/review/new");
  await page.getByTestId("file-input").setInputFiles({
    name: `audit-${Date.now()}.txt`,
    mimeType: "text/plain",
    buffer: Buffer.from(DEMO_DOCUMENT.text + `\n\n(audit ${Date.now()})`),
  });
  await page.getByTestId("analyze").click();
  await page.waitForURL(/\/review\/[0-9a-f-]{36}$/, { timeout: 60_000 });

  // 3. Verify all 9 agents reflect real recorded runs on /agents
  await page.goto("/agents");
  for (const id of ALL_AGENTS) {
    const card = page.getByTestId(`agent-${id}`);
    await expect(card).toBeVisible();
    await expect(card).toContainText("Activo en ejecuciones previas");
  }

  // 4. Verify all sidebar navigation links resolve cleanly
  await page.goto("/dashboard");
  const nav = page.getByRole("navigation", { name: "Principal" });
  const hrefs = [
    "/dashboard",
    "/review/new",
    "/documents",
    "/agents",
    "/studio",
    "/chronos",
    "/security",
    "/settings",
  ];
  for (const href of hrefs) {
    await nav.locator(`a[href="${href}"]`).click();
    await page.waitForURL(new RegExp(`${href.replace("/", "\\/")}$`));
    await expect(page.locator("h1").first()).toBeVisible();
  }

  // 5. Verify Logout button is present and redirects to /login
  await page.getByTestId("logout").click();
  await page.waitForURL(/\/login$/);
});
