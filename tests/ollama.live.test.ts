import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runAiReview } from "@/agents/ai";
import { parsedFromText } from "@/core/extract";
import { newBudget } from "@/providers/base";
import { ollamaProvider } from "@/providers/adapters";

// Opt-in: AEGIS_LIVE_OLLAMA=1 npx vitest run tests/ollama.live.test.ts  (uses the local Ollama daemon; nothing leaves the machine)
const MODELS = (process.env.AEGIS_PROBE_MODELS ?? "qwen3:4b-instruct-2507-q4_K_M,qwen2.5:3b,qwen2.5:1.5b").split(",");

const DOC = `CONTRATO DE PRESTACIÓN DE SERVICIOS

PRIMERA. El PRESTADOR se obliga a entregar el proyecto completo dentro de 30 días naturales.

SEGUNDA. El CLIENTE pagará al PRESTADOR la cantidad de $20,000.00 (veinte mil pesos 00/100 M.N.) por todo el servicio.

TERCERA. Los detalles técnicos se encuentran en el Anexo A, que forma parte integrante de este contrato.

CUARTA. El PRESTADOR podrá modificar unilateralmente el alcance del servicio sin necesidad de acuerdo del CLIENTE.

QUINTA. El proyecto deberá entregarse dentro de 90 días naturales, y el CLIENTE no tendrá que pagar nada hasta recibirlo.`;

describe.skipIf(process.env.AEGIS_LIVE_OLLAMA !== "1")("LIVE Ollama structured output probe", () => {
  it("measures each candidate model on the same contextual-review task", async () => {
    const rows: unknown[] = [];
    for (const model of MODELS) {
      const p = ollamaProvider({ model, budget: newBudget(5) });
      const h = await p.health();
      if (!h.available) { rows.push({ model, available: false, reason: h.reason }); continue; }
      const doc = parsedFromText(DOC);
      const r = await runAiReview(p, doc);
      rows.push({
        model, available: true, ok: !r.stats.error, error: r.stats.error, latencyMs: r.stats.latencyMs,
        issues: r.findings.length, hallucinatedLocationsDropped: r.stats.dropped,
        kinds: r.findings.map((f) => f.type), samples: r.findings.map((f) => f.excerpt.slice(0, 70)),
      });
      console.log("PROBE", JSON.stringify(rows.at(-1)));
    }
    writeFileSync("eval/model-probe.json", JSON.stringify({ at: new Date().toISOString(), hardware: "i7-8750H, 15.8 GB RAM, Quadro P600 4 GB", task: "contextual review, 5-clause service contract (distant contradiction: 30 vs 90 days; missing Anexo A; unilateral modification)", rows }, null, 2));
    expect(rows.length).toBe(MODELS.length);
  }, 900_000);
});
