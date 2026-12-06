'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { requireAdmin, startAdminSession } from '@/lib/auth/admin';
import { db } from '@/lib/db';
import { fail, ok, type ActionState } from '@/lib/admin/action';
import { bool, id, str } from '@/lib/admin/form-data';
import { normalizePhone } from '@/lib/format';
import { clear, hit, waitLabel } from '@/lib/security/rate-limit';

const MIN_PASS = 8;
const MAX_PASS = 72; // bcrypt only uses the first 72 bytes

function passwordError(p: string) {
  if (p.length < MIN_PASS) return `رمز عبور حداقل ${MIN_PASS} کاراکتر باشد.`;
  if (Buffer.byteLength(p) > MAX_PASS) return 'رمز عبور بیش از حد طولانی است.';
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'رمز عبور باید ترکیبی از حروف انگلیسی و عدد باشد.';
  return null;
}

/** create (no id) or update (id) an admin account */
export async function saveAdminAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const adminId = id(fd, 'id');
  const name = str(fd, 'name');
  const phone = normalizePhone(str(fd, 'phone'));
  const password = String(fd.get('password') ?? '');
  const isMe = adminId === me.id;
  const isActive = isMe ? true : bool(fd, 'isActive');

  const errors: Record<string, string> = {};
  if (name.length < 2 || name.length > 255) errors.name = 'نام را وارد کنید.';
  if (!/^09\d{9}$/.test(phone)) errors.phone = 'شمارهٔ موبایل معتبر نیست.';
  if (!adminId || password) {
    const e = passwordError(password);
    if (e) errors.password = e;
  }
  if (Object.keys(errors).length) return fail('اطلاعات را بررسی کنید.', errors);

  const dup = await db.admin.findFirst({ where: { phone, ...(adminId ? { id: { not: adminId } } : {}) }, select: { id: true } });
  if (dup) return fail('این شماره برای مدیر دیگری ثبت شده است.', { phone: 'این شماره تکراری است.' });

  if (!adminId) {
    await db.admin.create({ data: { name, phone, password: await bcrypt.hash(password, 12), isActive } });
    revalidatePath('/admins/admins');
    return ok('مدیر جدید اضافه شد.');
  }

  const current = await db.admin.findUnique({ where: { id: adminId }, select: { isActive: true } });
  if (!current) return fail('مدیر پیدا نشد.');
  if (!isActive) {
    const othersActive = await db.admin.count({ where: { isActive: true, id: { not: adminId } } });
    if (othersActive === 0) return fail('حداقل یک مدیر فعال باید باقی بماند.');
  }
  // a new password or deactivation signs the account out everywhere
  const revoke = !!password || (current.isActive && !isActive);
  const updated = await db.admin.update({
    where: { id: adminId },
    data: {
      name,
      phone,
      isActive,
      ...(password ? { password: await bcrypt.hash(password, 12) } : {}),
      ...(revoke ? { sessionVersion: { increment: 1 } } : {}),
    },
  });
  if (isMe && revoke) await startAdminSession(updated); // keep this browser signed in
  revalidatePath('/admins/admins');
  return ok('اطلاعات مدیر ذخیره شد.');
}

export async function deleteAdminAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const adminId = id(fd, 'id');
  if (!adminId) return fail('مدیر نامعتبر است.');
  if (adminId === me.id) return fail('نمی‌توانید حساب خودتان را حذف کنید.');
  const othersActive = await db.admin.count({ where: { isActive: true, id: { not: adminId } } });
  if (othersActive === 0) return fail('حداقل یک مدیر فعال باید باقی بماند.');
  await db.admin.delete({ where: { id: adminId } }).catch(() => null);
  revalidatePath('/admins/admins');
  return ok('مدیر حذف شد.');
}

export async function changeMyPasswordAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const limitKey = `admin-pass:${me.id}`;
  const rl = await hit(limitKey, 5, 15 * 60);
  if (!rl.ok) return fail(`تلاش‌های ناموفق زیاد بود؛ ${waitLabel(rl.retryAfter)} دیگر دوباره امتحان کنید.`);

  const current = String(fd.get('current') ?? '');
  const next = String(fd.get('next') ?? '');
  const confirm = String(fd.get('confirm') ?? '');
  const admin = await db.admin.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await bcrypt.compare(current, admin.password))) return fail('رمز عبور فعلی اشتباه است.', { current: 'رمز فعلی اشتباه است.' });
  const e = passwordError(next);
  if (e) return fail(e, { next: e });
  if (next !== confirm) return fail('تکرار رمز جدید مطابقت ندارد.', { confirm: 'با رمز جدید مطابقت ندارد.' });
  if (await bcrypt.compare(next, admin.password)) return fail('رمز جدید باید با رمز فعلی متفاوت باشد.', { next: 'با رمز فعلی یکسان است.' });

  const updated = await db.admin.update({
    where: { id: me.id },
    data: { password: await bcrypt.hash(next, 12), sessionVersion: { increment: 1 } },
  });
  await clear(limitKey);
  await startAdminSession(updated); // other devices are signed out, this one stays
  return ok('رمز عبور شما تغییر کرد و سایر نشست‌ها بسته شدند.');
}

/** invalidate every session of mine except this browser */
export async function signOutOthersAction(): Promise<ActionState> {
  const me = await requireAdmin();
  const updated = await db.admin.update({ where: { id: me.id }, data: { sessionVersion: { increment: 1 } } });
  await startAdminSession(updated);
  return ok('همهٔ نشست‌های دیگر شما بسته شدند.');
}
