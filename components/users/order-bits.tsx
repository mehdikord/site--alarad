import Link from 'next/link';
import { Check, ChevronLeft } from 'lucide-react';
import { ORDER_STATUS, PAYMENT_STATUS, PROGRESS_STEPS } from '@/lib/order-meta';
import { date, num, toman } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { OrderStatus, OrderView } from '@/lib/types';

export const orderHref = (code: string) => `/users/orders/${encodeURIComponent(code)}`;

const STEP_LABEL: Record<string, string> = {
  pending: 'ثبت سفارش',
  processing: 'آماده‌سازی',
  shipped: 'ارسال',
  delivered: 'تحویل',
};

export function StatusPill({ status, className }: { status: OrderStatus; className?: string }) {
  const m = ORDER_STATUS[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.6875rem] font-medium', m.tone, className)}>
      <span className={cn('size-1.5 rounded-full', m.dot)} />
      {m.label}
    </span>
  );
}

/** what the customer should know about payment, if anything */
export function PaymentNote({ order }: { order: Pick<OrderView, 'paymentStatus' | 'status' | 'paymentMethod'> }) {
  if (order.status === 'cancelled' || order.paymentStatus === 'paid') return null;
  if (order.paymentMethod === 'cod' && order.paymentStatus === 'unpaid') return <span className="text-[0.6875rem] text-ink-400">پرداخت در محل</span>;
  const m = PAYMENT_STATUS[order.paymentStatus];
  return <span className={cn('whitespace-nowrap rounded-full px-2 py-0.5 text-[0.625rem]', m.tone)}>{m.label}</span>;
}

/** overlapping product thumbnails */
export function Thumbs({ items, max = 3, size = 'md' }: { items: OrderView['items']; max?: number; size?: 'sm' | 'md' | 'lg' }) {
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  const box = size === 'lg' ? 'size-16' : size === 'sm' ? 'size-10' : 'size-12';
  return (
    <div className="flex -space-x-3 space-x-reverse" aria-hidden>
      {shown.map((i) => (
        <span key={i.id} className={cn('relative shrink-0 overflow-hidden rounded-[12px] bg-cream-200 ring-2 ring-white', box)}>
          {i.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={i.image} alt="" loading="lazy" className="size-full object-cover" />
          )}
        </span>
      ))}
      {rest > 0 && (
        <span className={cn('relative flex shrink-0 items-center justify-center rounded-[12px] bg-cream-200 text-[0.75rem] font-medium text-ink-600 ring-2 ring-white', box)}>
          +{num(rest)}
        </span>
      )}
    </div>
  );
}

/** 4-step track: ordered → preparing → shipped → delivered */
export function OrderProgress({ status, compact }: { status: OrderStatus; compact?: boolean }) {
  if (status === 'cancelled' || status === 'returned') return null;
  const idx = PROGRESS_STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-4" aria-label={`وضعیت: ${ORDER_STATUS[status].label}`}>
      {PROGRESS_STEPS.map((s, i) => {
        const done = i < idx || (i === idx && status === 'delivered');
        const current = i === idx && status !== 'delivered';
        return (
          <li key={s} className="relative flex flex-col items-center text-center" aria-current={current ? 'step' : undefined}>
            {i > 0 && (
              <span
                className={cn('absolute end-1/2 top-[11px] h-[2px] w-full -translate-y-1/2', i <= idx ? 'bg-sage-400' : 'bg-cream-300')}
                aria-hidden
              />
            )}
            <span
              className={cn(
                'relative z-10 flex size-[22px] items-center justify-center rounded-full border-2 transition-colors',
                done ? 'border-sage-500 bg-sage-500 text-white' : current ? 'border-sage-500 bg-white' : 'border-cream-300 bg-white',
              )}
            >
              {done ? <Check className="size-3" strokeWidth={3.2} /> : current ? <span className="size-2 animate-pulse rounded-full bg-sage-500" /> : null}
            </span>
            {!compact && (
              <span className={cn('mt-2 text-[0.6875rem]', current ? 'font-medium text-ink-900' : done ? 'text-ink-600' : 'text-ink-300')}>{STEP_LABEL[s]}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** one line of the order history */
export function OrderRow({ order }: { order: OrderView }) {
  const tracking = order.shipments.some((s) => s.trackingCode);
  return (
    <Link href={orderHref(order.code)} className="group flex items-center gap-3.5 px-4 py-4 transition-colors hover:bg-cream-100/60 sm:gap-4 sm:px-5">
      <Thumbs items={order.items} max={2} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <StatusPill status={order.status} />
          <PaymentNote order={order} />
        </div>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[0.75rem] text-ink-400">
          <span dir="ltr" className="text-ink-600">
            {order.code}
          </span>
          <span>{date(order.createdAt)}</span>
          {tracking && <span className="hidden text-sage-700 sm:inline">کد رهگیری دارد</span>}
        </p>
        <p className="mt-1 text-[0.8125rem] font-semibold text-ink-900 sm:hidden">
          {toman(order.totals.total)}
          <span className="ms-1.5 text-[0.6875rem] font-normal text-ink-400">{num(order.totals.itemCount)} کالا</span>
        </p>
      </div>
      <div className="hidden shrink-0 text-end sm:block">
        <p className="text-[0.875rem] font-semibold text-ink-900 fa-num">{toman(order.totals.total)}</p>
        <p className="text-[0.6875rem] text-ink-400">{num(order.totals.itemCount)} کالا</p>
      </div>
      <ChevronLeft className="size-4 shrink-0 text-ink-300 transition-transform group-hover:-translate-x-0.5" strokeWidth={1.8} />
    </Link>
  );
}
