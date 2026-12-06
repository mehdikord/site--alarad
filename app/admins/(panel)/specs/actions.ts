'use server';

import { revalidatePath } from 'next/cache';
import { db, toId } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/admin';
import { fail, ok, type ActionState } from '@/lib/admin/action';
import { bool, ids, int, optStr, str } from '@/lib/admin/form-data';
import { SPEC_TYPE_LABEL, type SpecTypeKey } from '@/lib/specs';

const faN = (n: number) => new Intl.NumberFormat('fa-IR').format(n);
const TYPES = Object.keys(SPEC_TYPE_LABEL) as SpecTypeKey[];
const norm = (s: string) => s.replace(/\s+/g, ' ').replace(/[ىي]/g, 'ی').replace(/ك/g, 'ک').trim();

function revalidateSpecs() {
  revalidatePath('/admins/specs');
  revalidatePath('/admins/categories');
  revalidatePath('/', 'layout'); // product pages & shop filters show specs
}

export async function saveSpec(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const specId = toId(str(fd, 'id'));
  const title = norm(str(fd, 'title'));
  const description = optStr(fd, 'description');
  const type = str(fd, 'type') as SpecTypeKey;
  const unit = type === 'number' ? optStr(fd, 'unit') : null;
  const isMultiple = type === 'select' ? bool(fd, 'isMultiple') : true;
  const isFilterable = type === 'select' || type === 'checkbox' ? bool(fd, 'isFilterable') : false;

  // options arrive as parallel lists (row order = display order)
  const optionIds = fd.getAll('optionId').map((v) => String(v));
  const optionValues = fd.getAll('optionValue').map((v) => norm(String(v)));
  const options = optionValues
    .map((value, i) => ({ id: toId(optionIds[i] ?? ''), value }))
    .filter((o) => o.value !== '');

  const errors: Record<string, string> = {};
  if (title.length < 1) errors.title = 'عنوان ویژگی را وارد کنید.';
  else if (title.length > 255) errors.title = 'عنوان حداکثر ۲۵۵ نویسه است.';
  if (description && description.length > 1000) errors.description = 'توضیحات حداکثر ۱۰۰۰ نویسه است.';
  if (!TYPES.includes(type)) errors.type = 'نوع مقدار را انتخاب کنید.';
  if (unit && unit.length > 50) errors.unit = 'واحد حداکثر ۵۰ نویسه است.';
  if (type === 'select') {
    if (options.length === 0) errors.options = 'برای ویژگی انتخابی دست‌کم یک گزینه تعریف کنید.';
    if (options.length > 200) errors.options = 'حداکثر ۲۰۰ گزینه مجاز است.';
    if (options.some((o) => o.value.length > 255)) errors.options = 'متن هر گزینه حداکثر ۲۵۵ نویسه است.';
    const seen = new Set<string>();
    for (const o of options) {
      const k = o.value.toLowerCase();
      if (seen.has(k)) errors.options = `گزینهٔ «${o.value}» تکراری است.`;
      seen.add(k);
    }
  }
  const titleClash = title ? await db.spec.findFirst({ where: { title }, select: { id: true } }) : null;
  if (titleClash && titleClash.id !== specId) errors.title = 'ویژگی دیگری با همین عنوان وجود دارد.';

  const categoryIds = ids(fd, 'categoryIds');
  if (categoryIds.length && (await db.category.count({ where: { id: { in: categoryIds } } })) !== new Set(categoryIds.map(String)).size)
    errors.categoryIds = 'برخی دسته‌ها پیدا نشدند؛ صفحه را تازه کنید.';

  const existing = specId
    ? await db.spec.findUnique({ where: { id: specId }, include: { options: true, _count: { select: { values: true } } } })
    : null;
  if (specId && !existing) return fail('ویژگی پیدا نشد.');

  if (existing && !errors.type && existing.type !== type && existing._count.values > 0)
    errors.type = `این ویژگی برای ${faN(existing._count.values)} محصول مقدار دارد؛ تغییر نوع مقدار ممکن نیست. یک ویژگی جدید بسازید یا ابتدا مقدارها را پاک کنید.`;
  if (existing && type === 'select') {
    const own = new Set(existing.options.map((o) => o.id));
    if (options.some((o) => o.id && !own.has(o.id))) errors.options = 'گزینه‌ها تغییر کرده‌اند؛ صفحه را تازه کنید.';
    if (!isMultiple && existing.isMultiple) {
      const rows = await db.productSpecValue.findMany({ where: { specId: existing.id }, select: { _count: { select: { options: true } } } });
      const many = rows.filter((r) => r._count.options > 1).length;
      if (many) errors.isMultiple = `${faN(many)} محصول بیش از یک گزینه برای این ویژگی دارند؛ ابتدا آن‌ها را ویرایش کنید.`;
    }
  }
  if (Object.keys(errors).length) return fail('لطفاً خطاهای فرم را برطرف کنید.', errors);

  const data = {
    title,
    description,
    type,
    unit,
    isMultiple,
    isRequired: bool(fd, 'isRequired'),
    isFilterable,
    sortOrder: int(fd, 'sortOrder'),
  };

  await db.$transaction(async (tx) => {
    const spec = existing ? await tx.spec.update({ where: { id: existing.id }, data }) : await tx.spec.create({ data });

    // options — keep ids (product selections survive renames), drop the removed ones
    if (type === 'select') {
      const keep = options.filter((o) => o.id).map((o) => o.id!);
      await tx.specOption.deleteMany({ where: { specId: spec.id, id: { notIn: keep } } });
      for (const [i, o] of options.entries()) {
        if (o.id) await tx.specOption.update({ where: { id: o.id }, data: { value: o.value, sortOrder: i } });
        else await tx.specOption.create({ data: { specId: spec.id, value: o.value, sortOrder: i } });
      }
    } else {
      await tx.specOption.deleteMany({ where: { specId: spec.id } });
    }

    // categories
    await tx.categorySpec.deleteMany({ where: { specId: spec.id, categoryId: { notIn: categoryIds } } });
    if (categoryIds.length)
      await tx.categorySpec.createMany({ data: categoryIds.map((categoryId) => ({ categoryId, specId: spec.id })), skipDuplicates: true });
  });

  revalidateSpecs();
  return ok(existing ? `ویژگی «${title}» ذخیره شد.` : `ویژگی «${title}» ساخته شد.`);
}

export async function deleteSpec(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const specId = toId(str(fd, 'id'));
  if (!specId) return fail('شناسه نامعتبر است.');
  const spec = await db.spec.findUnique({ where: { id: specId }, select: { id: true, title: true } });
  if (!spec) return fail('ویژگی پیدا نشد.');
  await db.spec.delete({ where: { id: spec.id } }); // cascades: options, category links, product values
  revalidateSpecs();
  return ok(`ویژگی «${spec.title}» و مقدارهای آن در محصولات حذف شد.`);
}
