'use server';

import { revalidatePath } from 'next/cache';
import { db, toId } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/admin';
import { fail, ok, type ActionState } from '@/lib/admin/action';
import { bool, id, ids, int, optStr, slugify, str } from '@/lib/admin/form-data';
import { categoryTreeOptions, descendantsOf } from '@/lib/admin/catalog/categories';

function revalidateCatalog() {
  revalidatePath('/admins/categories');
  revalidatePath('/', 'layout'); // storefront menus / shop pages read categories
}

const faN = (n: number) => new Intl.NumberFormat('fa-IR').format(n);

async function uniqueSlug(base: string, exceptId: bigint | null) {
  const root = base || 'category';
  for (let i = 0; i < 50; i++) {
    const slug = i === 0 ? root : `${root}-${i + 1}`;
    const hit = await db.category.findUnique({ where: { slug }, select: { id: true } });
    if (!hit || hit.id === exceptId) return slug;
  }
  return `${root}-${Date.now()}`;
}

export async function saveCategory(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const categoryId = id(fd, 'id');
  const name = str(fd, 'name');
  const rawSlug = slugify(str(fd, 'slug'));
  const parentId = id(fd, 'parentId');
  const imageId = id(fd, 'imageId');

  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = 'نام دسته را وارد کنید.';
  if (str(fd, 'slug') && !rawSlug) errors.slug = 'نامک فقط می‌تواند شامل حروف، عدد و خط تیره باشد.';
  if (rawSlug) {
    const clash = await db.category.findUnique({ where: { slug: rawSlug }, select: { id: true } });
    if (clash && clash.id !== categoryId) errors.slug = 'این نامک قبلاً برای دستهٔ دیگری استفاده شده است.';
  }
  if (parentId) {
    const parent = await db.category.findUnique({ where: { id: parentId }, select: { id: true } });
    if (!parent) errors.parentId = 'دستهٔ والد پیدا نشد.';
    if (categoryId) {
      const options = await categoryTreeOptions();
      if (descendantsOf(options, Number(categoryId)).includes(Number(parentId)))
        errors.parentId = 'یک دسته نمی‌تواند زیرمجموعهٔ خودش یا فرزندانش باشد.';
    }
  }
  if (imageId) {
    const media = await db.media.findUnique({ where: { id: imageId }, select: { type: true } });
    if (!media) errors.imageId = 'تصویر انتخاب‌شده پیدا نشد.';
    else if (media.type !== 'image') errors.imageId = 'فقط فایل تصویری را می‌توان به‌عنوان تصویر دسته انتخاب کرد.';
  }
  if (str(fd, 'accent') && !['sage', 'blush', 'cream'].includes(str(fd, 'accent'))) errors.accent = 'رنگ نامعتبر است.';
  if (Object.keys(errors).length) return fail('لطفاً خطاهای فرم را برطرف کنید.', errors);

  const slug = rawSlug || (await uniqueSlug(slugify(name), categoryId));
  const data = {
    name,
    slug,
    parentId: parentId ?? null,
    imageId: imageId ?? null,
    tagline: optStr(fd, 'tagline'),
    description: optStr(fd, 'description'),
    accent: optStr(fd, 'accent'),
    sortOrder: int(fd, 'sortOrder'),
    isActive: bool(fd, 'isActive'),
    metaTitle: optStr(fd, 'metaTitle'),
    metaDescription: optStr(fd, 'metaDescription'),
  };

  if (categoryId) {
    const exists = await db.category.findUnique({ where: { id: categoryId }, select: { id: true } });
    if (!exists) return fail('دسته پیدا نشد.');
    await db.category.update({ where: { id: categoryId }, data });
  } else {
    await db.category.create({ data });
  }
  revalidateCatalog();
  return ok(categoryId ? 'دسته‌بندی به‌روزرسانی شد.' : 'دسته‌بندی ساخته شد.');
}

export async function deleteCategory(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const categoryId = toId(str(fd, 'id'));
  if (!categoryId) return fail('شناسه نامعتبر است.');
  const cat = await db.category.findUnique({
    where: { id: categoryId },
    include: { _count: { select: { children: true, products: true } } },
  });
  if (!cat) return fail('دسته پیدا نشد.');
  if (cat._count.children > 0)
    return fail(`«${cat.name}» ${faN(cat._count.children)} زیردسته دارد؛ ابتدا زیردسته‌ها را حذف یا به دستهٔ دیگری منتقل کنید.`);
  if (cat._count.products > 0)
    return fail(`«${cat.name}» ${faN(cat._count.products)} محصول دارد؛ ابتدا محصولات را به دستهٔ دیگری منتقل کنید.`);
  await db.category.delete({ where: { id: categoryId } });
  revalidateCatalog();
  return ok('دسته‌بندی حذف شد.');
}

export async function toggleCategory(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const categoryId = toId(str(fd, 'id'));
  if (!categoryId) return fail('شناسه نامعتبر است.');
  const cat = await db.category.findUnique({ where: { id: categoryId } });
  if (!cat) return fail('دسته پیدا نشد.');
  await db.category.update({ where: { id: categoryId }, data: { isActive: !cat.isActive } });
  revalidateCatalog();
  return ok(cat.isActive ? 'دسته غیرفعال شد (زیردسته‌ها هم در فروشگاه پنهان می‌شوند).' : 'دسته فعال شد.');
}

/** set the specs attached directly to a category (sub-categories inherit them) */
export async function saveCategorySpecs(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const categoryId = toId(str(fd, 'id'));
  if (!categoryId) return fail('شناسه نامعتبر است.');
  const cat = await db.category.findUnique({ where: { id: categoryId }, select: { id: true, name: true } });
  if (!cat) return fail('دسته پیدا نشد.');
  const specIds = [...new Set(ids(fd, 'specIds').map(String))].map((v) => BigInt(v));
  if (specIds.length && (await db.spec.count({ where: { id: { in: specIds } } })) !== specIds.length)
    return fail('برخی ویژگی‌ها حذف شده‌اند؛ صفحه را تازه کنید.');

  await db.$transaction([
    db.categorySpec.deleteMany({ where: { categoryId: cat.id, specId: { notIn: specIds } } }),
    ...(specIds.length
      ? [db.categorySpec.createMany({ data: specIds.map((specId) => ({ categoryId: cat.id, specId })), skipDuplicates: true })]
      : []),
  ]);
  revalidateCatalog();
  revalidatePath('/admins/specs');
  return ok(specIds.length ? `${faN(specIds.length)} ویژگی به «${cat.name}» متصل است.` : `ویژگی‌های «${cat.name}» برداشته شد.`);
}
