import { ShieldCheck } from "lucide-react";
import { getLang, requireUser, userSupabase } from "@/lib/auth";
import { getPublicConfig } from "@/lib/env";
import { localModeEnabled } from "@/store/local";
import { listAnalysesFor } from "@/store";
import { runtimeEnv } from "@/providers/manager";
import { FadeIn } from "@/components/ui/MotionPrimitives";

// AEGIS Security Center: shows ONLY facts this deployment can observe. No attack counters, no protection percentages.
export default async function Page() {
  const user = await requireUser();
  const es = (await getLang()) === "es";
  const cfg = getPublicConfig();
  const local = localModeEnabled();
  const runtime = runtimeEnv();
  const analyses = await listAnalysesFor(user);

  let quota: string = es ? "No disponible en este modo" : "Not available in this mode";
  let events: { when: string; kind: string; severity: string }[] | null = null;
  if (!user.devBypass) {
    const sb = await userSupabase();
    if (sb) {
      const day = new Date().toISOString().slice(0, 10);
      const q = await sb.from("ai_usage").select("calls").eq("day", day).maybeSingle();
      if (!q.error)
        quota = es
          ? `${q.data?.calls ?? 0} llamada(s) de IA usadas hoy (UTC); el límite lo decide la base de datos`
          : `${q.data?.calls ?? 0} AI call(s) used today (UTC); the limit is enforced by the database`;
      const ev = await sb.from("security_events").select("created_at,kind,severity").order("created_at", { ascending: false }).limit(10);
      if (!ev.error) events = (ev.data ?? []).map((r) => ({ when: r.created_at, kind: r.kind, severity: r.severity }));
    }
  }

  const row = "flex justify-between gap-4 border-b border-gold/10 py-2 text-sm";
  const L = (a: string, b: string) => (es ? a : b);

  return (
    <div className="space-y-5" data-testid="security-center">
      <FadeIn>
        <p className="text-[11px] uppercase tracking-[0.22em] text-jade">AEGIS</p>
        <h1 className="mt-1 font-display text-3xl gold-text">{L("Seguridad AEGIS", "AEGIS Security")}</h1>
        <p className="mt-2 max-w-3xl text-sm text-silver">
          {L(
            "Solo se muestran hechos observables de este despliegue. No hay contadores de ataques ni porcentajes de protección: ningún sistema es invulnerable.",
            "Only facts observable in this deployment are shown. There are no attack counters or protection percentages: no system is invulnerable.",
          )}
        </p>
      </FadeIn>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="bento-card p-5" aria-label="session">
          <h2 className="mb-3 font-display text-lg text-gold-lum">{L("Sesión", "Session")}</h2>
          <div className={row}>
            <span className="text-silver">{L("Cuenta", "Account")}</span>
            <span className="font-mono text-xs text-ivory">
              {user.devBypass ? L("Desarrollo local (sin autenticación)", "Local development (no auth)") : user.email ?? "—"}
            </span>
          </div>
          <div className={row}>
            <span className="text-silver">{L("Tipo", "Type")}</span>
            <span className="text-right text-ivory">
              {user.isDemo ? L("Demo del jurado (aislada, sin guardar documentos)", "Jury demo (isolated, no document storage)") : L("Usuario", "User")}
            </span>
          </div>
          <div className={row}>
            <span className="text-silver">{L("Autenticación configurada", "Auth configured")}</span>
            <span className="text-jade">{cfg.supabaseConfigured ? "Supabase" : L("No", "No")}</span>
          </div>
          <div className={row}>
            <span className="text-silver">{L("Cuota de IA", "AI quota")}</span>
            <span className="text-right text-xs text-ivory">{quota}</span>
          </div>
        </section>

        <section className="bento-card p-5" aria-label="storage">
          <h2 className="mb-3 font-display text-lg text-gold-lum">{L("Almacenamiento y entorno", "Storage and runtime")}</h2>
          <div className={row}>
            <span className="text-silver">{L("Entorno de ejecución", "Runtime")}</span>
            <span className="font-mono text-xs text-ivory">{runtime === "cloud" ? "cloud (Vercel)" : "local"}</span>
          </div>
          <div className={row}>
            <span className="text-silver">{L("Persistencia de documentos", "Document persistence")}</span>
            <span className="text-right text-xs text-ivory">
              {local ? L("Disco local de esta máquina (.aegis-local)", "Local disk (.aegis-local)") : L("No habilitada para usuarios normales todavía", "Not yet enabled for normal users")}
            </span>
          </div>
          <div className={row}>
            <span className="text-silver">{L("Documentos analizados", "Analysed documents")}</span>
            <span className="font-mono text-gold-lum">{analyses.length}</span>
          </div>
          <div className={row}>
            <span className="text-silver">{L("Proveedor de IA", "AI provider")}</span>
            <span className="text-right text-xs text-ivory">
              {runtime === "cloud"
                ? L("Determinista + HELIOS (IA solo con clave y consentimiento)", "Deterministic + HELIOS (AI only with key and consent)")
                : L("Determinista + HELIOS; Ollama local opcional", "Deterministic + HELIOS; optional local Ollama")}
            </span>
          </div>
        </section>
      </div>

      <section className="bento-card p-5" aria-label="integrity">
        <h2 className="mb-3 font-display text-lg text-gold-lum">
          {L("Integridad documental (SHA-256 del original)", "Document integrity (original SHA-256)")}
        </h2>
        {analyses.length === 0 ? (
          <p className="text-sm text-silver">{L("Aún no hay documentos analizados.", "No analysed documents yet.")}</p>
        ) : (
          <ul className="space-y-1.5 text-xs" data-testid="integrity-list">
            {analyses.slice(0, 15).map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-2 border-b border-gold/10 py-1.5">
                <span className="text-ivory">
                  {a.documentName} · <span className="text-muted">{a.createdAt.slice(0, 19).replace("T", " ")}</span>
                </span>
                <code className="break-all font-mono text-jade">{a.sha256}</code>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bento-card p-5" aria-label="events">
        <h2 className="mb-3 font-display text-lg text-gold-lum">{L("Registro de eventos de seguridad", "Security event log")}</h2>
        {events === null ? (
          <p className="text-sm text-silver">
            {L("Este modo no mantiene un registro persistente de eventos. No se muestra ninguna cifra.", "This mode keeps no persistent event log. No figures are shown.")}
          </p>
        ) : events.length === 0 ? (
          <p className="text-sm text-silver">{L("Sin eventos registrados para su cuenta.", "No events recorded for your account.")}</p>
        ) : (
          <ul className="text-xs">
            {events.map((e, i) => (
              <li key={i} className="border-b border-gold/10 py-1.5 text-ivory">
                {e.when} · {e.severity} · {e.kind}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bento-card p-5 text-sm text-silver" aria-label="controls">
        <h2 className="mb-3 flex items-center gap-2 font-display text-lg text-gold-lum">
          <ShieldCheck size={18} className="text-jade" aria-hidden />
          {L("Controles activos (verificables en el código y en pruebas)", "Active controls (verifiable in code and tests)")}
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed">
          <li>{L("Rutas privadas protegidas en el servidor; el bypass de desarrollo se ignora en producción (script scripts/check-prod-routes.mjs).", "Private routes protected server-side; the dev bypass is ignored in production (scripts/check-prod-routes.mjs).")}</li>
          <li>{L("CSRF por origen, límites de tasa y validación de archivos por firma binaria.", "Origin-based CSRF, rate limits and binary-signature file validation.")}</li>
          <li>{L("Salida HTTP solo por el módulo HELIOS con lista blanca y protección SSRF; sin saltar errores TLS (DOF no disponible).", "Outbound HTTP only through the HELIOS fetcher with allowlist and SSRF guards; TLS errors are never bypassed (DOF unavailable).")}</li>
          <li>{L("Los documentos son datos no confiables; la salida de IA se valida y nunca se marca VERIFIED.", "Documents are untrusted data; AI output is validated and never marked VERIFIED.")}</li>
          <li>{L("Auditoría: el estado de validación RLS se registra en docs/evidence/supabase-validation.json.", "Audit: RLS validation status is recorded in docs/evidence/supabase-validation.json.")}</li>
        </ul>
      </section>
    </div>
  );
}
