import type { Metadata } from 'next';
import { ListChecks, Trash2 } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/admin';
import { TourButton } from '@/components/admin/tour/tour-button';
import { db } from '@/lib/db';
import { categoryTreeOptions } from '@/lib/admin/catalog/categories';
import { specOrder } from '@/lib/admin/catalog/specs';
import { AdminPageHeader, EmptyState } from '@/components/admin/ui';
import { Badge, FilterTabs, Table, Td, Th, THead, Tr, fa } from '@/components/admin/table';
import { ConfirmAction } from '@/components/admin/form';
import { SpecModalButton, type SpecFormValue } from '@/components/admin/catalog/spec-form';
import { SPEC_TYPES, SPEC_TYPE_LABEL, type SpecTypeKey } from '@/lib/specs';
import { deleteSpec, saveSpec } from './actions';

export const metadata: Metadata = { title: 'ویژگی‌های محصول' };

const TYPE_TONE: Record<SpecTypeKey, string> = {
  text: 'bg-cream-200 text-ink-600',
  number: 'bg-[#EEF0F6] text-[#4F5A7A]',
  select: 'bg-sage-100 text-sage-700',
  checkbox: 'bg-blush-100 text-blush-500',
};

export default async function SpecsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  await requireAdmin();
  const raw = (await searchParams).type;
  const type = SPEC_TYPES.some((t) => t.value === raw) ? (raw as SpecTypeKey) : null;

  const [specs, categories] = await Promise.all([
    db.spec.findMany({
      orderBy: specOrder,
      include: {
        options: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], include: { _count: { select: { selections: true } } } },
        categories: { select: { categoryId: true } },
        _count: { select: { values: true } },
      },
    }),
    categoryTreeOptions(),
  ]);
  const catOptions = categories.map((c) => ({ id: c.id, parentId: c.parentId, name: c.name, depth: c.depth }));
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const rows = type ? specs.filter((s) => s.type === type) : specs;
  const create = <SpecModalButton tour="new-spec" categories={catOptions} save={saveSpec} />;

  return (
    <>
      <AdminPageHeader
        title="ویژگی‌های محصول"
        description="فیلدهای مشخصات محصول را یک‌بار تعریف کنید، به دسته‌بندی‌ها وصل کنید و در فرم هر محصول مقدار مخصوص همان محصول را وارد کنید. زیردسته‌ها ویژگی‌های دستهٔ والد را به ارث می‌برند."
        tour="page-header"
        action={
          <>
            <TourButton tour="specs" />
            {create}
          </>
        }
      />

      {specs.length === 0 ? (
        <div className="rounded-2xl border border-line-soft bg-white">
          <EmptyState
            icon={<ListChecks className="size-6" strokeWidth={1.6} />}
            title="هنوز ویژگی‌ای تعریف نشده است"
            description="۱) ویژگی بسازید (مثلاً «جنس» متنی، «ضخامت» عددی، «فصل مناسب» انتخابی) ۲) آن را به دسته‌ها وصل کنید ۳) در فرم محصول مقدارش را وارد کنید."
            action={create}
          />
        </div>
      ) : (
        <>
          <FilterTabs
            tour="spec-tabs"
            active={type ?? 'all'}
            items={[
              { value: 'all', label: 'همه', count: specs.length, href: '/admins/specs' },
              ...SPEC_TYPES.map((t) => ({ value: t.value, label: t.label, count: specs.filter((s) => s.type === t.value).length, href: `/admins/specs?type=${t.value}` })),
            ]}
          />
          <Table tour="specs-table">
            <THead>
              <Th>ویژگی</Th>
              <Th>نوع مقدار</Th>
              <Th>گزینه‌ها</Th>
              <Th>دسته‌بندی‌ها</Th>
              <Th>تنظیمات</Th>
              <Th className="text-center">محصولات</Th>
              <Th className="text-end">عملیات</Th>
            </THead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center text-[0.8125rem] text-ink-400">
                    ویژگی‌ای از این نوع وجود ندارد.
                  </td>
                </tr>
              )}
              {rows.map((s, i) => {
                const categoryIds = s.categories.map((c) => Number(c.categoryId));
                const value: SpecFormValue = {
                  id: Number(s.id),
                  title: s.title,
                  description: s.description ?? '',
                  type: s.type,
                  unit: s.unit ?? '',
                  isMultiple: s.isMultiple,
                  isRequired: s.isRequired,
                  isFilterable: s.isFilterable,
                  sortOrder: s.sortOrder,
                  options: s.options.map((o) => ({ id: Number(o.id), value: o.value, usage: o._count.selections })),
                  categoryIds,
                  valueCount: s._count.values,
                };
                return (
                  <Tr key={String(s.id)}>
                    <Td className="max-w-[260px]">
                      <p className="font-medium text-ink-900">{s.title}</p>
                      {s.description && <p className="mt-0.5 line-clamp-2 text-[0.6875rem] leading-5 text-ink-400">{s.description}</p>}
                    </Td>
                    <Td tour={i === 0 ? 'spec-row-type' : undefined}>
                      <Badge tone={TYPE_TONE[s.type]}>{SPEC_TYPE_LABEL[s.type]}</Badge>
                      {s.type === 'number' && s.unit && <p className="mt-1 text-[0.625rem] text-ink-400">واحد: {s.unit}</p>}
                      {s.type === 'select' && <p className="mt-1 text-[0.625rem] text-ink-400">{s.isMultiple ? 'چندانتخابی' : 'تک‌انتخابی'}</p>}
                    </Td>
                    <Td className="max-w-[240px]">
                      {s.type === 'select' ? (
                        <div className="flex flex-wrap gap-1">
                          {s.options.slice(0, 5).map((o) => (
                            <span key={String(o.id)} className="rounded-md border border-line-soft bg-cream-50 px-1.5 py-0.5 text-[0.6875rem] text-ink-600">
                              {o.value}
                            </span>
                          ))}
                          {s.options.length > 5 && <span className="px-1 text-[0.6875rem] text-ink-400">+{fa(s.options.length - 5)}</span>}
                        </div>
                      ) : (
                        <span className="text-ink-300">—</span>
                      )}
                    </Td>
                    <Td tour={i === 0 ? 'spec-row-categories' : undefined} className="max-w-[240px]">
                      {categoryIds.length ? (
                        <div className="flex flex-wrap gap-1">
                          {categoryIds.slice(0, 4).map((id) => (
                            <span key={id} className="rounded-full bg-cream-200/80 px-2 py-0.5 text-[0.6875rem] text-ink-600">
                              {catName.get(id) ?? '—'}
                            </span>
                          ))}
                          {categoryIds.length > 4 && <span className="px-1 text-[0.6875rem] text-ink-400">+{fa(categoryIds.length - 4)}</span>}
                        </div>
                      ) : (
                        <span className="text-[0.6875rem] text-blush-500">به دسته‌ای وصل نیست</span>
                      )}
                    </Td>
                    <Td tour={i === 0 ? 'spec-row-settings' : undefined}>
                      <div className="flex flex-wrap gap-1">
                        {s.isRequired && <Badge tone="bg-blush-100 text-blush-500">اجباری</Badge>}
                        {s.isFilterable && <Badge tone="bg-sage-100 text-sage-700">فیلتر</Badge>}
                        {!s.isRequired && !s.isFilterable && <span className="text-ink-300">—</span>}
                      </div>
                    </Td>
                    <Td tour={i === 0 ? 'spec-row-products' : undefined} className="text-center tabular-nums">{s._count.values ? fa(s._count.values) : <span className="text-ink-300">۰</span>}</Td>
                    <Td className="text-end">
                      <div className="flex justify-end gap-1">
                        <SpecModalButton value={value} categories={catOptions} save={saveSpec} />
                        <ConfirmAction
                          action={deleteSpec}
                          fields={{ id: Number(s.id) }}
                          size="icon-sm"
                          title="حذف"
                          confirm={{
                            title: `ویژگی «${s.title}» حذف شود؟`,
                            message: s._count.values
                              ? `مقدار این ویژگی در ${fa(s._count.values)} محصول هم پاک می‌شود و از همهٔ دسته‌ها جدا می‌گردد. این کار برگشت‌پذیر نیست.`
                              : 'ویژگی از همهٔ دسته‌ها جدا و حذف می‌شود.',
                          }}
                        >
                          <Trash2 className="size-3.5" />
                        </ConfirmAction>
                      </div>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        </>
      )}
    </>
  );
}
