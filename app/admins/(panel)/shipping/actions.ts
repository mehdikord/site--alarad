'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/admin';
import { db } from '@/lib/db';
import { fail, ok, type ActionState } from '@/lib/admin/action';
import { bool, id, ids, int, optInt, optStr, str } from '@/lib/admin/form-data';

function read(fd: FormData) {
  const data = {
    code: str(fd, 'code').toLowerCase(),
    title: str(fd, 'title'),
    description: optStr(fd, 'description'),
    cost: int(fd, 'cost'),
    freeShippingThreshold: optInt(fd, 'freeShippingThreshold'),
    eta: optStr(fd, 'eta'),
    supportsCod: bool(fd, 'supportsCod'),
    isActive: bool(fd, 'isActive'),
    sortOrder: int(fd, 'sortOrder'),
  };
  const errors: Record<string, string> = {};
  if (!/^[a-z0-9_-]{2,50}$/.test(data.code)) errors.code = 'فقط حروف کوچک انگلیسی، عدد، - و _';
  if (data.title.length < 2) errors.title = 'عنوان را وارد کنید.';
  if (data.title.length > 255) errors.title = 'عنوان طولانی است.';
  if (data.cost > 2_000_000_000) errors.cost = 'مبلغ بیش از حد بزرگ است.';
  if ((data.freeShippingThreshold ?? 0) > 2_000_000_000) errors.freeShippingThreshold = 'مبلغ بیش از حد بزرگ است.';
  if (str(fd, 'cost') === '') errors.cost = 'هزینه را وارد کنید (۰ برای رایگان).';
  return { data, errors, provinces: ids(fd, 'provinces') };
}

async function syncProvinces(methodId: bigint, provinces: bigint[]) {
  await db.$transaction([
    db.shippingMethodProvince.deleteMany({ where: { shippingMethodId: methodId } }),
    db.shippingMethodProvince.createMany({ data: provinces.map((provinceId) => ({ shippingMethodId: methodId, provinceId })), skipDuplicates: true }),
  ]);
}

export async function saveShippingAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const methodId = id(fd, 'id');
  const { data, errors, provinces } = read(fd);
  if (Object.keys(errors).length) return fail('اطلاعات را بررسی کنید.', errors);
  const dup = await db.shippingMethod.findFirst({ where: { code: data.code, ...(methodId ? { id: { not: methodId } } : {}) }, select: { id: true } });
  if (dup) return fail('این کد قبلاً استفاده شده است.', { code: 'این کد تکراری است.' });
  const valid = provinces.length
    ? (await db.province.findMany({ where: { id: { in: provinces } }, select: { id: true } })).map((p) => p.id)
    : [];
  if (methodId) {
    if (!(await db.shippingMethod.findUnique({ where: { id: methodId }, select: { id: true } }))) return fail('روش ارسال پیدا نشد.');
    await db.shippingMethod.update({ where: { id: methodId }, data });
    await syncProvinces(methodId, valid);
  } else {
    const m = await db.shippingMethod.create({ data });
    await syncProvinces(m.id, valid);
  }
  revalidatePath('/admins/shipping');
  return ok(methodId ? 'روش ارسال ذخیره شد.' : 'روش ارسال ساخته شد.');
}

export async function deleteShippingAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const methodId = id(fd, 'id');
  if (!methodId) return fail('روش ارسال نامعتبر است.');
  const used = await db.order.count({ where: { shippingMethodId: methodId } });
  if (used > 0) {
    await db.shippingMethod.update({ where: { id: methodId }, data: { isActive: false } });
    revalidatePath('/admins/shipping');
    return ok('این روش در سفارش‌ها استفاده شده؛ به‌جای حذف غیرفعال شد.');
  }
  await db.shippingMethod.delete({ where: { id: methodId } }).catch(() => null);
  revalidatePath('/admins/shipping');
  return ok('روش ارسال حذف شد.');
}
