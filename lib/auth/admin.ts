import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { db, toId } from '@/lib/db';
import { ADMIN_COOKIE, signSession, verifySession } from '@/lib/auth/jwt';
import { isSameOrigin } from '@/lib/security/request';

const MAX_AGE = 60 * 60 * 12; // 12h

/**
 * The token carries the admin's `session_version`; bumping that column
 * (password change, deactivation, "sign out everywhere") instantly invalidates
 * every token issued before.
 */
export async function startAdminSession(admin: { id: bigint; sessionVersion: number }) {
  const token = await signSession({ sub: admin.id.toString(), kind: 'admin', v: admin.sessionVersion }, MAX_AGE);
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
    priority: 'high',
  });
}

export async function endAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

/** current admin (or null) — memoised per request */
export const getAdmin = cache(async () => {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const session = await verifySession(token, 'admin');
  const id = toId(session?.sub);
  if (!session || !id) return null;
  const admin = await db.admin.findUnique({ where: { id }, select: { id: true, name: true, phone: true, isActive: true, sessionVersion: true } });
  if (!admin || !admin.isActive || admin.sessionVersion !== session.v) return null;
  return { id: admin.id, name: admin.name, phone: admin.phone };
});

export type CurrentAdmin = NonNullable<Awaited<ReturnType<typeof getAdmin>>>;

/** use in admin pages / server actions */
export async function requireAdmin(): Promise<CurrentAdmin> {
  const admin = await getAdmin();
  if (!admin) redirect('/admins/login');
  return admin;
}

/**
 * Guard for /api/admin/* route handlers: valid session + (for mutations) same-origin.
 *   const auth = await adminApi(req); if (auth instanceof Response) return auth;
 */
export async function adminApi(req: Request): Promise<CurrentAdmin | Response> {
  if (req.method !== 'GET' && req.method !== 'HEAD' && !isSameOrigin(req))
    return NextResponse.json({ ok: false, message: 'درخواست از مبدأ نامعتبر ارسال شده است.' }, { status: 403 });
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ ok: false, message: 'نشست شما منقضی شده است؛ دوباره وارد شوید.' }, { status: 401 });
  return admin;
}
