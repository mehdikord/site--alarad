'use server';

import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { startAdminSession } from '@/lib/auth/admin';
import { normalizePhone } from '@/lib/format';
import { fail, ok, type ActionState } from '@/lib/admin/action';
import { clientIp } from '@/lib/security/request';
import { clear, hit, peek, waitLabel } from '@/lib/security/rate-limit';

// compared against when the phone is unknown, so response time doesn't reveal which phones exist
const DUMMY_HASH = '$2b$12$RbSKJ5BUW5cZdQUDKX7jg.wsWgZKi1liZSh8Wvzl./B6zn.gTxdly';

const PER_ACCOUNT = { max: 5, window: 15 * 60 }; // 5 wrong passwords / 15 min per phone+ip
const PER_IP = { max: 20, window: 15 * 60 }; // 20 failures / 15 min per ip (any phone)

export async function loginAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const phone = normalizePhone(String(fd.get('phone') ?? ''));
  const password = String(fd.get('password') ?? '');
  const next = String(fd.get('next') ?? '');
  const errors: Record<string, string> = {};
  if (!/^09\d{9}$/.test(phone)) errors.phone = 'شمارهٔ موبایل معتبر نیست.';
  if (!password || password.length > 128) errors.password = 'رمز عبور را وارد کنید.';
  if (Object.keys(errors).length) return fail('اطلاعات ورود را بررسی کنید.', errors);

  const ip = await clientIp();
  const accountKey = `admin-login:${phone}:${ip}`;
  const ipKey = `admin-login:ip:${ip}`;
  const [acc, byIp] = await Promise.all([peek(accountKey, PER_ACCOUNT.max), peek(ipKey, PER_IP.max)]);
  if (!acc.ok || !byIp.ok) {
    return fail(`تلاش‌های ناموفق زیاد بود؛ ${waitLabel(Math.max(acc.retryAfter, byIp.retryAfter))} دیگر دوباره امتحان کنید.`);
  }

  const admin = await db.admin.findUnique({ where: { phone } });
  const valid = await bcrypt.compare(password, admin?.password ?? DUMMY_HASH);
  if (!admin || !valid) {
    await Promise.all([hit(accountKey, PER_ACCOUNT.max, PER_ACCOUNT.window), hit(ipKey, PER_IP.max, PER_IP.window)]);
    return fail('شماره موبایل یا رمز عبور اشتباه است.');
  }
  if (!admin.isActive) return fail('این حساب غیرفعال شده است؛ با مدیر اصلی تماس بگیرید.');

  await clear(accountKey);
  await db.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date(), lastLoginIp: ip === 'unknown' ? null : ip } });
  await startAdminSession(admin);
  const safeNext = /^\/admins(\/[\w\-/?=&%.]*)?$/.test(next) && !next.startsWith('/admins/login') ? next : '/admins';
  return ok(`خوش آمدید، ${admin.name}`, { redirect: safeNext });
}
