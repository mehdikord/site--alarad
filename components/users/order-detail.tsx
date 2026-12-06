'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Copy, ExternalLink, MapPin, ReceiptText, RotateCcw, Truck, XCircle } from 'lucide-react';
import { api, useCart, useUi } from '@/lib/store';
import { GATEWAY_LABEL, ORDER_STATUS, PAYMENT_METHOD_LABEL, PAYMENT_STATUS, SHIPMENT_STATUS } from '@/lib/order-meta';
import { date, dateTime, num, toman } from '@/lib/format';
import type { CartItem, OrderView } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { OrderProgress, StatusPill } from '@/components/users/order-bits';

export function OrderDetail({ order }: { order: OrderView }) {
  const notify = useUi((s) => s.notify);
  const addToCart = useCart((s) => s.add);
  const router = useRouter();
  const [copied, setCopied] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<'pay' | 'cancel' | 'reorder' | null>(null);

  const ended = order.status === 'cancelled' || order.status === 'returned';
  const shipment = order.shipments.find((s) => s.trackingCode) ?? order.shipments[0];
  const hasInvoice = order.paymentStatus === 'paid' || order.paymentStatus === 'refunded';

  const copy = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text).catch(() => null);
    setCopied(text);
    notify(`${label} کپی شد.`, 'success');
    setTimeout(() => setCopied(null), 1800);
  };

  const pay = async () => {
    setBusy('pay');
    const res = await api<{ redirectUrl?: string }>(`/api/orders/${encodeURIComponent(order.code)}/pay`, {});
    if (res.ok && res.redirectUrl) {
      window.location.href = res.redirectUrl;
      return;
    }
    setBusy(null);
    notify(res.message ?? 'اتصال به درگاه انجام نشد؛ دوباره تلاش کنید.', 'error');
  };

  const cancel = async () => {
    if (!window.confirm('این سفارش لغو شود؟ این کار برگشت‌پذیر نیست.')) return;
    setBusy('cancel');
    const res = await api(`/api/orders/${encodeURIComponent(order.code)}/cancel`, {});
    setBusy(null);
    notify(res.message ?? (res.ok ? 'سفارش لغو شد.' : 'لغو سفارش انجام نشد.'), res.ok ? 'success' : 'error');
    router.refresh();
  };

  const reorder = async () => {
    setBusy('reorder');
    const res = await api<{ lines?: Omit<CartItem, 'key'>[] }>(`/api/account/orders/${encodeURIComponent(order.code)}/reorder`, {});
    setBusy(null);
    if (!res.ok || !res.lines) {
      notify(res.message ?? 'افزودن به سبد انجام نشد.', 'error');
      return;
    }
    res.lines.forEach((l) => addToCart(l));
    notify(res.message ?? 'به سبد خرید اضافه شد.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* heading */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[0.75rem] text-ink-400">سفارش ثبت‌شده در {date(order.createdAt)}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="text-[1.375rem] font-semibold text-ink-900 sm:text-h1" dir="ltr">
              {order.code}
            </h1>
            <button
              onClick={() => copy(order.code, 'شمارهٔ سفارش')}
              aria-label="کپی شمارهٔ سفارش"
              className="flex size-8 items-center justify-center rounded-full bg-cream-200 text-ink-500 transition-colors hover:text-sage-700"
            >
              {copied === order.code ? <Check className="size-3.5 text-sage-600" strokeWidth={2.6} /> : <Copy className="size-3.5" strokeWidth={1.8} />}
            </button>
            <StatusPill status={order.status} />
            {order.status !== 'cancelled' && (
              <span className={cn('rounded-full px-2.5 py-0.5 text-[0.6875rem] font-medium', PAYMENT_STATUS[order.paymentStatus].tone)}>
                {order.paymentMethod === 'cod' && order.paymentStatus === 'unpaid' ? 'پرداخت در محل' : PAYMENT_STATUS[order.paymentStatus].label}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {hasInvoice && (
            <Link
              href={`/users/invoices/${encodeURIComponent(order.code)}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-4 text-[0.8125rem] text-ink-800 transition-colors hover:border-sage-400"
            >
              <ReceiptText className="size-4 text-sage-600" strokeWidth={1.7} />
              فاکتور
            </Link>
          )}
          {order.status !== 'pending' && (
            <Button size="md" variant="outline" className="h-10 bg-white" onClick={reorder} loading={busy === 'reorder'}>
              <RotateCcw className="size-4" strokeWidth={1.7} />
              خرید دوباره
            </Button>
          )}
        </div>
      </header>

      {/* unpaid */}
      {(order.canPay || order.canCancel) && (
        <div className="flex flex-col gap-3 rounded-[22px] border border-blush-200 bg-blush-100/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <p className="text-[0.875rem] font-medium text-ink-900">پرداخت این سفارش هنوز انجام نشده است</p>
            <p className="mt-0.5 text-[0.75rem] leading-relaxed text-ink-500">سفارش پس از پرداخت آماده و ارسال می‌شود؛ سفارش‌های پرداخت‌نشده پس از مدتی خودکار لغو می‌شوند.</p>
          </div>
          <div className="flex shrink-0 gap-2">
            {order.canPay && (
              <Button size="md" onClick={pay} loading={busy === 'pay'}>
                پرداخت {toman(order.totals.total)}
              </Button>
            )}
            {order.canCancel && (
              <Button size="md" variant="ghost" onClick={cancel} loading={busy === 'cancel'}>
                لغو سفارش
              </Button>
            )}
          </div>
        </div>
      )}

      {/* tracking */}
      <section className="rounded-[22px] border border-line-soft bg-white p-4 sm:p-6">
        {ended ? (
          <p className="flex items-center gap-2 text-[0.875rem] text-ink-600">
            <XCircle className="size-5 text-blush-500" strokeWidth={1.7} />
            {order.status === 'cancelled' ? 'این سفارش لغو شده است.' : 'این سفارش مرجوع شده است.'}
          </p>
        ) : (
          <div className="sm:px-6">
            <OrderProgress status={order.status} />
          </div>
        )}

        {shipment && (
          <div className="mt-5 flex flex-col gap-3 rounded-[16px] bg-sage-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-sage-700">
                <Truck className="size-4" strokeWidth={1.7} />
              </span>
              <div className="text-[0.8125rem]">
                <p className="flex flex-wrap items-center gap-2 font-medium text-ink-900">
                  {shipment.carrier ?? order.shipping.title}
                  <span className={cn('rounded-full px-2 py-0.5 text-[0.625rem] font-normal', SHIPMENT_STATUS[shipment.status].tone)}>{SHIPMENT_STATUS[shipment.status].label}</span>
                </p>
                {shipment.trackingCode ? (
                  <p className="mt-1 text-ink-600">
                    کد رهگیری: <span dir="ltr" className="font-semibold text-ink-900">{shipment.trackingCode}</span>
                  </p>
                ) : (
                  <p className="mt-1 text-ink-400">کد رهگیری پس از تحویل بسته به پست ثبت می‌شود.</p>
                )}
                {shipment.shippedAt && <p className="mt-0.5 text-[0.6875rem] text-ink-400">ارسال: {dateTime(shipment.shippedAt)}</p>}
              </div>
            </div>
            <div className="flex gap-2">
              {shipment.trackingCode && (
                <button
                  onClick={() => copy(shipment.trackingCode!, 'کد رهگیری')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[0.75rem] text-sage-700 ring-1 ring-sage-200"
                >
                  <Copy className="size-3.5" strokeWidth={1.8} />
                  کپی کد
                </button>
              )}
              {shipment.trackingUrl && (
                <a
                  href={shipment.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink-900 px-3.5 text-[0.75rem] text-cream-50"
                >
                  <ExternalLink className="size-3.5" strokeWidth={1.8} />
                  رهگیری در سایت پست
                </a>
              )}
            </div>
          </div>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* items */}
        <section className="rounded-[22px] border border-line-soft bg-white">
          <h2 className="border-b border-line-soft px-4 py-3.5 text-[0.9375rem] font-semibold text-ink-900 sm:px-5">
            کالاها <span className="text-[0.75rem] font-normal text-ink-400">({num(order.totals.itemCount)} عدد)</span>
          </h2>
          <ul className="divide-y divide-line-soft">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3.5 px-4 py-3.5 sm:px-5">
                <Link
                  href={i.productSlug ? `/product/${i.productSlug}` : '#'}
                  className="size-16 shrink-0 overflow-hidden rounded-[12px] bg-cream-200"
                  aria-label={i.name}
                >
                  {i.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={i.image} alt="" loading="lazy" className="size-full object-cover" />
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[0.8125rem] font-medium leading-relaxed text-ink-900">{i.name}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[0.6875rem] text-ink-400">
                    {i.colorHex && <span className="size-2.5 rounded-full ring-1 ring-black/10" style={{ background: i.colorHex }} aria-hidden />}
                    {[i.colorName, i.sizeLabel && `سایز ${i.sizeLabel}`].filter(Boolean).join('، ')}
                    <span>{num(i.quantity)} عدد</span>
                  </p>
                  {order.status === 'delivered' && i.productId && (
                    <Link href={`/users/reviews?product=${i.productId}`} className="mt-1 inline-block text-[0.6875rem] text-sage-700 underline decoration-sage-300 underline-offset-4">
                      ثبت نظر دربارهٔ این کالا
                    </Link>
                  )}
                </div>
                <div className="shrink-0 text-end">
                  <p className="text-[0.8125rem] font-medium text-ink-900 fa-num">{toman(i.total)}</p>
                  {i.quantity > 1 && <p className="text-[0.625rem] text-ink-400 fa-num">هر عدد {toman(i.unitPrice)}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-5">
          {/* summary */}
          <section className="rounded-[22px] border border-line-soft bg-white p-4 sm:p-5">
            <h2 className="text-[0.9375rem] font-semibold text-ink-900">صورت‌حساب</h2>
            <dl className="mt-3 space-y-2 text-[0.8125rem]">
              <Row label="جمع کالاها" value={toman(order.totals.subtotal)} />
              {order.totals.discount > 0 && <Row label={`تخفیف${order.couponCode ? ` (${order.couponCode})` : ''}`} value={`− ${toman(order.totals.discount)}`} accent />}
              <Row label="هزینهٔ ارسال" value={order.totals.shipping === 0 ? 'رایگان' : toman(order.totals.shipping)} accent={order.totals.shipping === 0} />
              {order.totals.tax > 0 && <Row label="مالیات بر ارزش افزوده" value={toman(order.totals.tax)} />}
              <div className="flex items-center justify-between border-t border-line-soft pt-3 text-[0.9375rem]">
                <dt className="text-ink-600">{order.paymentStatus === 'paid' ? 'پرداخت‌شده' : 'مبلغ قابل پرداخت'}</dt>
                <dd className="font-semibold text-ink-900 fa-num">{toman(order.totals.total)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-[0.6875rem] leading-relaxed text-ink-400">
              {PAYMENT_METHOD_LABEL[order.paymentMethod]}
              {order.payment && `، ${GATEWAY_LABEL[order.payment.gateway] ?? order.payment.gateway}`}
              {order.payment?.refId && (
                <>
                  <br />
                  کد پیگیری بانکی: <span dir="ltr">{order.payment.refId}</span>
                </>
              )}
            </p>
          </section>

          {/* address */}
          <section className="rounded-[22px] border border-line-soft bg-white p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-[0.9375rem] font-semibold text-ink-900">
              <MapPin className="size-4 text-sage-600" strokeWidth={1.7} />
              تحویل به
            </h2>
            <p className="mt-2.5 text-[0.8125rem] font-medium text-ink-800">
              {order.receiver.name} <span className="font-normal text-ink-400" dir="ltr">{order.receiver.phone}</span>
            </p>
            <p className="mt-1 text-[0.75rem] leading-[1.9] text-ink-500">
              {order.receiver.province}، {order.receiver.city}، {order.receiver.address}
              {order.receiver.unit ? `، ${order.receiver.unit}` : ''}
              <br />
              کد پستی <span dir="ltr">{order.receiver.postalCode}</span>
            </p>
            {order.shipping.title && (
              <p className="mt-2.5 border-t border-line-soft pt-2.5 text-[0.75rem] text-ink-500">
                {order.shipping.title}
                {order.shipping.eta && `، ${order.shipping.eta}`}
              </p>
            )}
          </section>
        </div>
      </div>

      {/* history */}
      {order.timeline.length > 0 && (
        <section className="rounded-[22px] border border-line-soft bg-white p-4 sm:p-5">
          <h2 className="text-[0.9375rem] font-semibold text-ink-900">تاریخچهٔ وضعیت</h2>
          <ol className="relative mt-4 space-y-4 before:absolute before:inset-y-1.5 before:start-[4px] before:w-px before:bg-line">
            {[...order.timeline].reverse().map((t, i) => (
              <li key={`${t.status}-${t.at}-${i}`} className="relative flex gap-3.5">
                <span className={cn('relative z-10 mt-1.5 size-[9px] shrink-0 rounded-full ring-4 ring-white', i === 0 ? 'bg-sage-500' : 'bg-cream-400')} />
                <div>
                  <p className={cn('text-[0.8125rem]', i === 0 ? 'font-medium text-ink-900' : 'text-ink-600')}>{t.note || ORDER_STATUS[t.status].label}</p>
                  <p className="mt-0.5 text-[0.6875rem] text-ink-400">{dateTime(t.at)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-ink-500">{label}</dt>
      <dd className={cn('font-medium fa-num', accent ? 'text-sage-700' : 'text-ink-900')}>{value}</dd>
    </div>
  );
}
