/**
 * Rate limiter en memoria (ventana fija) — válido para Free Tier / una instancia.
 * En producción con varias instancias sustituir por Upstash Redis (@upstash/ratelimit):
 * la firma de `rateLimit` se mantiene, solo cambia la implementación.
 */
const hits = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  entry.count += 1;
  return { ok: entry.count <= limit, retryAfter: Math.ceil((entry.reset - now) / 1000) };
}
