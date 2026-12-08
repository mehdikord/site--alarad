import type { Metadata } from 'next';
import Image from 'next/image';
import { FolderTree, Trash2 } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/admin';
import { TourButton } from '@/components/admin/tour/tour-button';
import { categoryTreeOptions } from '@/lib/admin/catalog/categories';
import { categorySpecMap, specOrder } from '@/lib/admin/catalog/specs';
import { db } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/ui';
import { Badge, EmptyRow, Table, Td, Th, THead, Tr, fa } from '@/components/admin/table';
import { ConfirmAction } from '@/components/admin/form';
import { CategoryModalButton } from '@/components/admin/catalog/category-form';
import { CategorySpecsCell } from '@/components/admin/catalog/category-specs';
import { deleteCategory, saveCategory, saveCategorySpecs, toggleCategory } from './actions';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'دسته‌بندی‌ها' };

export default async function CategoriesPage() {
  await requireAdmin();
  const [options, specMap, specRows] = await Promise.all([
    categoryTreeOptions(),
    categorySpecMap(),
    db.spec.findMany({ orderBy: specOrder, select: { id: true, title: true, type: true, isRequired: true } }),
  ]);
  const specs = specRows.map((s) => ({ id: Number(s.id), title: s.title, type: s.type, isRequired: s.isRequired }));
  const byId = new Map(options.map((o) => [o.id, o]));
  /** spec id → nearest ancestor that attaches it */
  const inheritedOf = (id: number) => {
    const out: Record<number, string> = {};
    let cur = byId.get(id);
    for (let g = 0; cur && cur.parentId !== null && g < 30; g++) {
      cur = byId.get(cur.parentId);
      if (cur) for (const sid of specMap.get(cur.id) ?? []) out[sid] ??= cur.name;
    }
    return out;
  };
  const parentOptions = options.map((o) => ({ id: o.id, parentId: o.parentId, name: o.name, depth: o.depth }));
  // product totals incl. descendants
  const total = (id: number): number =>
    (options.find((o) => o.id === id)?.productCount ?? 0) + options.filter((o) => o.parentId === id).reduce((s, c) => s + total(c.id), 0);

  return (
    <>
      <AdminPageHeader
        title="دسته‌بندی‌ها"
        description="دسته‌بندی‌های تودرتوی فروشگاه؛ محصولات هر زیردسته در دستهٔ والد هم نمایش داده می‌شوند."
        tour="page-header"
        action={
          <>
            <TourButton tour="categories" />
            <CategoryModalButton tour="new-category" variant="create" options={parentOptions} save={saveCategory} />
          </>
        }
      />
      <Table tour="categories-table">
        <THead>
          <Th>نام دسته</Th>
          <Th>نامک</Th>
          <Th className="text-center">محصولات</Th>
          <Th>ویژگی‌ها</Th>
          <Th className="text-center">ترتیب</Th>
          <Th>وضعیت</Th>
          <Th className="text-end">عملیات</Th>
        </THead>
        <tbody>
          {options.length === 0 && <EmptyRow colSpan={7}>هنوز دسته‌ای ساخته نشده است.</EmptyRow>}
          {options.map((c, i) => (
            <Tr key={c.id} className={cn(c.depth === 0 && 'bg-cream-50/50')}>
              <Td>
                <div className="flex items-center gap-2.5" style={{ paddingInlineStart: `${c.depth * 24}px` }}>
                  {c.depth > 0 && <span className="text-ink-200">└</span>}
                  <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-cream-200 text-ink-300">
                    {c.image ? (
                      <Image src={c.image} alt="" fill sizes="40px" className="object-cover" placeholder={c.imageBlur ? 'blur' : 'empty'} blurDataURL={c.imageBlur ?? undefined} />
                    ) : (
                      <FolderTree className="size-4" />
                    )}
                  </span>
                  <div>
                    <p className={cn('text-ink-900', c.depth === 0 && 'font-medium')}>{c.name}</p>
                    {c.childCount > 0 && <p className="text-[0.625rem] text-ink-400">{fa(c.childCount)} زیردسته</p>}
                  </div>
                </div>
              </Td>
              <Td>
                <span className="font-mono text-[0.6875rem] text-ink-400" dir="ltr">
                  {c.slug}
                </span>
              </Td>
              <Td tour={i === 0 ? 'category-products' : undefined} className="text-center tabular-nums">
                {fa(total(c.id))}
                {c.childCount > 0 && c.productCount > 0 && c.productCount !== total(c.id) && <span className="block text-[0.625rem] text-ink-300">({fa(c.productCount)} مستقیم)</span>}
              </Td>
              <Td tour={i === 0 ? 'category-specs' : undefined}>
                <CategorySpecsCell
                  category={{ id: c.id, name: c.name }}
                  specs={specs}
                  own={specMap.get(c.id) ?? []}
                  inherited={inheritedOf(c.id)}
                  save={saveCategorySpecs}
                />
              </Td>
              <Td className="text-center tabular-nums">{fa(c.sortOrder)}</Td>
              <Td tour={i === 0 ? 'category-status' : undefined}>
                <ConfirmAction
                  action={toggleCategory}
                  fields={{ id: c.id }}
                  confirm={false}
                  variant="ghost"
                  size="xs"
                  className="h-auto p-0 hover:bg-transparent"
                >
                  <Badge dot tone={c.isActive ? 'bg-sage-100 text-sage-700' : 'bg-cream-200 text-ink-500'}>{c.isActive ? 'فعال' : 'غیرفعال'}</Badge>
                </ConfirmAction>
              </Td>
              <Td tour={i === 0 ? 'category-actions' : undefined} className="text-end">
                <div className="flex justify-end gap-1">
                  <CategoryModalButton variant="child" parentId={c.id} options={parentOptions} save={saveCategory} />
                  <CategoryModalButton
                    variant="edit"
                    options={parentOptions}
                    save={saveCategory}
                    value={{
                      id: c.id,
                      name: c.name,
                      slug: c.slug,
                      parentId: c.parentId,
                      tagline: c.tagline,
                      description: c.description,
                      accent: c.accent,
                      sortOrder: c.sortOrder,
                      isActive: c.isActive,
                      metaTitle: c.metaTitle,
                      metaDescription: c.metaDescription,
                      image: c.imageId && c.image ? { id: c.imageId, url: c.image, blur: c.imageBlur } : null,
                    }}
                  />
                  <ConfirmAction
                    action={deleteCategory}
                    fields={{ id: c.id }}
                    size="icon-sm"
                    title="حذف"
                    confirm={{ title: `دستهٔ «${c.name}» حذف شود؟`, message: 'فقط دسته‌هایی که زیردسته یا محصول ندارند قابل حذف‌اند.' }}
                  >
                    <Trash2 className="size-3.5" />
                  </ConfirmAction>
                </div>
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
