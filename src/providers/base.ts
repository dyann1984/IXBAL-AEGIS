import { z } from "zod";
import { redact } from "@/lib/redact";
import { SYSTEM_GUARD, TransportError, type GenerateRequest, type GenerateResult, type Health, type Provider, type ProviderId, type Transport } from "./types";

export type Budget = { maxCalls: number; maxInputChars: number; used: { calls: number; inputChars: number } };
export const newBudget = (maxCalls = 12, maxInputChars = 120_000): Budget => ({ maxCalls, maxInputChars, used: { calls: 0, inputChars: 0 } });

export type AdapterConfig = {
  id: ProviderId; kind: "local" | "external"; model: string; transport: Transport;
  healthCheck: (signal?: AbortSignal) => Promise<Health>;
  retries?: number; // limited; default 1
  budget?: Budget;
  /** external providers need an explicit per-analysis consent flag */
  consent?: boolean;
};

/** Shared behaviour: budget, consent, timeout, cancellation, bounded retries, JSON parse + Zod validation, latency. */
export function createProvider(cfg: AdapterConfig): Provider {
  return {
    id: cfg.id, kind: cfg.kind, model: cfg.model,
    health: cfg.healthCheck,
    async generate<T>(req: GenerateRequest<T>): Promise<GenerateResult<T>> {
      const t0 = performance.now();
      const base = { provider: cfg.id, model: cfg.model } as const;
      const fail = (code: Extract<GenerateResult<T>, { ok: false }>["code"], message: string, attempts: number) =>
        ({ ok: false, ...base, latencyMs: Math.round(performance.now() - t0), attempts, code, message: redact(message).slice(0, 300) }) as const;

      if (cfg.kind === "external" && !cfg.consent) return fail("consent", "El usuario no autorizó el envío a este proveedor externo.", 0);
      const b = cfg.budget;
      if (b) {
        if (b.used.calls + 1 > b.maxCalls || b.used.inputChars + req.user.length > b.maxInputChars) return fail("budget", "Límite de consumo de IA alcanzado.", 0);
        b.used.calls++; b.used.inputChars += req.user.length;
      }
      const maxAttempts = 1 + (cfg.retries ?? 1);
      const jsonSchema = z.toJSONSchema(req.schema);
      let last = "";
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (req.signal?.aborted) return fail("cancelled", "Cancelado", attempt - 1);
        const ac = new AbortController();
        const timer = setTimeout(() => ac.abort(new Error("timeout")), req.timeoutMs ?? 90_000);
        const onAbort = () => ac.abort(req.signal!.reason ?? new Error("cancelled"));
        req.signal?.addEventListener("abort", onAbort, { once: true });
        try {
          const out = await cfg.transport({ system: SYSTEM_GUARD + "\n" + req.system, user: req.user, jsonSchema, signal: ac.signal, maxOutputTokens: req.maxOutputTokens ?? 1500 });
          let parsed: unknown;
          try { parsed = JSON.parse(extractJson(out.text)); } catch { last = "La respuesta no es JSON válido." + (process.env.AEGIS_DEBUG_AI === "1" ? ` [${out.text.length} chars] ${out.text.slice(0, 160)}…${out.text.slice(-80)}` : ""); continue; }
          const v = req.schema.safeParse(parsed);
          if (!v.success) { last = "La respuesta no cumple el esquema."; continue; }
          return { ok: true, data: v.data, ...base, latencyMs: Math.round(performance.now() - t0), attempts: attempt, tokensIn: out.tokensIn, tokensOut: out.tokensOut };
        } catch (e) {
          if (req.signal?.aborted) return fail("cancelled", "Cancelado", attempt);
          const msg = e instanceof Error ? e.message : String(e);
          if (msg.includes("timeout") || ac.signal.aborted) return fail("timeout", "Tiempo de espera agotado", attempt);
          if (e instanceof TransportError) { if (e.code === "unavailable") return fail("unavailable", e.message, attempt); last = e.message; if (attempt === maxAttempts) return fail("http", last, attempt); continue; }
          return fail("unavailable", msg, attempt);
        } finally {
          clearTimeout(timer);
          req.signal?.removeEventListener("abort", onAbort);
        }
      }
      return fail("malformed", last || "Respuesta inválida", maxAttempts);
    },
  };
}

/** Models sometimes wrap JSON in prose or code fences; extract the outermost object. */
export function extractJson(text: string): string {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const s = t.indexOf("{"), e = t.lastIndexOf("}");
  return s >= 0 && e > s ? t.slice(s, e + 1) : t;
}
