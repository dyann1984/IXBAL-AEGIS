import { createHash } from "node:crypto";
import dns from "node:dns";
import { Agent, fetch as undiciFetch } from "undici";
import { isPrivateIp, OFFICIAL_HOSTS, UrlRejected, validateOfficialUrl } from "./ssrf";

export type FetchLike = (url: string, init?: { signal?: AbortSignal; redirect?: "manual"; headers?: Record<string, string>; dispatcher?: unknown }) => Promise<Response>;

export type SafeFetchOptions = {
  maxBytes?: number;
  timeoutMs?: number;
  maxRedirects?: number;
  allow?: Set<string>;
  fetchImpl?: FetchLike; // tests inject a fake network
  signal?: AbortSignal;
  accept?: RegExp; // allowed content types
  minIntervalMs?: number; // polite per-host spacing
};

/** Validates the IP at CONNECT time (defeats DNS rebinding / private targets resolved from public names). */
const guardedAgent = new Agent({
  connect: {
    lookup: (host, opts, cb) => {
      dns.lookup(host, { ...opts, all: true }, (err, addrs) => {
        if (err) return cb(err, "", 4);
        const list = Array.isArray(addrs) ? addrs : [];
        const bad = list.find((a) => isPrivateIp(a.address));
        if (bad || list.length === 0) return cb(new UrlRejected(`Destino privado bloqueado (${host})`), "", 4);
        // undici passes `all` through; return the whole list when asked
        (cb as unknown as (e: null, a: unknown) => void)(null, (opts as { all?: boolean }).all ? list : list[0].address);
      });
    },
  },
});

const lastHit = new Map<string, number>();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type Fetched = { url: string; status: number; contentType: string; bytes: Buffer; sha256: string; fetchedAt: string };

export async function safeFetch(rawUrl: string, o: SafeFetchOptions = {}): Promise<Fetched> {
  const maxBytes = o.maxBytes ?? 20 * 1024 * 1024;
  const timeoutMs = o.timeoutMs ?? 30_000;
  const maxRedirects = o.maxRedirects ?? 3;
  const allow = o.allow ?? OFFICIAL_HOSTS;
  const doFetch: FetchLike = o.fetchImpl ?? ((u, init) => undiciFetch(u, init as never) as unknown as Promise<Response>);
  let url = validateOfficialUrl(rawUrl, allow);
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(new Error("timeout")), timeoutMs);
  o.signal?.addEventListener("abort", () => ac.abort(o.signal!.reason), { once: true });
  try {
    for (let hop = 0; hop <= maxRedirects; hop++) {
      const gap = (o.minIntervalMs ?? 500) - (Date.now() - (lastHit.get(url.hostname) ?? 0));
      if (gap > 0) await sleep(gap);
      lastHit.set(url.hostname, Date.now());
      const res = await doFetch(url.toString(), {
        signal: ac.signal, redirect: "manual", headers: { "User-Agent": "IXBAL-AEGIS/0.3 (legal-research; polite)", Accept: "*/*" },
        dispatcher: o.fetchImpl ? undefined : guardedAgent,
      });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) throw new UrlRejected("Redirección sin destino");
        url = validateOfficialUrl(new URL(loc, url).toString(), allow); // every hop is re-validated
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ct = res.headers.get("content-type") ?? "";
      if (o.accept && !o.accept.test(ct)) throw new UrlRejected(`Tipo de contenido no permitido: ${ct}`);
      const declared = Number(res.headers.get("content-length") ?? 0);
      if (declared > maxBytes) throw new UrlRejected("Respuesta demasiado grande");
      const chunks: Buffer[] = [];
      let total = 0;
      const reader = res.body?.getReader();
      if (!reader) throw new Error("Sin cuerpo");
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > maxBytes) { await reader.cancel(); throw new UrlRejected("Respuesta excede el límite de tamaño"); }
        chunks.push(Buffer.from(value));
      }
      const bytes = Buffer.concat(chunks);
      return { url: url.toString(), status: res.status, contentType: ct, bytes, sha256: createHash("sha256").update(bytes).digest("hex"), fetchedAt: new Date().toISOString() };
    }
    throw new UrlRejected("Demasiadas redirecciones");
  } finally {
    clearTimeout(timer);
  }
}
