import 'server-only';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { clientIp as safeClientIp } from '@/lib/security/request';
import { hit, waitLabel } from '@/lib/security/rate-limit';

export const json = (data: Record<string, unknown>, status = 200) => NextResponse.json(data, { status });
export const bad = (message: string, status = 400, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ ok: false, message, ...extra }, { status });

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}

/** validated client IP (honours TRUST_PROXY) — see lib/security/request */
export async function clientIp() {
  const ip = await safeClientIp();
  return ip === 'unknown' ? null : ip;
}

/**
 * Per-key rate limit for public route handlers. Returns a 429 response when the
 * limit is exceeded, otherwise null:  const limited = await throttle(...); if (limited) return limited;
 */
export async function throttle(scope: string, max: number, windowSeconds: number, key?: string) {
  const id = key ?? (await safeClientIp());
  const r = await hit(`${scope}:${id}`, max, windowSeconds);
  if (r.ok) return null;
  return NextResponse.json(
    { ok: false, message: `درخواست‌های زیادی ثبت شد؛ ${waitLabel(r.retryAfter)} دیگر دوباره تلاش کنید.` },
    { status: 429, headers: { 'Retry-After': String(r.retryAfter) } },
  );
}

export async function userAgent() {
  return ((await headers()).get('user-agent') ?? '').slice(0, 500) || null;
}
