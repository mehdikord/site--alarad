import 'server-only';
import { db } from '@/lib/db';

/**
 * Fixed-window rate limiter backed by the `rate_limits` table, so limits hold
 * across restarts and across every app instance (unlike an in-memory Map).
 *
 *   const r = await hit(`admin-login:ip:${ip}`, 10, 15 * 60);
 *   if (!r.ok) return fail(`… ${r.retryAfter} ثانیه بعد …`);
 */
export interface RateResult {
  ok: boolean;
  hits: number;
  remaining: number;
  /** seconds until the window resets */
  retryAfter: number;
}

export async function hit(key: string, max: number, windowSeconds: number): Promise<RateResult> {
  const k = key.slice(0, 191);
  const now = new Date();
  const reset = new Date(now.getTime() + windowSeconds * 1000);
  // atomic upsert: start a new window when the old one has expired
  await db.$executeRaw`
    INSERT INTO rate_limits (\`key\`, hits, reset_at, created_at, updated_at)
    VALUES (${k}, 1, ${reset}, ${now}, ${now})
    ON DUPLICATE KEY UPDATE
      hits = IF(reset_at <= ${now}, 1, hits + 1),
      reset_at = IF(reset_at <= ${now}, ${reset}, reset_at),
      updated_at = ${now}`;
  const row = await db.rateLimit.findUnique({ where: { key: k } });
  if (Math.random() < 0.01) void prune();
  const hits = row?.hits ?? 1;
  const retryAfter = Math.max(0, Math.ceil(((row?.resetAt ?? reset).getTime() - now.getTime()) / 1000));
  return { ok: hits <= max, hits, remaining: Math.max(0, max - hits), retryAfter };
}

/** read-only check (does not count as a hit) */
export async function peek(key: string, max: number): Promise<RateResult> {
  const row = await db.rateLimit.findUnique({ where: { key: key.slice(0, 191) } });
  const now = Date.now();
  if (!row || row.resetAt.getTime() <= now) return { ok: true, hits: 0, remaining: max, retryAfter: 0 };
  return { ok: row.hits < max, hits: row.hits, remaining: Math.max(0, max - row.hits), retryAfter: Math.ceil((row.resetAt.getTime() - now) / 1000) };
}

export async function clear(key: string) {
  await db.rateLimit.deleteMany({ where: { key: key.slice(0, 191) } });
}

async function prune() {
  await db.rateLimit.deleteMany({ where: { resetAt: { lt: new Date(Date.now() - 24 * 3600_000) } } }).catch(() => null);
}

/** "۵ دقیقه" / "۴۰ ثانیه" */
export function waitLabel(seconds: number) {
  const fa = new Intl.NumberFormat('fa-IR');
  return seconds >= 90 ? `${fa.format(Math.ceil(seconds / 60))} دقیقه` : `${fa.format(Math.max(1, seconds))} ثانیه`;
}
