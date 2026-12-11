import { expect, test } from "@playwright/test";

test("Security Center shows only real facts (no fake counters)", async ({ page }) => {
  await page.goto("/security");
  const c = page.getByTestId("security-center");
  await expect(c).toBeVisible();
  const t = await c.innerText();
  expect(t).not.toMatch(/\d+\s*%|ataques bloqueados|attacks blocked|100% seguro/i);
  await expect(c).toContainText("SHA-256");
  await page.screenshot({ path: "docs/screenshots/10-security-center.png", fullPage: true });
});

test("Editor neutralises XSS from a poisoned draft (stored in localStorage)", async ({ page }) => {
  await page.goto("/studio");
  await page.evaluate(() => {
    (window as unknown as { __x: number }).__x = 0;
    const k = "ixbal-studio-new";
    localStorage.setItem(k, '<img src=x onerror="window.__x=1"><p onclick="window.__x=1">hola</p><script>window.__x=1</script>');
  });
  const keys = await page.evaluate(() => Object.keys(localStorage));
  void keys;
  await page.reload();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { __x: number }).__x ?? 0)).toBe(0);
  expect(await page.getByTestId("editor").evaluate((e) => e.querySelectorAll("img,script,[onclick]").length)).toBe(0);
});

test("Responsive: Studio and Security usable at mobile width without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const p of ["/studio", "/security", "/chronos"]) {
    await page.goto(p);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(over, p).toBeLessThanOrEqual(2);
  }
});
