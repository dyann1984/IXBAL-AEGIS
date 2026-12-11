/** Redacts sensitive data before anything is logged. Never log document text. */
const RULES: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]"],
  [/\b(?:sk|key|eyJ)[\w-]{16,}\b/g, "[secret]"],
  [/\b[A-Z]{4}\d{6}[A-Z0-9]{3,8}\b/g, "[rfc/curp]"],
  [/\b\d[\d -]{11,}\d\b/g, "[number]"],
  [/Bearer\s+[\w.-]+/gi, "Bearer [secret]"],
  [/\bAIza[\w-]{30,}\b/g, "[secret]"], // Google API keys
];
export function redact(s: string): string {
  return RULES.reduce((acc, [re, to]) => acc.replace(re, to), s);
}
export function safeLog(event: string, meta: Record<string, string | number | boolean> = {}) {
  const clean = Object.fromEntries(Object.entries(meta).map(([k, v]) => [k, typeof v === "string" ? redact(v).slice(0, 200) : v]));
  console.log(JSON.stringify({ event, ...clean }));
}
