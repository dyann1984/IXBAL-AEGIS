import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

const SHOTS = "docs/screenshots";
mkdirSync(SHOTS, { recursive: true });

const ROUTES = [
  { path: "/", name: "landing" },
  { path: "/login", name: "login" },
  { path: "/dashboard", name: "dashboard" },
  { path: "/agents", name: "agents" },
  { path: "/documents", name: "documents" },
  { path: "/studio", name: "studio" },
  { path: "/chronos", name: "chronos" },
  { path: "/security", name: "security" },
  { path: "/demo", name: "demo" },
];

test("Obsidian Premium visual & responsive audit (desktop + mobile)", async ({ page }) => {
  // Desktop 1440x900
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const r of ROUTES) {
    await page.goto(r.path, { waitUntil: "networkidle" });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow, `Desktop horizontal overflow on ${r.path}`).toBe(false);
    await page.screenshot({ path: `${SHOTS}/ui-001-desktop-${r.name}.png`, fullPage: true });
  }

  // Tablet 768x1024
  await page.setViewportSize({ width: 768, height: 1024 });
  for (const r of ["/login", "/dashboard", "/agents"]) {
    await page.goto(r, { waitUntil: "networkidle" });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow, `Tablet horizontal overflow on ${r}`).toBe(false);
  }

  // Mobile 390x844
  await page.setViewportSize({ width: 390, height: 844 });
  for (const r of ["/login", "/dashboard", "/agents", "/demo"]) {
    await page.goto(r, { waitUntil: "networkidle" });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow, `Mobile horizontal overflow on ${r}`).toBe(false);
    await page.screenshot({
      path: `${SHOTS}/ui-001-mobile-${r.replace("/", "") || "home"}.png`,
      fullPage: true,
    });
  }
});
