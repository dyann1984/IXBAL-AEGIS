import { guard, json } from "@/lib/api";
import { DEFAULT_OLLAMA_MODEL, runtimeEnv } from "@/providers/manager";
import { claudeProvider, geminiProvider, ollamaProvider } from "@/providers/adapters";

/** Provider availability for the UI. Never returns keys; external providers are reported as "configured" only. */
export async function GET(req: Request) {
  const user = await guard(req, { bucket: "providers", max: 30, windowMs: 60_000 });
  if (user instanceof Response) return user;
  const runtime = runtimeEnv();
  const ollama = runtime === "cloud" ? { available: false, model: DEFAULT_OLLAMA_MODEL, reason: "Entorno cloud: sin Ollama local" } : await ollamaProvider({ model: DEFAULT_OLLAMA_MODEL }).health();
  const claude = await claudeProvider({ apiKey: process.env.ANTHROPIC_API_KEY, consent: false }).health();
  const gemini = await geminiProvider({ apiKey: process.env.GEMINI_API_KEY, consent: false }).health();
  return json({ runtime, ollama, claude: { available: claude.available, model: claude.model }, gemini: { available: gemini.available, model: gemini.model } });
}
