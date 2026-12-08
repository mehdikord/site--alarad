import type { Metadata } from 'next';
import { Trash2 } from 'lucide-react';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/admin';
import { TourButton } from '@/components/admin/tour/tour-button';
import { AdminPageHeader } from '@/components/admin/ui';
import { ConfirmAction } from '@/components/admin/form';
import { Badge, EmptyRow, SearchBar, Table, Td, Th, THead, Tr, fa } from '@/components/admin/table';
import { CouponModalButton } from '@/components/admin/sales/coupon-form';
import { toman } from '@/lib/format';
import { fDate, fDateTime, one, type SP } from '@/lib/admin/sales/shared';
import { deleteCouponAction, saveCouponAction } from './actions';

export const metadata: Metadata = { title: 'کدهای تخفیف' };

export default async function CouponsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const q = one((await searchParams).q).trim().slice(0, 100);
  const coupons = await db.coupon.findMany({
    where: q ? { OR: [{ code: { contains: q.toUpperCase() } }, { title: { contains: q } }] } : {},
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: {
      usages: {
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: { order: { select: { id: true, code: true } }, user: { select: { name: true, phone: true } } },
      },
    },
  });
  const now = new Date();
  const stateOf = (c: (typeof coupons)[number]) => {
    if (!c.isActive) return { label: 'غیرفعال', tone: 'bg-cream-300 text-ink-500' };
    if (c.expiresAt && c.expiresAt < now) return { label: 'منقضی', tone: 'bg-blush-100 text-blush-500' };
    if (c.startsAt && c.startsAt > now) return { label: 'زمان‌بندی‌شده', tone: 'bg-cream-200 text-ink-600' };
    if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return { label: 'تمام‌شده', tone: 'bg-blush-100 text-blush-500' };
    return { label: 'فعال', tone: 'bg-sage-100 text-sage-700' };
  };

  return (
    <>
      <AdminPageHeader
        title="کدهای تخفیف"
        description="کدهای درصدی و مبلغ ثابت با محدودیت زمان و تعداد استفاده"
        tour="page-header"
        action={
          <>
            <TourButton tour="coupons" />
            <CouponModalButton tour="new-coupon" save={saveCouponAction} />
          </>
        }
      />
      <Table tour="coupons-table" toolbar={<SearchBar tour="coupon-search" action="/admins/coupons" defaultValue={q} placeholder="کد یا عنوان…" />}>
        <THead>
          <Th>کد</Th>
          <Th>تخفیف</Th>
          <Th>شرایط</Th>
          <Th>استفاده</Th>
          <Th>اعتبار</Th>
          <Th>وضعیت</Th>
          <Th className="text-end">عملیات</Th>
        </THead>
        <tbody>
          {coupons.length === 0 && <EmptyRow colSpan={7}>{q ? 'کدی با این جست‌وجو پیدا نشد.' : 'کد تخفیفی ثبت نشده است.'}</EmptyRow>}
          {coupons.map((c, i) => {
            const st = stateOf(c);
            return (
              <Tr key={String(c.id)}>
                <Td>
                  <p className="font-mono text-[0.75rem] font-semibold text-ink-900" dir="ltr">
                    {c.code}
                  </p>
                  <p className="text-[0.6875rem] text-ink-500">{c.title}</p>
                </Td>
                <Td className="whitespace-nowrap">
                  {c.type === 'percent' ? `${fa(c.value)}٪` : toman(c.value)}
                  {c.maxDiscount ? <p className="text-[0.625rem] text-ink-400">سقف {toman(c.maxDiscount)}</p> : null}
                </Td>
                <Td className="text-[0.6875rem] text-ink-500">
                  {c.minOrderAmount ? `حداقل ${toman(c.minOrderAmount)}` : 'بدون حداقل'}
                  {c.perUserLimit ? <p>هر مشتری {fa(c.perUserLimit)} بار</p> : null}
                </Td>
                <Td className="tabular-nums">
                  {fa(c.usedCount)}
                  {c.usageLimit !== null ? <span className="text-ink-400"> / {fa(c.usageLimit)}</span> : ''}
                </Td>
                <Td className="text-[0.6875rem] text-ink-500">
                  {c.startsAt ? `از ${fDate(c.startsAt)}` : 'از اکنون'}
                  <p>{c.expiresAt ? `تا ${fDate(c.expiresAt)}` : 'بدون انقضا'}</p>
                </Td>
                <Td tour={i === 0 ? 'coupon-state' : undefined}>
                  <Badge dot tone={st.tone}>
                    {st.label}
                  </Badge>
                </Td>
                <Td tour={i === 0 ? 'coupon-actions' : undefined} className="text-end">
                  <div className="flex justify-end gap-1">
                    <CouponModalButton
                      save={saveCouponAction}
                      values={{
                        id: Number(c.id),
                        code: c.code,
                        title: c.title,
                        type: c.type,
                        value: c.value,
                        maxDiscount: c.maxDiscount ?? '',
                        minOrderAmount: c.minOrderAmount ?? '',
                        usageLimit: c.usageLimit ?? '',
                        perUserLimit: c.perUserLimit ?? '',
                        startsAt: c.startsAt?.toISOString() ?? '',
                        expiresAt: c.expiresAt?.toISOString() ?? '',
                        isActive: c.isActive,
                      }}
                      usages={c.usages.map((u) => ({
                        id: String(u.id),
                        orderId: String(u.order.id),
                        orderCode: u.order.code,
                        customer: u.user ? u.user.name || u.user.phone : 'مهمان',
                        amount: toman(u.amount),
                        at: fDateTime(u.createdAt),
                      }))}
                    />
                    <ConfirmAction
                      action={deleteCouponAction}
                      fields={{ id: String(c.id) }}
                      size="icon-sm"
                      title="حذف"
                      confirm={{
                        title: `کد ${c.code} حذف شود؟`,
                        message: c.usedCount > 0 ? 'این کد سابقهٔ استفاده دارد و به‌جای حذف غیرفعال می‌شود.' : 'این عمل قابل بازگشت نیست.',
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
  );
}
