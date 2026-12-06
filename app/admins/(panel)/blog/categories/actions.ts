'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/admin';
import { fail, ok, type ActionState } from '@/lib/admin/action';
import { bool, id, int, optStr, slugify, str } from '@/lib/admin/form-data';

function revalidate() {
  revalidatePath('/admins/blog/categories');
  revalidatePath('/blog', 'layout');
}

export async function savePostCategory(_p: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const categoryId = id(fd, 'id');
  const name = str(fd, 'name');
  const slug = slugify(str(fd, 'slug') || name).slice(0, 191);
  const errors: Record<string, string> = {};
  if (name.length < 2 || name.length > 255) errors.name = 'نام دسته را وارد کنید.';
  if (!slug) errors.slug = 'نامک معتبر نیست.';
  else {
    const clash = await db.postCategory.findUnique({ where: { slug }, select: { id: true } });
    if (clash && clash.id !== categoryId) errors.slug = 'این نامک برای دستهٔ دیگری استفاده شده است.';
  }
  if (str(fd, 'description').length > 1000) errors.description = 'توضیحات حداکثر ۱۰۰۰ نویسه باشد.';
  if (str(fd, 'metaTitle').length > 255) errors.metaTitle = 'عنوان متا طولانی است.';
  if (str(fd, 'metaDescription').length > 500) errors.metaDescription = 'توضیح متا طولانی است.';
  if (Object.keys(errors).length) return fail('لطفاً خطاهای فرم را برطرف کنید.', errors);

  const data = {
    name,
    slug,
    description: optStr(fd, 'description'),
    sortOrder: Math.min(int(fd, 'sortOrder'), 100000),
    isActive: bool(fd, 'isActive'),
    metaTitle: optStr(fd, 'metaTitle'),
    metaDescription: optStr(fd, 'metaDescription'),
  };
  if (categoryId) {
    if (!(await db.postCategory.findUnique({ where: { id: categoryId }, select: { id: true } }))) return fail('دسته پیدا نشد.');
    await db.postCategory.update({ where: { id: categoryId }, data });
  } else {
    await db.postCategory.create({ data });
  }
  revalidate();
  return ok(categoryId ? 'دسته ذخیره شد.' : 'دسته ساخته شد.');
}

export async function deletePostCategory(_p: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const categoryId = id(fd, 'id');
  if (!categoryId) return fail('شناسه نامعتبر است.');
  await db.postCategory.delete({ where: { id: categoryId } }).catch(() => null); // posts keep existing, uncategorised (SET NULL)
  revalidate();
  return ok('دسته حذف شد؛ مطالب آن بدون دسته شدند.');
}
