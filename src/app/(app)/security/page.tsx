import { CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { getLang } from "@/lib/auth";
import { devBypassAuth, getPublicConfig } from "@/lib/env";
import { FadeIn } from "@/components/ui/MotionPrimitives";

export default async function SecurityPage() {
  const lang = await getLang();
  const es = lang === "es";
  const cfg = getPublicConfig();

  const controls = [
    {
      active: cfg.supabaseConfigured,
      title: es ? "Autenticación Supabase" : "Supabase Authentication",
      desc: es
        ? "Sesiones verificadas en servidor y rutas privadas protegidas."
        : "Server-verified sessions and protected private routes.",
    },
    {
      active: !devBypassAuth(),
      title: es ? "Sin bypass de desarrollo" : "No development bypass",
      desc: es
        ? "AEGIS_DEV_BYPASS_AUTH desactivado; acceso exige sesión válida."
        : "AEGIS_DEV_BYPASS_AUTH disabled; access requires a valid session.",
    },
    {
      active: true,
      title: es ? "Integridad SHA-256 y original inmutable" : "SHA-256 integrity & immutable original",
      desc: es
        ? "Validación de magic bytes, MIME y conservación sin cambios del archivo original."
        : "Magic-byte/MIME validation and write-once preservation of the original file.",
    },
    {
      active: true,
      title: es ? "Guardia SSRF y aislamiento de prompts" : "SSRF allowlist & prompt-injection guard",
      desc: es
        ? "Salidas HTTP restringidas a fuentes oficiales y documentos tratados como datos no confiables."
        : "Outbound HTTP restricted to official allowlisted hosts; documents wrapped as untrusted data.",
    },
    {
      active: true,
      title: es ? "Asistente IXBAL solo local" : "Local-only IXBAL assistant",
      desc: es
        ? "El chat nunca envía el texto del documento a proveedores externos."
        : "Chat never sends document text to external AI providers.",
    },
    {
      active: false,
      title: es ? "Pruebas RLS en vivo y CSP con nonce" : "Live RLS validation & nonce CSP",
      desc: es
        ? "Pendiente de validación en MISSION 005 con credenciales de servicio dedicadas."
        : "Pending validation in MISSION 005 with dedicated service credentials.",
    },
  ];

  return (
    <div className="space-y-6">
      <FadeIn>
        <p className="text-[11px] uppercase tracking-[0.22em] text-jade">AEGIS</p>
        <h1 className="mt-1 font-display text-3xl gold-text">
          {es ? "Seguridad y Auditoría" : "Security & Audit"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-silver">
          {es
            ? "Estado verificable de controles de seguridad, privacidad y aislamiento documental."
            : "Verifiable posture of security controls, privacy, and document isolation."}
        </p>
      </FadeIn>

      <div className="bento-card flex items-center gap-3 border-jade/35 p-4 text-sm">
        <ShieldCheck size={20} className="shrink-0 text-jade" aria-hidden />
        <p className="text-silver">
          {es
            ? "Los controles marcados como activos están implementados en el código actual; los pendientes corresponden a MISSION 005."
            : "Controls marked active are implemented in the current codebase; pending items belong to MISSION 005."}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {controls.map((c) => (
          <article key={c.title} className="bento-card p-5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-base text-gold-lum">{c.title}</h2>
              {c.active ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-jade/45 bg-jade/10 px-2.5 py-0.5 text-[11px] text-jade">
                  <CheckCircle2 size={12} aria-hidden />
                  {es ? "Activo" : "Active"}
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-[11px] text-gold-lum">
                  <Clock size={12} aria-hidden />
                  MISSION 005
                </span>
              )}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-silver">{c.desc}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
