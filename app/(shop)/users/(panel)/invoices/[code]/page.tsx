import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { getUser } from '@/lib/auth/user';
import { userInvoice } from '@/lib/services/account';
import { getSettings } from '@/lib/settings';
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS } from '@/lib/order-meta';
import { dateTime, money, num, toman } from '@/lib/format';
import { PrintButton } from '@/components/users/print-button';

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  return { title: `فاکتور ${decodeURIComponent((await params).code)}` };
}

export default async function UsersInvoicePage({ params }: { params: Promise<{ code: string }> }) {
  const user = await getUser();
  if (!user) redirect('/users/login?expired=1');
  const code = decodeURIComponent((await params).code);
  const [inv, settings] = await Promise.all([userInvoice(user.id, code), getSettings()]);
  if (!inv) notFound();

  return (
    <>
      {/* print only the sheet — not the site chrome */}
      <style>{`@media print {
        body * { visibility: hidden !important; }
        #invoice, #invoice * { visibility: visible !important; }
        #invoice { position: absolute; inset: 0 0 auto 0; margin: 0; box-shadow: none !important; border: 0 !important; border-radius: 0 !important; }
        @page { size: A4; margin: 12mm; }
      }`}</style>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/users/orders/${encodeURIComponent(inv.code)}`} className="inline-flex items-center gap-1.5 text-[0.8125rem] text-ink-500 hover:text-ink-900">
          <ArrowRight className="size-4" strokeWidth={1.7} />
          جزئیات سفارش
        </Link>
        <PrintButton />
      </div>

      <article id="invoice" className="overflow-hidden rounded-[22px] border border-line-soft bg-white text-[0.8125rem] text-ink-800 shadow-soft">
        <header className="flex flex-wrap items-start justify-between gap-4 bg-cream-100/70 px-5 py-5 sm:px-8 sm:py-6">
          <div>
            <p className="text-[1.25rem] font-semibold text-ink-900">{settings.storeName}</p>
            {settings.storeAddress && <p className="mt-1 max-w-[42ch] text-[0.75rem] leading-relaxed text-ink-500">{settings.storeAddress}</p>}
            {settings.storePhone && (
              <p className="text-[0.75rem] text-ink-500" dir="ltr" style={{ textAlign: 'right' }}>
                {settings.storePhone}
              </p>
            )}
          </div>
          <div className="text-end">
            <p className="text-[1rem] font-semibold text-ink-900">فاکتور فروش</p>
            <p className="mt-1 font-medium" dir="ltr">
              {inv.code}
            </p>
            <p className="text-[0.75rem] text-ink-500">{dateTime(inv.createdAt)}</p>
          </div>
        </header>

        <section className="grid gap-4 border-b border-line-soft px-5 py-5 sm:grid-cols-2 sm:px-8">
          <div>
            <p className="mb-1 text-[0.6875rem] text-ink-400">خریدار</p>
            <p className="font-medium text-ink-900">{inv.receiver.name}</p>
            <p dir="ltr" style={{ textAlign: 'right' }}>
              {inv.receiver.phone}
            </p>
          </div>
          <div>
            <p className="mb-1 text-[0.6875rem] text-ink-400">نشانی</p>
            <p className="leading-7">
              {inv.receiver.address}، کد پستی <span dir="ltr">{inv.receiver.postalCode}</span>
            </p>
          </div>
        </section>

        <div className="overflow-x-auto px-5 sm:px-8">
          <table className="w-full min-w-[560px] text-[0.75rem]">
            <thead>
              <tr className="border-b border-line text-ink-400">
                <th className="py-3 text-start font-medium">ردیف</th>
                <th className="py-3 text-start font-medium">شرح کالا</th>
                <th className="py-3 text-center font-medium">تعداد</th>
                <th className="py-3 text-end font-medium">فی (تومان)</th>
                <th className="py-3 text-end font-medium">جمع (تومان)</th>
              </tr>
            </thead>
            <tbody>
              {inv.items.map((it, i) => (
                <tr key={it.id} className="border-b border-line-soft align-top">
                  <td className="py-3 fa-num">{num(i + 1)}</td>
                  <td className="py-3">
                    <span className="text-ink-900">{it.name}</span>
                    {it.variant && <span className="block text-ink-400">{it.variant}</span>}
                    {it.sku && (
                      <span className="block text-[0.6875rem] text-ink-300" dir="ltr" style={{ textAlign: 'right' }}>
                        {it.sku}
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-center fa-num">{num(it.quantity)}</td>
                  <td className="py-3 text-end fa-num">{money(it.unitPrice)}</td>
                  <td className="py-3 text-end fa-num">{money(it.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col-reverse gap-6 px-5 py-6 sm:flex-row sm:items-start sm:justify-between sm:px-8">
          <div className="space-y-1 text-[0.75rem] text-ink-500">
            <p>
              روش پرداخت: {PAYMENT_METHOD_LABEL[inv.paymentMethod]}، {PAYMENT_STATUS[inv.paymentStatus].label}
            </p>
            {inv.paidAt && <p>تاریخ پرداخت: {dateTime(inv.paidAt)}</p>}
            {inv.refId && (
              <p>
                کد پیگیری بانکی: <span dir="ltr">{inv.refId}</span>
              </p>
            )}
            {inv.shippingTitle && <p>روش ارسال: {inv.shippingTitle}</p>}
          </div>
          <dl className="w-full space-y-2 sm:max-w-xs">
            <Line label="جمع کالاها" value={toman(inv.totals.subtotal)} />
            {inv.totals.discount > 0 && <Line label={`تخفیف${inv.couponCode ? ` (${inv.couponCode})` : ''}`} value={`− ${toman(inv.totals.discount)}`} />}
            <Line label="هزینهٔ ارسال" value={inv.totals.shipping ? toman(inv.totals.shipping) : 'رایگان'} />
            <Line label="مالیات بر ارزش افزوده" value={toman(inv.totals.tax)} />
            <div className="flex justify-between border-t border-line pt-2.5 text-[0.9375rem] font-semibold text-ink-900">
              <dt>مبلغ کل</dt>
              <dd className="fa-num">{toman(inv.totals.total)}</dd>
            </div>
          </dl>
        </div>

        <p className="border-t border-dashed border-line px-5 py-4 text-center text-[0.6875rem] text-ink-400 sm:px-8">از خرید شما سپاسگزاریم — {settings.storeName}</p>
      </article>
    </>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-ink-600">
      <dt>{label}</dt>
      <dd className="text-ink-900 fa-num">{value}</dd>
    </div>
  );
}
