'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/admin';
import { db } from '@/lib/db';
import { fail, ok, type ActionState } from '@/lib/admin/action';
import { bool, id, int, optDate, optInt, str } from '@/lib/admin/form-data';

function read(fd: FormData) {
  const code = str(fd, 'code').toUpperCase().replace(/\s+/g, '');
  const type = str(fd, 'type') === 'fixed' ? ('fixed' as const) : ('percent' as const);
  const data = {
    code,
    title: str(fd, 'title'),
    type,
    value: int(fd, 'value'),
    maxDiscount: optInt(fd, 'maxDiscount'),
    minOrderAmount: optInt(fd, 'minOrderAmount'),
    usageLimit: optInt(fd, 'usageLimit'),
    perUserLimit: optInt(fd, 'perUserLimit'),
    startsAt: optDate(fd, 'startsAt'),
    expiresAt: optDate(fd, 'expiresAt'),
    isActive: bool(fd, 'isActive'),
  };
  const errors: Record<string, string> = {};
  if (!/^[A-Z0-9_-]{3,50}$/.test(code)) errors.code = 'فقط حروف انگلیسی، عدد، - و _ (۳ تا ۵۰ کاراکتر)';
  if (data.title.length < 2) errors.title = 'عنوان را وارد کنید.';
  if (data.value <= 0) errors.value = 'مقدار باید بیشتر از صفر باشد.';
  if (type === 'percent' && data.value > 100) errors.value = 'درصد نمی‌تواند بیشتر از ۱۰۰ باشد.';
  const MAX = 2_000_000_000; // unsigned INT columns
  if (data.value > MAX) errors.value = 'مقدار بیش از حد بزرگ است.';
  for (const k of ['maxDiscount', 'minOrderAmount', 'usageLimit', 'perUserLimit'] as const) if ((data[k] ?? 0) > MAX) errors[k] = 'مقدار بیش از حد بزرگ است.';
  if (type === 'fixed') data.maxDiscount = null;
  if (data.title.length > 255) errors.title = 'عنوان طولانی است.';
  if (data.startsAt && data.expiresAt && data.expiresAt <= data.startsAt) errors.expiresAt = 'تاریخ پایان باید بعد از شروع باشد.';
  return { data, errors };
}

export async function saveCouponAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const couponId = id(fd, 'id');
  const { data, errors } = read(fd);
  if (Object.keys(errors).length) return fail('اطلاعات کد تخفیف را بررسی کنید.', errors);
  const dup = await db.coupon.findFirst({ where: { code: data.code, ...(couponId ? { id: { not: couponId } } : {}) }, select: { id: true } });
  if (dup) return fail('این کد قبلاً ثبت شده است.', { code: 'این کد تکراری است.' });
  if (couponId) {
    if (!(await db.coupon.findUnique({ where: { id: couponId }, select: { id: true } }))) return fail('کد تخفیف پیدا نشد.');
    await db.coupon.update({ where: { id: couponId }, data });
  } else {
    await db.coupon.create({ data });
  }
  revalidatePath('/admins/coupons');
  return ok(couponId ? 'کد تخفیف ذخیره شد.' : 'کد تخفیف ساخته شد.');
}

export async function deleteCouponAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const couponId = id(fd, 'id');
  if (!couponId) return fail('کد تخفیف نامعتبر است.');
  const used = await db.couponUsage.count({ where: { couponId } });
  if (used > 0) {
    await db.coupon.update({ where: { id: couponId }, data: { isActive: false } });
    revalidatePath('/admins/coupons');
    return ok('این کد سابقهٔ استفاده دارد؛ به‌جای حذف غیرفعال شد.');
  }
  await db.coupon.delete({ where: { id: couponId } }).catch(() => null);
  revalidatePath('/admins/coupons');
  return ok('کد تخفیف حذف شد.');
}
