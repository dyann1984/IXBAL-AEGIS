import { validateLoopbackUrl } from "@/helios/ssrf";
import { createProvider, type Budget } from "./base";
import { TransportError, type Health, type Provider, type Transport } from "./types";

type FetchFn = typeof fetch;

// ---------------- Ollama (local, loopback only) ----------------
export function ollamaProvider(o: { baseUrl?: string; model: string; fetchImpl?: FetchFn; budget?: Budget; retries?: number }): Provider {
  const base = validateLoopbackUrl(o.baseUrl ?? process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434").origin;
  const f = o.fetchImpl ?? fetch;
  const transport: Transport = async ({ system, user, jsonSchema, signal, maxOutputTokens }) => {
    let r: Response;
    try {
      r = await f(`${base}/api/chat`, {
        method: "POST", signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: o.model, stream: false, format: jsonSchema, keep_alive: "10m",
          options: { temperature: 0, num_predict: maxOutputTokens, num_ctx: 8192 },
          messages: [{ role: "system", content: system }, { role: "user", content: user }],
        }),
      });
    } catch (e) {
      if (signal.aborted) throw e;
      throw new TransportError("unavailable", "Ollama no responde en el equipo local.");
    }
    if (!r.ok) throw new TransportError("http", `Ollama HTTP ${r.status}`);
    const j = (await r.json()) as { message?: { content?: string }; prompt_eval_count?: number; eval_count?: number };
    return { text: j.message?.content ?? "", tokensIn: j.prompt_eval_count, tokensOut: j.eval_count };
  };
  const healthCheck = async (signal?: AbortSignal): Promise<Health> => {
    const t0 = performance.now();
    try {
      const r = await f(`${base}/api/tags`, { signal: signal ?? AbortSignal.timeout(3000) });
      if (!r.ok) return { available: false, model: o.model, reason: `HTTP ${r.status}` };
      const names = ((await r.json()) as { models?: { name: string }[] }).models?.map((m) => m.name) ?? [];
      return names.includes(o.model)
        ? { available: true, model: o.model, latencyMs: Math.round(performance.now() - t0) }
        : { available: false, model: o.model, reason: "Modelo no instalado en Ollama" };
    } catch { return { available: false, model: o.model, reason: "Ollama no está en ejecución" }; }
  };
  return createProvider({ id: "ollama", kind: "local", model: o.model, transport, healthCheck, budget: o.budget, retries: o.retries });
}

// ---------------- Claude (external; needs key + consent). Not verifiable here: no key available. ----------------
export function claudeProvider(o: { apiKey?: string; model?: string; consent: boolean; fetchImpl?: FetchFn; budget?: Budget }): Provider {
  const model = o.model ?? process.env.AEGIS_CLAUDE_MODEL ?? "claude-sonnet-5-5";
  const f = o.fetchImpl ?? fetch;
  const transport: Transport = async ({ system, user, jsonSchema, signal, maxOutputTokens }) => {
    if (!o.apiKey) throw new TransportError("unavailable", "Falta ANTHROPIC_API_KEY.");
    const r = await f("https://api.anthropic.com/v1/messages", {
      method: "POST", signal,
      headers: { "content-type": "application/json", "x-api-key": o.apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model, max_tokens: maxOutputTokens, system, messages: [{ role: "user", content: user }],
        tools: [{ name: "report", description: "Devuelve el resultado estructurado", input_schema: jsonSchema }],
        tool_choice: { type: "tool", name: "report" },
      }),
    });
    if (!r.ok) throw new TransportError(r.status === 401 || r.status === 403 ? "unavailable" : "http", `Claude HTTP ${r.status}`);
    const j = (await r.json()) as { content?: { type: string; input?: unknown }[]; usage?: { input_tokens?: number; output_tokens?: number } };
    const tool = j.content?.find((c) => c.type === "tool_use");
    return { text: JSON.stringify(tool?.input ?? {}), tokensIn: j.usage?.input_tokens, tokensOut: j.usage?.output_tokens };
  };
  const healthCheck = async (): Promise<Health> =>
    o.apiKey ? { available: true, model, reason: "Clave presente; no se hizo llamada de prueba (evita consumo)" } : { available: false, model, reason: "Sin ANTHROPIC_API_KEY" };
  return createProvider({ id: "claude", kind: "external", model, transport, healthCheck, consent: o.consent, budget: o.budget });
}

// ---------------- Gemini (external; needs key + consent). Not verifiable here: no key available. ----------------
export function geminiProvider(o: { apiKey?: string; model?: string; consent: boolean; fetchImpl?: FetchFn; budget?: Budget }): Provider {
  const model = o.model ?? process.env.AEGIS_GEMINI_MODEL ?? "gemini-2.5-flash";
  const f = o.fetchImpl ?? fetch;
  const transport: Transport = async ({ system, user, signal, maxOutputTokens }) => {
    if (!o.apiKey) throw new TransportError("unavailable", "Falta GEMINI_API_KEY.");
    const r = await f(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST", signal,
      headers: { "content-type": "application/json", "x-goog-api-key": o.apiKey }, // key in header, never in the URL
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: { temperature: 0, maxOutputTokens, responseMimeType: "application/json" },
      }),
    });
    if (!r.ok) throw new TransportError(r.status === 401 || r.status === 403 ? "unavailable" : "http", `Gemini HTTP ${r.status}`);
    const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[]; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number } };
    return { text: j.candidates?.[0]?.content?.parts?.[0]?.text ?? "", tokensIn: j.usageMetadata?.promptTokenCount, tokensOut: j.usageMetadata?.candidatesTokenCount };
  };
  const healthCheck = async (): Promise<Health> =>
    o.apiKey ? { available: true, model, reason: "Clave presente; no se hizo llamada de prueba (evita consumo)" } : { available: false, model, reason: "Sin GEMINI_API_KEY" };
  return createProvider({ id: "gemini", kind: "external", model, transport, healthCheck, consent: o.consent, budget: o.budget });
}
