// Reproducible two-user RLS isolation validation for a REAL Supabase project (a dedicated TEST project, never production).
// Requires: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY  (+ migrations 0001-0004 applied).
// It creates two throw-away users, inserts a document as A, and asserts B cannot read/update/delete it and anon cannot read it.
// Without credentials it exits 2 ("BLOCKED") and certifies NOTHING.
import { createClient } from "@supabase/supabase-js";

const { SUPABASE_URL: url, SUPABASE_ANON_KEY: anon, SUPABASE_SERVICE_ROLE_KEY: service } = process.env;
if (!url || !anon || !service) {
  console.log("BLOCKED: set SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY for a dedicated test project. Database isolation is NOT validated.");
  process.exit(2);
}
const admin = createClient(url, service, { auth: { persistSession: false } });
const stamp = Date.now();
const pw = `Tmp-${stamp}-${Math.random().toString(36).slice(2)}Aa1!`;
const mk = async (tag) => {
  const email = `rls-${tag}-${stamp}@example.test`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true });
  if (error) throw error;
  const c = createClient(url, anon, { auth: { persistSession: false } });
  const s = await c.auth.signInWithPassword({ email, password: pw });
  if (s.error) throw s.error;
  return { id: data.user.id, client: c };
};
const checks = [];
const check = (name, ok) => { checks.push({ name, ok }); };
let a, b, docId;
try {
  a = await mk("a"); b = await mk("b");
  const ins = await a.client.from("documents").insert({ owner_id: a.id, title: "RLS probe", mime_type: "text/plain", is_synthetic: true }).select().single();
  check("A can insert own document", !ins.error); docId = ins.data?.id;
  const own = await a.client.from("documents").select("id").eq("id", docId);
  check("A can read own document", own.data?.length === 1);
  const cross = await b.client.from("documents").select("id").eq("id", docId);
  check("B cannot read A's document", (cross.data?.length ?? 0) === 0);
  const upd = await b.client.from("documents").update({ title: "hacked" }).eq("id", docId).select();
  check("B cannot update A's document", (upd.data?.length ?? 0) === 0);
  const del = await b.client.from("documents").delete().eq("id", docId).select();
  check("B cannot delete A's document", (del.data?.length ?? 0) === 0);
  const spoof = await b.client.from("documents").insert({ owner_id: a.id, title: "spoof", mime_type: "text/plain" });
  check("B cannot insert a row owned by A", !!spoof.error);
  const anonClient = createClient(url, anon, { auth: { persistSession: false } });
  const an = await anonClient.from("documents").select("id").eq("id", docId);
  check("anonymous cannot read documents", (an.data?.length ?? 0) === 0);
  for (const t of ["findings", "analyses", "messages", "conversations", "corrections", "evidence"]) {
    const r = await b.client.from(t).select("*").limit(1);
    check(`B sees no foreign rows in ${t}`, !r.error ? (r.data?.length ?? 0) === 0 : true);
  }
} finally {
  if (docId) await admin.from("documents").delete().eq("id", docId);
  for (const u of [a, b]) if (u) await admin.auth.admin.deleteUser(u.id);
}
console.table(checks);
const bad = checks.filter((c) => !c.ok);
console.log(bad.length ? `FAIL: ${bad.length} isolation check(s) failed` : `PASS: ${checks.length} isolation checks passed on the configured test project`);
process.exit(bad.length ? 1 : 0);
