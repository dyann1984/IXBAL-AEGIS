import { isIP } from "node:net";

/** Official hosts HELIOS may contact. DOF (www.dof.gob.mx) is intentionally absent: its TLS chain failed validation on the dev machine and we never disable verification. */
export const OFFICIAL_HOSTS = new Set([
  "www.diputados.gob.mx",
  "sjf2.scjn.gob.mx",
  "www.ordenjuridico.gob.mx",
]);

export function isPrivateIp(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
    );
  }
  if (v === 6) {
    const l = ip.toLowerCase();
    if (l === "::1" || l === "::") return true;
    if (l.startsWith("fe8") || l.startsWith("fe9") || l.startsWith("fea") || l.startsWith("feb")) return true; // link-local
    if (l.startsWith("fc") || l.startsWith("fd")) return true; // unique local
    const m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(l); // IPv4-mapped
    if (m) return isPrivateIp(m[1]);
    return false;
  }
  return true; // not an IP literal we understand → refuse
}

export class UrlRejected extends Error {}

/** Validates scheme, host allowlist, port, credentials and IP literals BEFORE any connection. */
export function validateOfficialUrl(raw: string, allow: Set<string> = OFFICIAL_HOSTS): URL {
  let u: URL;
  try { u = new URL(raw); } catch { throw new UrlRejected("URL inválida"); }
  if (u.protocol !== "https:") throw new UrlRejected("Solo HTTPS");
  if (u.username || u.password) throw new UrlRejected("Credenciales en URL no permitidas");
  if (u.port && u.port !== "443") throw new UrlRejected("Puerto no permitido");
  if (isIP(u.hostname)) throw new UrlRejected("IP literal no permitida");
  if (!allow.has(u.hostname.toLowerCase())) throw new UrlRejected(`Host no autorizado: ${u.hostname}`);
  return u;
}

/** Loopback-only check for the local Ollama endpoint. */
export function validateLoopbackUrl(raw: string): URL {
  const u = new URL(raw);
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (!["127.0.0.1", "localhost", "::1"].includes(host)) throw new UrlRejected("Ollama debe estar en loopback");
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new UrlRejected("Protocolo no permitido");
  return u;
}
