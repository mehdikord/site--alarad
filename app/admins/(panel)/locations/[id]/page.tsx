import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Trash2 } from 'lucide-react';
import { db, toId } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/admin';
import { AdminPageHeader } from '@/components/admin/ui';
import { ConfirmAction } from '@/components/admin/form';
import { EmptyRow, Table, Td, Th, THead, Tr, fa } from '@/components/admin/table';
import { NameModalButton } from '@/components/admin/system/name-modal';
import { deleteCityAction, deleteProvinceAction, saveCityAction, saveProvinceAction } from '../actions';

export const metadata: Metadata = { title: 'شهرهای استان' };

export default async function ProvinceCitiesPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const pid = toId((await params).id);
  if (!pid) notFound();
  const province = await db.province.findUnique({
    where: { id: pid },
    include: { cities: { orderBy: { name: 'asc' }, include: { _count: { select: { addresses: true, orders: true } } } } },
  });
  if (!province) notFound();
  const provinceId = String(province.id);

  return (
    <>
      <Link href="/admins/locations" className="mb-3 inline-flex items-center gap-1 text-[0.75rem] text-ink-500 hover:text-sage-700">
        <ArrowRight className="size-3.5" />
        همهٔ استان‌ها
      </Link>
      <AdminPageHeader
        title={`استان ${province.name}`}
        description={`${fa(province.cities.length)} شهر`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <NameModalButton action={saveProvinceAction} value={{ id: provinceId, name: province.name }} createLabel="" title="ویرایش نام استان" fieldLabel="نام استان" />
            <ConfirmAction
              action={deleteProvinceAction}
              fields={{ id: provinceId }}
              size="sm"
              variant="danger"
              confirm={{ title: `استان ${province.name} حذف شود؟`, message: 'همهٔ شهرهای این استان هم حذف می‌شوند. استانی که در نشانی یا سفارش استفاده شده قابل حذف نیست.' }}
            >
              <Trash2 className="size-3.5" />
              حذف استان
            </ConfirmAction>
            <NameModalButton action={saveCityAction} hidden={{ provinceId }} createLabel="شهر جدید" title={`شهر جدید در ${province.name}`} fieldLabel="نام شهر" />
          </div>
        }
      />
      <Table>
        <THead>
          <Th>شهر</Th>
          <Th>نشانی‌ها</Th>
          <Th>سفارش‌ها</Th>
          <Th className="text-end">عملیات</Th>
        </THead>
        <tbody>
          {province.cities.length === 0 && <EmptyRow colSpan={4}>شهری ثبت نشده است.</EmptyRow>}
          {province.cities.map((c) => {
            const used = c._count.addresses + c._count.orders;
            return (
              <Tr key={String(c.id)}>
                <Td className="font-medium text-ink-900">{c.name}</Td>
                <Td className="tabular-nums text-ink-500">{fa(c._count.addresses)}</Td>
                <Td className="tabular-nums text-ink-500">{fa(c._count.orders)}</Td>
                <Td className="text-end">
                  <div className="flex justify-end gap-1">
                    <NameModalButton action={saveCityAction} value={{ id: String(c.id), name: c.name }} hidden={{ provinceId }} createLabel="" title="ویرایش نام شهر" fieldLabel="نام شهر" />
                    {used === 0 && (
                      <ConfirmAction action={deleteCityAction} fields={{ id: String(c.id) }} size="icon-sm" title="حذف" confirm={{ title: `شهر «${c.name}» حذف شود؟`, message: 'این عمل قابل بازگشت نیست.' }}>
                        <Trash2 className="size-3.5" />
                      </ConfirmAction>
                    )}
                  </div>
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}
