// HOTFIX-VISUAL-001: capture the login screen at the required resolutions
// and report whether the whole form fits in the first screen (no desktop scroll).
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const BASE = process.env.AEGIS_SHOT_BASE || "http://localhost:3000";
const OUT = "docs/screenshots/hotfix001";
const SIZES = [
  [1920, 1080],
  [1440, 900],
  [1366, 768],
  [390, 844],
];

const browser = await chromium.launch();
await mkdir(OUT, { recursive: true });
const report = [];

for (const [w, h] of SIZES) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const info = await page.evaluate(() => {
    const form = document.querySelector("form");
    const r = form?.getBoundingClientRect();
    const logos = [...document.querySelectorAll('svg[role="img"], img[alt="IXBAL AEGIS"]')];
    const visible = logos.find((el) => el.getBoundingClientRect().width > 0) || logos[0];
    const lr = visible?.getBoundingClientRect();
    const bg = document.querySelector('img[src*="pyramid"]');
    return {
      scrollH: document.documentElement.scrollHeight,
      innerH: window.innerHeight,
      innerW: window.innerWidth,
      form: r ? { top: Math.round(r.top), bottom: Math.round(r.bottom) } : null,
      logo: lr ? { top: Math.round(lr.top), bottom: Math.round(lr.bottom), left: Math.round(lr.left) } : null,
      formVisible: !!r && r.top >= 0 && r.bottom <= window.innerHeight,
      bgPosition: bg ? getComputedStyle(bg.parentElement).position : "n/a",
      bgCover: bg ? getComputedStyle(bg).objectFit : "n/a",
    };
  });
  const file = `${OUT}/login-${w}x${h}.png`;
  await page.screenshot({ path: file });
  report.push({ size: `${w}x${h}`, file, ...info, noDesktopScroll: info.scrollH <= info.innerH });
  await page.close();
}

await browser.close();
console.log(JSON.stringify(report, null, 2));
