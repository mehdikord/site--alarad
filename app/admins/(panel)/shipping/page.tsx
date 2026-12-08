import type { Metadata } from 'next';
import { Trash2 } from 'lucide-react';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/admin';
import { TourButton } from '@/components/admin/tour/tour-button';
import { AdminPageHeader } from '@/components/admin/ui';
import { ConfirmAction } from '@/components/admin/form';
import { Badge, EmptyRow, Table, Td, Th, THead, Tr, fa } from '@/components/admin/table';
import { ShippingModalButton } from '@/components/admin/sales/shipping-form';
import { toman } from '@/lib/format';
import { deleteShippingAction, saveShippingAction } from './actions';

export const metadata: Metadata = { title: 'روش‌های ارسال' };

export default async function ShippingPage() {
  await requireAdmin();
  const [methods, provinceRows] = await Promise.all([
    db.shippingMethod.findMany({
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      include: { provinces: { include: { province: true } }, _count: { select: { orders: true } } },
    }),
    db.province.findMany({ orderBy: { id: 'asc' }, select: { id: true, name: true } }),
  ]);
  const provinces = provinceRows.map((p) => ({ id: Number(p.id), name: p.name }));

  return (
    <>
      <AdminPageHeader
        title="روش‌های ارسال"
        description="هزینه، ارسال رایگان، زمان تحویل و محدودهٔ استانی هر روش"
        tour="page-header"
        action={
          <>
            <TourButton tour="shipping" />
            <ShippingModalButton tour="new-shipping" save={saveShippingAction} provinces={provinces} />
          </>
        }
      />
      <Table tour="shipping-table">
        <THead>
          <Th>روش</Th>
          <Th>هزینه</Th>
          <Th>ارسال رایگان</Th>
          <Th>زمان تحویل</Th>
          <Th>پوشش</Th>
          <Th>سفارش‌ها</Th>
          <Th>وضعیت</Th>
          <Th className="text-end">عملیات</Th>
        </THead>
        <tbody>
          {methods.length === 0 && <EmptyRow colSpan={8}>روش ارسالی تعریف نشده است.</EmptyRow>}
          {methods.map((m, i) => (
            <Tr key={String(m.id)}>
              <Td>
                <p className="font-medium text-ink-900">{m.title}</p>
                <p className="font-mono text-[0.625rem] text-ink-400" dir="ltr">
                  {m.code}
                </p>
              </Td>
              <Td tour={i === 0 ? 'shipping-row-cost' : undefined} className="whitespace-nowrap">{m.cost ? toman(m.cost) : 'رایگان'}</Td>
              <Td className="whitespace-nowrap text-[0.75rem]">{m.freeShippingThreshold !== null ? `از ${toman(m.freeShippingThreshold)}` : '—'}</Td>
              <Td className="text-[0.75rem] text-ink-500">{m.eta ?? '—'}</Td>
              <Td tour={i === 0 ? 'shipping-row-coverage' : undefined} className="max-w-[16rem] text-[0.6875rem] text-ink-500">
                {m.provinces.length === 0 ? (
                  'سراسر کشور'
                ) : (
                  <span title={m.provinces.map((p) => p.province.name).join('، ')}>
                    {m.provinces.length <= 3 ? m.provinces.map((p) => p.province.name).join('، ') : `${fa(m.provinces.length)} استان`}
                  </span>
                )}
              </Td>
              <Td className="tabular-nums">{fa(m._count.orders)}</Td>
              <Td tour={i === 0 ? 'shipping-row-status' : undefined}>
                <div className="flex flex-wrap gap-1">
                  {m.isActive ? (
                    <Badge dot tone="bg-sage-100 text-sage-700">
                      فعال
                    </Badge>
                  ) : (
                    <Badge dot>غیرفعال</Badge>
                  )}
                  {m.supportsCod && <Badge tone="bg-cream-200 text-ink-600">پرداخت در محل</Badge>}
                </div>
              </Td>
              <Td tour={i === 0 ? 'shipping-row-actions' : undefined} className="text-end">
                <div className="flex justify-end gap-1">
                  <ShippingModalButton
                    save={saveShippingAction}
                    provinces={provinces}
                    values={{
                      id: Number(m.id),
                      code: m.code,
                      title: m.title,
                      description: m.description ?? '',
                      cost: m.cost,
                      freeShippingThreshold: m.freeShippingThreshold ?? '',
                      eta: m.eta ?? '',
                      supportsCod: m.supportsCod,
                      isActive: m.isActive,
                      sortOrder: m.sortOrder,
                      provinces: m.provinces.map((p) => Number(p.provinceId)),
                    }}
                  />
                  <ConfirmAction
                    action={deleteShippingAction}
                    fields={{ id: String(m.id) }}
                    size="icon-sm"
                    title="حذف"
                    confirm={{
                      title: `«${m.title}» حذف شود؟`,
                      message: m._count.orders > 0 ? 'این روش در سفارش‌ها استفاده شده و به‌جای حذف غیرفعال می‌شود.' : 'این عمل قابل بازگشت نیست.',
                    }}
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
