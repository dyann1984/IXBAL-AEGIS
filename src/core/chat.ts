import { z } from "zod";
import { LexicalIndex } from "@/agents/helios";
import { wrapUntrusted, type Provider } from "@/providers/types";
import type { Analysis } from "./types";

export const ChatAnswerSchema = z.object({
  answer: z.string().min(1).max(1500),
  abstain: z.boolean(),
  citations: z.array(z.string().max(60)).max(6),
});

export type ChatReply = { answer: string; abstained: boolean; citations: { id: string; label: string }[]; engine: "model" | "deterministic"; provider: string | null; model: string | null; note?: string };

const NO_LAWYER = "Soy IXBAL, una asistente de análisis; no soy abogada y esto no es asesoría jurídica ni garantiza resultados.";

/** Retrieval over the analysis itself (findings, evidence, fragments) using HELIOS' lexical index. */
export function retrieveContext(a: Analysis, question: string, k = 4) {
  const idx = new LexicalIndex();
  const label = new Map<string, string>();
  const body = new Map<string, string>();
  for (const f of a.findings) {
    const ev = f.evidence.map((e) => e.excerpt).join(" ");
    idx.add(f.id, `${f.type} ${f.explanation} ${f.excerpt} ${ev}`);
    label.set(f.id, `Hallazgo ${f.type} (p.${f.page})`);
    body.set(f.id, `[${f.id}] ${f.severity} ${f.type}: ${f.explanation} Fragmento: «${f.excerpt}». Verificación: ${f.verification}.${f.dissent ? " Disenso: " + f.dissent : ""}`);
  }
  for (const fr of a.document.fragments) {
    idx.add(fr.id, fr.text);
    label.set(fr.id, `Fragmento p.${fr.page}`);
    body.set(fr.id, `[${fr.id}] ${fr.text.slice(0, 500)}`);
  }
  const hits = idx.search(question, k);
  return { hits, label, body };
}

export async function answerQuestion(a: Analysis, question: string, lang: "es" | "en", provider: Provider | null, signal?: AbortSignal): Promise<ChatReply> {
  const { hits, label, body } = retrieveContext(a, question);
  const citations = hits.map((h) => ({ id: h.id, label: label.get(h.id) ?? h.id }));
  if (!hits.length) {
    return { answer: lang === "es" ? `No encuentro información en este documento o en sus hallazgos que responda esa pregunta, así que me abstengo de responder. ${NO_LAWYER}` : `I cannot find anything in this document or its findings that answers that, so I abstain. I am IXBAL, an analysis assistant, not a lawyer.`, abstained: true, citations: [], engine: "deterministic", provider: null, model: null };
  }
  if (provider) {
    const ctx = hits.map((h) => body.get(h.id)).join("\n");
    const r = await provider.generate({
      system: `Responde en ${lang === "es" ? "español" : "inglés"}, breve y claro, SOLO con base en el contexto dado. Cita ids entre corchetes en "citations". Si el contexto no basta, abstain=true. Nunca afirmes ser abogada ni des garantías legales.`,
      user: wrapUntrusted("contexto", ctx) + `\nPregunta del usuario: ${question.slice(0, 500)}`,
      schema: ChatAnswerSchema, signal, timeoutMs: 120_000, maxOutputTokens: 500,
    });
    if (r.ok) {
      const valid = r.data.citations.filter((c) => body.has(c)); // drop invented citation ids
      const cites = valid.map((id) => ({ id, label: label.get(id) ?? id }));
      if (!r.data.abstain && cites.length === 0) {
        return { answer: lang === "es" ? "No pude respaldar una respuesta con citas verificables del documento; me abstengo." : "I could not back an answer with verifiable citations; I abstain.", abstained: true, citations, engine: "model", provider: r.provider, model: r.model, note: "El modelo no citó fuentes válidas." };
      }
      return { answer: r.data.answer, abstained: r.data.abstain, citations: cites, engine: "model", provider: r.provider, model: r.model };
    }
    // fall through to deterministic, clearly labelled
    return { ...deterministicAnswer(a, hits.map((h) => h.id), body, lang), note: `El modelo no respondió (${r.code}); respuesta determinista sin modelo.` };
  }
  return deterministicAnswer(a, hits.map((h) => h.id), body, lang, citations);
}

function deterministicAnswer(a: Analysis, ids: string[], body: Map<string, string>, lang: "es" | "en", citations?: { id: string; label: string }[]): ChatReply {
  const top = ids.slice(0, 2).map((id) => body.get(id)!.replace(/^\[[^\]]+\]\s*/, "")).join("\n\n");
  const prefix = lang === "es" ? "Sin modelo de IA activo, esto es lo más relevante que encontré en el análisis:\n\n" : "With no AI model active, this is the most relevant material in the analysis:\n\n";
  return { answer: prefix + top, abstained: false, citations: citations ?? ids.map((id) => ({ id, label: id })), engine: "deterministic", provider: null, model: null };
}
