'use client';

import * as React from 'react';
import Image from 'next/image';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { BadgeCheck, Check, RotateCcw, ShieldCheck, Tag, Truck, X } from 'lucide-react';
import type { CartItem } from '@/lib/types';
import { computeTotals, freeShippingProgress } from '@/lib/pricing';
import { api } from '@/lib/store';
import { useStoreConfig } from '@/components/layout/store-config';
import { money, num, toman } from '@/lib/format';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;

export interface CouponResult {
  ok: boolean;
  code?: string;
  amount: number;
  message: string;
  label?: string;
}

export function CouponField({
  subtotal,
  coupon,
  onApply,
  onClear,
}: {
  subtotal: number;
  coupon: { code: string; amount: number; label?: string } | null;
  onApply: (r: CouponResult) => void;
  onClear: () => void;
}) {
  const [code, setCode] = React.useState('');
  const [state, setState] = React.useState<'idle' | 'error' | 'ok'>('idle');
  const [message, setMessage] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const inputId = React.useId();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setState('error');
      setMessage('کد تخفیف را وارد کنید.');
      return;
    }
    setBusy(true);
    const res = await api<{ code?: string; amount?: number; message?: string }>('/api/coupons/validate', { code, subtotal });
    setBusy(false);
    const result: CouponResult = {
      ok: res.ok,
      code: res.code,
      amount: res.amount ?? 0,
      message: res.message ?? (res.ok ? 'کد اعمال شد.' : 'این کد معتبر نیست.'),
      label: res.message,
    };
    if (result.ok) {
      onApply(result);
      setState('ok');
      setMessage(result.message);
    } else {
      setState('error');
      setMessage(result.message);
    }
  };

  if (coupon) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: EASE }}
        className="relative flex items-center justify-between gap-3 overflow-hidden rounded-[18px] border border-dashed border-sage-400 bg-sage-50 px-3.5 py-2.5"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sage-500 text-white">
            <Check className="size-4" strokeWidth={2.6} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[0.75rem] font-semibold text-sage-700">
              کد «<span className="uppercase tracking-wide">{coupon.code}</span>» اعمال شد
            </p>
            <p className="text-[0.6875rem] text-ink-500">{toman(coupon.amount)} تخفیف روی این سفارش</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onClear();
            setState('idle');
            setCode('');
          }}
          aria-label="حذف کد تخفیف"
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-400 transition-colors hover:bg-white hover:text-ink-900"
        >
          <X className="size-4" strokeWidth={2} />
        </button>
      </motion.div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={inputId} className="mb-2 flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-700">
        <Tag className="size-3.5 text-sage-600" strokeWidth={1.8} />
        کد تخفیف دارید؟
      </label>
      <div
        className={cn(
          'flex h-12 items-center gap-1 rounded-full border bg-cream-50 p-1 ps-4 transition-[border-color,box-shadow] duration-300 ease-silk',
          state === 'error'
            ? 'border-blush-300'
            : 'border-line focus-within:border-sage-400 focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(168,181,162,.18)]',
        )}
      >
        <input
          id={inputId}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setState('idle');
          }}
          placeholder="مثلاً WELCOME"
          aria-invalid={state === 'error'}
          autoComplete="off"
          spellCheck={false}
          className="h-full min-w-0 flex-1 bg-transparent text-[0.8125rem] uppercase tracking-wide text-ink-900 outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-300 focus-visible:outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="flex h-full shrink-0 items-center justify-center rounded-full bg-ink-900 px-5 text-[0.75rem] font-medium text-cream-50 transition-colors hover:bg-ink-800 disabled:opacity-60"
        >
          {busy ? <span className="inline-block size-3.5 animate-spin rounded-full border-[1.5px] border-current border-t-transparent" aria-label="در حال بررسی" /> : 'اعمال'}
        </button>
      </div>
      <AnimatePresence>
        {message && (
          <motion.p
            initial={{ opacity: 0, y: -3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            role={state === 'error' ? 'alert' : 'status'}
            className={cn('mt-1.5 ps-4 text-[0.6875rem]', state === 'error' ? 'text-blush-500' : 'text-sage-700')}
          >
            {message}
          </motion.p>
        )}
      </AnimatePresence>
    </form>
  );
}

const TRUST = [
  { icon: ShieldCheck, label: 'پرداخت امن' },
  { icon: BadgeCheck, label: 'ضمانت اصالت' },
  { icon: RotateCcw, label: 'بازگشت ۷ روزه' },
];

/** small row of store guarantees — shown under the summary on checkout */
export function TrustRow({ className }: { className?: string }) {
  return (
    <ul className={cn('grid grid-cols-3 gap-2', className)}>
      {TRUST.map(({ icon: Icon, label }) => (
        <li key={label} className="flex flex-col items-center gap-1.5 rounded-[16px] bg-cream-100/80 px-1 py-2.5 text-center">
          <Icon className="size-4 text-sage-600" strokeWidth={1.7} />
          <span className="text-[0.625rem] font-medium leading-tight text-ink-600">{label}</span>
        </li>
      ))}
    </ul>
  );
}

export function OrderSummary({
  items,
  shippingCost = 0,
  shippingTitle,
  coupon,
  onCoupon,
  footer,
  showItems = false,
  compact = false,
  showCoupon = true,
  serverTotals,
  showTrust = false,
  hideHeading = false,
  headingClassName,
  className,
}: {
  items: CartItem[];
  shippingCost?: number;
  shippingTitle?: string;
  coupon: { code: string; amount: number; label?: string } | null;
  onCoupon: (c: { code: string; amount: number; label?: string } | null) => void;
  footer?: React.ReactNode;
  showItems?: boolean;
  compact?: boolean;
  showCoupon?: boolean;
  /** authoritative totals from /api/checkout/quote (overrides the local estimate) */
  serverTotals?: { subtotal: number; discount: number; shipping: number; tax: number; total: number; itemCount: number } | null;
  /** guarantees row (secure payment, authenticity, returns) */
  showTrust?: boolean;
  /** hide the "خلاصهٔ سفارش" heading (e.g. when a disclosure button already names it) */
  hideHeading?: boolean;
  /** extra classes for the heading row (e.g. `max-lg:hidden`) */
  headingClassName?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const { freeShippingThreshold: FREE_SHIPPING_THRESHOLD, taxRate } = useStoreConfig();
  const base = computeTotals(items, { freeShippingThreshold: FREE_SHIPPING_THRESHOLD, taxRate });
  const discount = serverTotals ? serverTotals.discount : coupon?.amount ?? 0;
  const taxable = Math.max(base.subtotal - discount, 0);
  const tax = serverTotals ? serverTotals.tax : Math.round((taxable * taxRate) / 100);
  if (serverTotals) shippingCost = serverTotals.shipping;
  const total = serverTotals ? serverTotals.total : Math.max(taxable + tax + shippingCost, 0);
  const subtotal = serverTotals ? serverTotals.subtotal : base.subtotal;
  const progress = freeShippingProgress(base.subtotal, FREE_SHIPPING_THRESHOLD);
  // 0 with no chosen method and no server quote means «not known yet», not «free» (unless the threshold is met)
  const shippingPending = !serverTotals && !shippingTitle && shippingCost === 0 && base.freeShippingGap > 0;

  return (
    <div className={cn('rounded-[28px] border border-line-soft bg-white shadow-soft', compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6', className)}>
      {!hideHeading && (
        <div className={cn('flex items-center justify-between gap-3', headingClassName)}>
          <h2 className="text-[1.0625rem] font-bold text-ink-900">خلاصهٔ سفارش</h2>
          <span className="rounded-full bg-cream-100 px-2.5 py-1 text-[0.6875rem] font-medium text-ink-500">{num(base.itemCount)} کالا</span>
        </div>
      )}

      {showItems && (
        <ul
          className={cn(
            'no-scrollbar max-h-[18rem] space-y-3.5 overflow-y-auto border-b border-dashed border-line pb-4 ps-1.5 pt-2',
            !hideHeading && 'mt-2',
          )}
        >
          {items.map((i) => (
            <li key={i.key} className="flex items-center gap-3">
              <span className="relative shrink-0">
                <span className="relative block h-[68px] w-14 overflow-hidden rounded-[14px] bg-cream-100">
                  {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}
                </span>
                <span className="absolute -top-1.5 -start-1.5 flex size-5 items-center justify-center rounded-full bg-ink-900 text-[0.625rem] font-semibold text-cream-50 ring-2 ring-white">
                  {num(i.qty)}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-[0.8125rem] font-medium text-ink-900">{i.name}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.6875rem] text-ink-400">
                  {i.colorName && (
                    <span className="inline-flex items-center gap-1">
                      {i.colorHex && <span className="size-2.5 rounded-full ring-1 ring-black/10" style={{ backgroundColor: i.colorHex }} aria-hidden />}
                      {i.colorName}
                    </span>
                  )}
                  {i.sizeLabel && <span>سایز {i.sizeLabel}</span>}
                  {i.qty > 1 && <span className="text-ink-300">× {num(i.qty)}</span>}
                </span>
              </span>
              <span className="shrink-0 text-end">
                <span className="block text-[0.8125rem] font-semibold text-ink-900">{money(i.price * i.qty)}</span>
                <span className="block text-[0.5625rem] text-ink-300">تومان</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className={cn('space-y-3 text-[0.8125rem]', showItems || !hideHeading ? 'mt-4' : '')}>
        <Row label={`جمع کالاها (${num(base.itemCount)} قلم)`} value={toman(subtotal)} />
        {discount > 0 && <Row label={`تخفیف (${coupon?.code})`} value={`− ${toman(discount)}`} tone="sage" />}
        <Row
          label={shippingTitle ? `ارسال — ${shippingTitle}` : 'هزینهٔ ارسال'}
          value={shippingPending ? 'در مرحلهٔ ارسال محاسبه می‌شود' : shippingCost === 0 ? 'رایگان' : toman(shippingCost)}
          tone={shippingCost === 0 && !shippingPending ? 'sage' : undefined}
        />
        {taxRate > 0 && <Row label={`مالیات بر ارزش افزوده (${num(taxRate)}٪)`} value={toman(tax)} />}
      </div>

      {/* payable total — the one dark moment of the card */}
      <div className="grain relative mt-4 overflow-hidden rounded-[20px] bg-ink-900 px-4 py-3.5 text-cream-50">
        <span className="pointer-events-none absolute -top-10 -end-8 size-28 rounded-full bg-sage-500/25 blur-2xl" aria-hidden />
        <div className="relative flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[0.75rem] text-cream-50/70">مبلغ قابل پرداخت</p>
            {discount > 0 && <p className="mt-0.5 text-[0.6875rem] text-sage-300">{toman(discount)} صرفه‌جویی</p>}
          </div>
          <p className="flex shrink-0 items-baseline gap-1" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={total}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.35, ease: EASE }}
                className="text-[1.375rem] font-extrabold leading-none tracking-tight"
              >
                {money(total)}
              </motion.span>
            </AnimatePresence>
            <span className="text-[0.6875rem] text-cream-50/70">تومان</span>
          </p>
        </div>
      </div>

      {base.freeShippingGap > 0 && shippingCost > 0 && (
        <div className="mt-4 rounded-[18px] bg-cream-100 px-3.5 py-3">
          <p className="flex items-center gap-2 text-[0.6875rem] leading-relaxed text-ink-600">
            <Truck className="size-4 shrink-0 text-sage-600" strokeWidth={1.7} />
            <span>
              با <b className="font-semibold text-ink-900">{toman(base.freeShippingGap)}</b> خرید بیشتر، ارسال رایگان می‌شود.
            </span>
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream-300" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={`آستانهٔ ارسال رایگان ${toman(FREE_SHIPPING_THRESHOLD)}`}>
            <motion.div
              className="h-full origin-right rounded-full bg-sage-500"
              initial={false}
              animate={{ scaleX: progress / 100 }}
              transition={{ duration: 0.7, ease: EASE }}
            />
          </div>
        </div>
      )}

      {showCoupon && (
        <div className="mt-4 border-t border-dashed border-line pt-4">
          <CouponField
            subtotal={base.subtotal}
            coupon={coupon}
            onApply={(r) => r.code && onCoupon({ code: r.code, amount: r.amount, label: r.label })}
            onClear={() => onCoupon(null)}
          />
        </div>
      )}

      {showTrust && <TrustRow className="mt-4" />}

      {footer && <div className="mt-4">{footer}</div>}
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: 'sage' }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="min-w-0 truncate text-ink-500">{label}</span>
      <span className={cn('shrink-0 font-medium', tone === 'sage' ? 'text-sage-700' : 'text-ink-900')}>{value}</span>
    </div>
  );
}
