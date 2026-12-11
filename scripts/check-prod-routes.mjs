// Production-build check: with AEGIS_DEV_BYPASS_AUTH=true set, NO private route may be reachable without a session.
// Usage: npm run build; node scripts/check-prod-routes.mjs   (starts `next start` on :3301, tests, stops only that process)
import { spawn } from "node:child_process";

const PORT = 3301;
const base = `http://127.0.0.1:${PORT}`;
const ID = "00000000-0000-4000-8000-000000000000";
const pages = ["/dashboard", "/documents", "/agents", "/chronos", "/studio", "/security", "/settings", "/review/new", `/review/${ID}`, `/studio?id=${ID}`];
const apis = [
  ["POST", "/api/analyze"], ["POST", "/api/chat"], ["POST", "/api/studio/import"], ["POST", "/api/studio/improve"], ["GET", "/api/chronos/ics"], ["GET", "/api/providers"], ["GET", `/api/review/${ID}`],
  ["POST", `/api/review/${ID}/decision`], ["POST", "/api/demo/reset"],
];

const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
  env: { ...process.env, NODE_ENV: "production", AEGIS_DEV_BYPASS_AUTH: "true" }, stdio: "ignore",
});
const results = [];
try {
  for (let i = 0; i < 60; i++) {
    try { await fetch(base + "/login"); break; } catch { await new Promise((r) => setTimeout(r, 500)); }
  }
  for (const p of pages) {
    const r = await fetch(base + p, { redirect: "manual" });
    const loc = r.headers.get("location") ?? "";
    results.push({ route: p, status: r.status, location: loc, ok: r.status >= 300 && r.status < 400 && /login/.test(loc) });
  }
  for (const [m, p] of apis) {
    const r = await fetch(base + p, { method: m, redirect: "manual", headers: m === "POST" ? { "content-type": "application/json", origin: base } : {}, body: m === "POST" ? "{}" : undefined });
    results.push({ route: `${m} ${p}`, status: r.status, ok: r.status === 401 || r.status === 403 || (r.status >= 300 && r.status < 400) });
  }
} finally {
  child.kill();
}
console.table(results);
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `FAIL: ${bad.length} private route(s) reachable without a session` : `PASS: ${results.length} private routes all blocked with the dev bypass env set`);
process.exit(bad.length ? 1 : 0);
