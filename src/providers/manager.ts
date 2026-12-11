import { claudeProvider, geminiProvider, ollamaProvider } from "./adapters";
import { newBudget } from "./base";
import type { Health, Provider } from "./types";

/** LOCAL_PRIVATE: deterministic + Ollama. HYBRID: + authorised external provider. DETERMINISTIC: no generative model at all. */
export type AiMode = "deterministic" | "local-private" | "hybrid";
export const AI_MODES: AiMode[] = ["deterministic", "local-private", "hybrid"];

/** Model chosen by hardware (15.8 GB RAM, 4 GB VRAM) and measured structured-output ability; see eval/model-probe.json. */
export const DEFAULT_OLLAMA_MODEL = process.env.AEGIS_OLLAMA_MODEL ?? "qwen3:4b-instruct-2507-q4_K_M";

export type ProviderSelection = {
  mode: AiMode;
  provider: Provider | null;
  health: Health | null;
  /** why no model is in use, shown in the UI (never presented as a model success) */
  reason?: string;
};

/** local = developer machine (Ollama possible); cloud = Vercel/serverless (no local daemon, no writable disk). */
export type RuntimeEnv = "local" | "cloud";
export const runtimeEnv = (): RuntimeEnv => (process.env.VERCEL || process.env.AEGIS_RUNTIME === "cloud" ? "cloud" : "local");

export async function selectProvider(mode: AiMode, opts: { externalConsent?: boolean; signal?: AbortSignal } = {}): Promise<ProviderSelection> {
  if (runtimeEnv() === "cloud") {
    // The cloud runtime cannot reach an Ollama installed on a developer machine. Only an authorised external provider may be used.
    if (mode === "hybrid" && opts.externalConsent) {
      const budget = newBudget();
      const claude = claudeProvider({ apiKey: process.env.ANTHROPIC_API_KEY, consent: true, budget });
      const ch = await claude.health();
      if (ch.available) return { mode, provider: claude, health: ch };
      const gem = geminiProvider({ apiKey: process.env.GEMINI_API_KEY, consent: true, budget });
      const gh = await gem.health();
      if (gh.available) return { mode, provider: gem, health: gh };
      return { mode, provider: null, health: gh, reason: "Entorno cloud: no hay claves de Claude/Gemini autorizadas. Se usa el modo determinista (no se simula IA)." };
    }
    return { mode, provider: null, health: null, reason: mode === "deterministic" ? "Modo determinista: no se usa ningún modelo generativo." : "Entorno cloud: Ollama local no está disponible y no hay autorización para un proveedor externo. Se usa el modo determinista." };
  }
  if (mode === "deterministic") return { mode, provider: null, health: null, reason: "Modo determinista: no se usa ningún modelo generativo." };
  const budget = newBudget();
  try {
    const ollama = ollamaProvider({ model: DEFAULT_OLLAMA_MODEL, budget });
    const h = await ollama.health(opts.signal);
    if (h.available) return { mode, provider: ollama, health: h };
    if (mode === "hybrid" && opts.externalConsent) {
      const claude = claudeProvider({ apiKey: process.env.ANTHROPIC_API_KEY, consent: true, budget });
      const ch = await claude.health();
      if (ch.available) return { mode, provider: claude, health: ch };
      const gem = geminiProvider({ apiKey: process.env.GEMINI_API_KEY, consent: true, budget });
      const gh = await gem.health();
      if (gh.available) return { mode, provider: gem, health: gh };
    }
    return { mode, provider: null, health: h, reason: `Proveedor no disponible: ${h.reason ?? "desconocido"}. Se conservan solo los hallazgos deterministas.` };
  } catch (e) {
    return { mode, provider: null, health: null, reason: e instanceof Error ? e.message : "Error de configuración" };
  }
}
