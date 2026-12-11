// Reproducible Supabase isolation validation using ONLY the publishable (anon) key and authenticated user sessions.
// No service-role key is needed or used.
//   Always runs:   anonymous + public demo account checks (demo creds are intentionally public: src/lib/demo.ts)
//   Runs if set:   TEST_USER_A_EMAIL/PASSWORD and TEST_USER_B_EMAIL/PASSWORD (two PRE-CREATED, confirmed test users)
//                  -> full two-user isolation (tables + private storage + signed URLs)
// Evidence is written to docs/evidence/supabase-validation.json (no secrets). Exit 0 = all executed checks passed;
// the report states which groups were NOT executed. Exit 2 = Supabase not configured.
import { createClient } from "@supabase/supabase-js";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";

const envFile = existsSync(".env.local") ? Object.fromEntries(readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })) : {};
const E = (k) => process.env[k] ?? envFile[k];
const url = E("NEXT_PUBLIC_SUPABASE_URL"), anon = E("NEXT_PUBLIC_SUPABASE_ANON_KEY");
if (!url || !anon) { console.log("BLOCKED: Supabase URL/publishable key not configured."); process.exit(2); }
const demoSrc = existsSync("src/lib/demo.ts") ? readFileSync("src/lib/demo.ts", "utf8") : "";
const demo = { email: /DEMO_EMAIL\s*=\s*"([^"]+)"/.exec(demoSrc)?.[1], password: /DEMO_PASSWORD\s*=\s*"([^"]+)"/.exec(demoSrc)?.[1] };

const fresh = () => createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
const checks = [];
const check = (group, name, ok, detail = "") => { checks.push({ group, name, ok: !!ok, detail }); };
const denied = (r) => !!r.error || (Array.isArray(r.data) && r.data.length === 0);
const login = async (email, password) => { const c = fresh(); const r = await c.auth.signInWithPassword({ email, password }); return r.error ? null : { client: c, id: r.data.user.id }; };
const TABLES = ["documents", "document_versions", "document_pages", "analyses", "agent_runs", "findings", "evidence", "corrections", "legal_deadlines", "conversations", "messages", "audit_events", "security_events"];
const executed = [];
const notExecuted = [];
const migrations = []; // migration presence probes (observable with a normal session only)

// ---- G1: anonymous ----
{
  const c = fresh();
  for (const t of TABLES) { const r = await c.from(t).select("*").limit(1); check("anon", `anon cannot read ${t}`, denied(r), r.error?.code ?? "empty"); }
  const w = await c.from("documents").insert({ owner_id: "00000000-0000-0000-0000-000000000000", title: "x", mime_type: "text/plain" });
  check("anon", "anon cannot insert documents", !!w.error, w.error?.code);
  const st = await c.storage.from("documents").list("", { limit: 1 });
  check("anon", "anon cannot list private bucket", !!st.error || (st.data?.length ?? 0) === 0, st.error?.message?.slice(0, 60) ?? "empty");
  const rpc = await c.rpc("consume_ai_quota");
  check("anon", "anon cannot call consume_ai_quota", !!rpc.error || rpc.data === -1, rpc.error?.code ?? String(rpc.data));
  const rpc2 = await c.rpc("handle_new_user");
  check("anon", "SECURITY DEFINER trigger function is not callable via RPC", !!rpc2.error, rpc2.error?.code);
  executed.push("anon");
}

// ---- G2: public demo account must not reach private data ----
if (demo.email && demo.password) {
  const d = await login(demo.email, demo.password);
  if (!d) notExecuted.push("demo (login failed)");
  else {
    const ins = await d.client.from("documents").insert({ owner_id: d.id, title: "demo-should-fail", mime_type: "text/plain" });
    check("demo", "demo user cannot persist documents (restrictive policy)", !!ins.error, ins.error?.code);
    const up = await d.client.storage.from("documents").upload(`${d.id}/probe.txt`, new Blob(["x"]), { contentType: "text/plain" });
    check("demo", "demo user cannot upload to storage", !!up.error, up.error?.message?.slice(0, 60));
    const prof = await d.client.from("profiles").update({ is_demo: false }).eq("id", d.id).select();
    check("demo", "demo user cannot change is_demo", !!prof.error || (prof.data?.length ?? 0) === 0, prof.error?.message?.slice(0, 60) ?? "0 rows");
    const del = await d.client.from("profiles").delete().eq("id", d.id).select();
    check("demo", "demo user cannot delete own profile", !!del.error || (del.data?.length ?? 0) === 0, del.error?.message?.slice(0, 60) ?? "0 rows");
    for (const t of ["documents", "analyses", "findings", "messages"]) { const r = await d.client.from(t).select("id").limit(5); check("demo", `demo sees no private rows in ${t}`, !r.error && (r.data?.length ?? 0) === 0, r.error?.code ?? "0 rows"); }
    const ev = await d.client.from("audit_events").insert({ action: "forged" });
    check("demo", "client cannot forge audit_events", !!ev.error, ev.error?.code);
    const se = await d.client.from("security_events").insert({ kind: "forged", severity: "info" });
    check("demo", "client cannot forge security_events", !!se.error, se.error?.code);
    const ua = await d.client.from("user_analyses").select("id").limit(1);
    const present = !ua.error || ua.error.code !== "PGRST205";
    migrations.push({ name: "0006_user_analyses (table user_analyses)", applied: present, detail: ua.error?.code ?? "queryable" });
    if (present) { const wi = await d.client.from("user_analyses").insert({ id: crypto.randomUUID(), document_name: "x", sha256: "a".repeat(64), size_bytes: 1, storage_path: `${d.id}/x`, analysis: {} }); check("demo", "demo user cannot persist user_analyses", !!wi.error, wi.error?.code); }
    executed.push("demo");
    await d.client.auth.signOut();
  }
} else notExecuted.push("demo (no credentials found in src/lib/demo.ts)");

// ---- G3: two independent authenticated users ----
const A = E("TEST_USER_A_EMAIL") && E("TEST_USER_A_PASSWORD") ? await login(E("TEST_USER_A_EMAIL"), E("TEST_USER_A_PASSWORD")) : null;
const B = E("TEST_USER_B_EMAIL") && E("TEST_USER_B_PASSWORD") ? await login(E("TEST_USER_B_EMAIL"), E("TEST_USER_B_PASSWORD")) : null;
if (!A || !B) notExecuted.push("two-user isolation (set TEST_USER_A_* and TEST_USER_B_* for two pre-created confirmed test users)");
else {
  const cleanup = [];
  try {
    const doc = await A.client.from("documents").insert({ owner_id: A.id, title: "RLS probe A", mime_type: "text/plain", is_synthetic: true }).select().single();
    check("two-user", "A can insert own document", !doc.error, doc.error?.code); const docId = doc.data?.id; cleanup.push(() => A.client.from("documents").delete().eq("id", docId));
    const ver = await A.client.from("document_versions").insert({ document_id: docId, owner_id: A.id, version: 1, kind: "original", storage_path: `${A.id}/${docId}/original.bin`, sha256: "a".repeat(64), size_bytes: 3 }).select().single();
    check("two-user", "A can insert own version", !ver.error, ver.error?.code);
    const obj = `${A.id}/${docId}/original.bin`;
    const up = await A.client.storage.from("documents").upload(obj, new Blob(["abc"], { type: "text/plain" }), { contentType: "text/plain", upsert: false });
    check("two-user", "A can upload to own private folder", !up.error, up.error?.message?.slice(0, 60)); cleanup.push(() => A.client.storage.from("documents").remove([obj]));
    check("two-user", "A can read own document", (await A.client.from("documents").select("id").eq("id", docId)).data?.length === 1);
    // B vs A
    check("two-user", "B cannot read A's document", denied(await B.client.from("documents").select("id").eq("id", docId)));
    check("two-user", "B cannot read A's versions", denied(await B.client.from("document_versions").select("id").eq("document_id", docId)));
    const upd = await B.client.from("documents").update({ title: "hacked" }).eq("id", docId).select(); check("two-user", "B cannot update A's document", denied(upd));
    const del = await B.client.from("documents").delete().eq("id", docId).select(); check("two-user", "B cannot delete A's document", denied(del));
    const spoof = await B.client.from("documents").insert({ owner_id: A.id, title: "spoof", mime_type: "text/plain" }); check("two-user", "B cannot insert a row owned by A", !!spoof.error, spoof.error?.code);
    const forge = await B.client.from("document_versions").insert({ document_id: docId, owner_id: B.id, version: 2, kind: "original", storage_path: `${B.id}/x`, sha256: "b".repeat(64), size_bytes: 1 });
    check("two-user", "B cannot attach a version to A's document (cross-owner FK; requires hardening migration)", !!forge.error, forge.error?.code ?? "ALLOWED -> apply cross-owner FK migration");
    const dl = await B.client.storage.from("documents").download(obj); check("two-user", "B cannot download A's object", !!dl.error, dl.error?.message?.slice(0, 60));
    const sg = await B.client.storage.from("documents").createSignedUrl(obj, 60); check("two-user", "B cannot sign a URL for A's object", !!sg.error || !sg.data?.signedUrl, sg.error?.message?.slice(0, 60));
    const ls = await B.client.storage.from("documents").list(A.id); check("two-user", "B cannot list A's folder", !!ls.error || (ls.data?.length ?? 0) === 0);
    const rm = await B.client.storage.from("documents").remove([obj]); check("two-user", "B cannot delete A's object", !!rm.error || (rm.data?.length ?? 0) === 0);
    const up2 = await B.client.storage.from("documents").upload(`${A.id}/${docId}/evil.bin`, new Blob(["x"])); check("two-user", "B cannot upload into A's folder", !!up2.error);
    const own = await A.client.storage.from("documents").createSignedUrl(obj, 60); check("two-user", "A can create a short-lived signed URL for own object", !own.error && !!own.data?.signedUrl);
    if (own.data?.signedUrl) { const r = await fetch(own.data.signedUrl); check("two-user", "signed URL serves the object bytes", r.ok && (await r.text()) === "abc"); }
    // conversations / messages
    const conv = await A.client.from("conversations").insert({ owner_id: A.id, document_id: docId }).select().single();
    check("two-user", "A can create a conversation", !conv.error, conv.error?.code); const cid = conv.data?.id;
    if (cid) { await A.client.from("messages").insert({ conversation_id: cid, owner_id: A.id, role: "user", content: "secreto-A" });
      check("two-user", "B cannot read A's conversation", denied(await B.client.from("conversations").select("id").eq("id", cid)));
      check("two-user", "B cannot read A's messages", denied(await B.client.from("messages").select("id").eq("conversation_id", cid)));
      const inj = await B.client.from("messages").insert({ conversation_id: cid, owner_id: B.id, role: "user", content: "inject" }); check("two-user", "B cannot inject a message into A's conversation (cross-owner FK)", !!inj.error, inj.error?.code ?? "ALLOWED -> apply cross-owner FK migration"); }
    // privilege tampering
    const priv = await B.client.from("profiles").update({ is_demo: true }).eq("id", B.id).select(); check("two-user", "user cannot set own is_demo", !!priv.error || (priv.data?.length ?? 0) === 0, priv.error?.message?.slice(0, 60));
    const fa = await B.client.from("audit_events").insert({ owner_id: B.id, action: "forged" }); check("two-user", "user cannot forge audit events", !!fa.error);
    const q = await A.client.rpc("consume_ai_quota"); check("two-user", "AI quota is decided in the database (returns remaining >= 0)", typeof q.data === "number" && q.data >= 0, String(q.data));
    executed.push("two-user");
  } finally { for (const f of cleanup.reverse()) { try { await f(); } catch { /* best effort */ } } }
}

mkdirSync("docs/evidence", { recursive: true });
const failed = checks.filter((c) => !c.ok);
const report = { at: new Date().toISOString(), project: new URL(url).host, keyKind: "publishable (no service role used)", executedGroups: executed, notExecuted, migrations, total: checks.length, failed: failed.length, checks };
writeFileSync("docs/evidence/supabase-validation.json", JSON.stringify(report, null, 2));
console.table(checks.map((c) => ({ group: c.group, check: c.name.slice(0, 80), ok: c.ok })));
console.log("migration probes:", JSON.stringify(migrations));
console.log(`executed: ${executed.join(", ") || "none"} | NOT executed: ${notExecuted.join("; ") || "none"}`);
console.log(failed.length ? `FAIL: ${failed.length} of ${checks.length} check(s) failed` : `PASS: ${checks.length} executed checks passed`);
process.exit(failed.length ? 1 : 0);
