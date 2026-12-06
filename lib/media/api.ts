import 'server-only';
import { NextResponse } from 'next/server';
import { toId } from '@/lib/db';
import { MediaError } from '@/lib/media/service';

export const json = (body: Record<string, unknown>, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** maps service errors to JSON responses; anything unexpected is logged and hidden */
export function handleError(e: unknown, scope: string) {
  if (e instanceof MediaError) return json({ ok: false, message: e.message, errors: e.details }, e.status);
  console.error(`[${scope}]`, e);
  return json({ ok: false, message: 'خطای غیرمنتظره رخ داد؛ دوباره تلاش کنید.' }, 500);
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T | null> {
  try {
    const body = await req.json();
    return body && typeof body === 'object' ? (body as T) : null;
  } catch {
    return null;
  }
}

/** "root" | "" | null → null (root), "all" → 'all', "12" → 12n, anything else → undefined (invalid) */
export function folderParam(v: unknown): bigint | null | 'all' | undefined {
  if (v === null || v === undefined || v === '' || v === 'root') return null;
  if (v === 'all') return 'all';
  return toId(v) ?? undefined;
}

export const idList = (v: unknown) =>
  (Array.isArray(v) ? v : [])
    .slice(0, 500)
    .map((x) => toId(x))
    .filter((x): x is bigint => x !== null);
