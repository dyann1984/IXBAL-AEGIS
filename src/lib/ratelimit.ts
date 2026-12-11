/** Simple in-memory fixed-window limiter (single instance). Replace with a shared store for multi-instance deploys. */
const hits = new Map<string, { n: number; reset: number }>();

export function rateLimit(key: string, max: number, windowMs: number, now = Date.now()): { ok: boolean; retryAfterSec: number } {
  const h = hits.get(key);
  if (!h || now >= h.reset) {
    hits.set(key, { n: 1, reset: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }
  h.n++;
  if (h.n > max) return { ok: false, retryAfterSec: Math.ceil((h.reset - now) / 1000) };
  return { ok: true, retryAfterSec: 0 };
}

export function _resetRateLimit() { hits.clear(); }
