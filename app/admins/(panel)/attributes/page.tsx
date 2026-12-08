import type { Metadata } from 'next';
import { Trash2 } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/admin';
import { TourButton } from '@/components/admin/tour/tour-button';
import { db } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/ui';
import { Badge, EmptyRow, FilterTabs, Table, Td, Th, THead, Tr, fa } from '@/components/admin/table';
import { ConfirmAction } from '@/components/admin/form';
import { ColorModalButton, SizeModalButton, TagModalButton } from '@/components/admin/catalog/attribute-forms';
import { deleteColor, deleteSize, deleteTag, saveColor, saveSize, saveTag } from './actions';

export const metadata: Metadata = { title: 'رنگ، سایز و برچسب' };

type Tab = 'colors' | 'sizes' | 'tags';

function Usage({ n, unit }: { n: number; unit: string }) {
  return n ? <Badge tone="bg-sage-50 text-sage-700">{`${fa(n)} ${unit}`}</Badge> : <span className="text-[0.6875rem] text-ink-300">بدون استفاده</span>;
}

export default async function AttributesPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireAdmin();
  const raw = (await searchParams).tab;
  const tab: Tab = raw === 'sizes' || raw === 'tags' ? raw : 'colors';
  const [colors, sizes, tags] = await Promise.all([
    db.color.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], include: { _count: { select: { variants: true } } } }),
    db.size.findMany({ orderBy: [{ sizeGroup: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }], include: { _count: { select: { variants: true } } } }),
    db.tag.findMany({ orderBy: { id: 'asc' }, include: { _count: { select: { products: true } } } }),
  ]);
  const groups = [...new Set(sizes.map((s) => s.sizeGroup))];

  const create =
    tab === 'colors' ? (
      <ColorModalButton tour="new-color" save={saveColor} />
    ) : tab === 'sizes' ? (
      <SizeModalButton tour="new-size" save={saveSize} groups={groups} defaultGroup={groups[0]} />
    ) : (
      <TagModalButton tour="new-tag" save={saveTag} />
    );

  return (
    <>
      <AdminPageHeader
        title="رنگ، سایز و برچسب"
        description="ویژگی‌هایی که در ساخت تنوع‌های محصول (رنگ × سایز) و فیلترهای فروشگاه استفاده می‌شوند."
        tour="page-header"
        action={
          <>
            <TourButton tour="attributes" />
            {create}
          </>
        }
      />
      <FilterTabs
        tour="attribute-tabs"
        active={tab}
        items={[
          { value: 'colors', label: 'رنگ‌ها', count: colors.length, href: '/admins/attributes' },
          { value: 'sizes', label: 'سایزها', count: sizes.length, href: '/admins/attributes?tab=sizes' },
          { value: 'tags', label: 'برچسب‌ها', count: tags.length, href: '/admins/attributes?tab=tags' },
        ]}
      />

      {tab === 'colors' && (
        <Table tour="colors-table">
          <THead>
            <Th>رنگ</Th>
            <Th>کلید</Th>
            <Th>کد</Th>
            <Th className="text-center">ترتیب</Th>
            <Th>استفاده</Th>
            <Th className="text-end">عملیات</Th>
          </THead>
          <tbody>
            {colors.length === 0 && <EmptyRow colSpan={6}>رنگی تعریف نشده است.</EmptyRow>}
            {colors.map((c, i) => {
              const value = { id: Number(c.id), key: c.key, name: c.name, hex: c.hex, swatch: c.swatch ?? '', sortOrder: c.sortOrder };
              return (
                <Tr key={c.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <span
                        className="size-8 shrink-0 rounded-full border-2 border-white shadow-[0_1px_4px_rgba(58,50,44,.22)]"
                        style={{ backgroundColor: c.hex, backgroundImage: c.swatch ?? undefined }}
                        aria-hidden
                      />
                      <span className="font-medium text-ink-900">{c.name}</span>
                    </div>
                  </Td>
                  <Td>
                    <code className="text-[0.75rem] text-ink-500" dir="ltr">
                      {c.key}
                    </code>
                  </Td>
                  <Td>
                    <code className="text-[0.75rem] text-ink-500" dir="ltr">
                      {c.hex}
                    </code>
                    {c.swatch && <span className="ms-2 text-[0.625rem] text-ink-300">+ گرادیان</span>}
                  </Td>
                  <Td className="text-center tabular-nums">{fa(c.sortOrder)}</Td>
                  <Td tour={i === 0 ? 'color-usage' : undefined}>
                    <Usage n={c._count.variants} unit="تنوع" />
                  </Td>
                  <Td className="text-end">
                    <div className="flex justify-end gap-1">
                      <ColorModalButton value={value} save={saveColor} />
                      <ConfirmAction
                        action={deleteColor}
                        fields={{ id: value.id }}
                        size="icon-sm"
                        title="حذف"
                        confirm={{ title: `رنگ «${c.name}» حذف شود؟`, message: 'رنگ‌هایی که در تنوع محصول استفاده شده‌اند قابل حذف نیستند.' }}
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
      )}

      {tab === 'sizes' && (
        <div className="space-y-5">
          {groups.length === 0 && (
            <Table>
              <tbody>
                <EmptyRow colSpan={1}>سایزی تعریف نشده است.</EmptyRow>
              </tbody>
            </Table>
          )}
          {groups.map((g, gi) => {
            const rows = sizes.filter((s) => s.sizeGroup === g);
            return (
              <Table
                key={g}
                tour={gi === 0 ? 'sizes-table' : undefined}
                toolbar={
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[0.8125rem] font-semibold text-ink-900">گروه</span>
                      <code className="rounded-md bg-cream-200 px-2 py-0.5 text-[0.75rem] text-ink-700" dir="ltr">
                        {g}
                      </code>
                      <span className="text-[0.6875rem] text-ink-400">{fa(rows.length)} سایز</span>
                    </div>
                  </div>
                }
              >
                <THead>
                  <Th>برچسب</Th>
                  <Th>کلید</Th>
                  <Th>راهنما</Th>
                  <Th className="text-center">ترتیب</Th>
                  <Th>استفاده</Th>
                  <Th className="text-end">عملیات</Th>
                </THead>
                <tbody>
                  {rows.map((s) => {
                    const value = { id: Number(s.id), sizeGroup: s.sizeGroup, key: s.key, label: s.label, note: s.note ?? '', sortOrder: s.sortOrder };
                    return (
                      <Tr key={s.id}>
                        <Td className="font-medium text-ink-900">{s.label}</Td>
                        <Td>
                          <code className="text-[0.75rem] text-ink-500" dir="ltr">
                            {s.key}
                          </code>
                        </Td>
                        <Td className="text-[0.75rem] text-ink-500">{s.note || '—'}</Td>
                        <Td className="text-center tabular-nums">{fa(s.sortOrder)}</Td>
                        <Td>
                          <Usage n={s._count.variants} unit="تنوع" />
                        </Td>
                        <Td className="text-end">
                          <div className="flex justify-end gap-1">
                            <SizeModalButton value={value} save={saveSize} groups={groups} />
                            <ConfirmAction
                              action={deleteSize}
                              fields={{ id: value.id }}
                              size="icon-sm"
                              title="حذف"
                              confirm={{ title: `سایز «${s.label}» حذف شود؟`, message: 'سایزهایی که در تنوع محصول استفاده شده‌اند قابل حذف نیستند.' }}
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
            );
          })}
        </div>
      )}

      {tab === 'tags' && (
        <Table tour="tags-table">
          <THead>
            <Th>برچسب</Th>
            <Th>نامک</Th>
            <Th>محصولات</Th>
            <Th className="text-end">عملیات</Th>
          </THead>
          <tbody>
            {tags.length === 0 && <EmptyRow colSpan={4}>برچسبی تعریف نشده است.</EmptyRow>}
            {tags.map((t) => {
              const value = { id: Number(t.id), name: t.name, slug: t.slug };
              return (
                <Tr key={t.id}>
                  <Td className="font-medium text-ink-900">{t.name}</Td>
                  <Td>
                    <code className="text-[0.75rem] text-ink-500" dir="ltr">
                      {t.slug}
                    </code>
                  </Td>
                  <Td>
                    <Usage n={t._count.products} unit="محصول" />
                  </Td>
                  <Td className="text-end">
                    <div className="flex justify-end gap-1">
                      <TagModalButton value={value} save={saveTag} />
                      <ConfirmAction
                        action={deleteTag}
                        fields={{ id: value.id }}
                        size="icon-sm"
                        title="حذف"
                        confirm={{ title: `برچسب «${t.name}» حذف شود؟`, message: 'برچسب از همهٔ محصولات برداشته می‌شود.' }}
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
      )}
    </>
  );
}
