'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronLeft, LockKeyhole, Package, Store, Truck, Zap, type LucideIcon } from 'lucide-react';
import { num } from '@/lib/format';
import { cn } from '@/lib/utils';

export const EASE = [0.22, 1, 0.36, 1] as const;

export interface StepDef {
  id: number;
  title: string;
  icon: LucideIcon;
}

/** two-digit Persian step number: ۰۱، ۰۲ … */
export const stepNo = (n: number) => num(0) + num(n);

/** icon for a shipping method code (standard / express / pickup …) */
export function shippingIcon(code: string): LucideIcon {
  const c = code.toLowerCase();
  if (/express|fast|courier|peyk|snapp/.test(c)) return Zap;
  if (/pickup|store|in.?person|shop/.test(c)) return Store;
  if (/standard|post|pishtaz|tipax|truck/.test(c)) return Truck;
  return Package;
}

/* ───────────────────────────── page header ───────────────────────────── */
export function CheckoutHeader() {
  return (
    <header className="pb-5 pt-5 sm:pb-8 sm:pt-9">
      <div className="flex items-center justify-between gap-3">
        <nav aria-label="مسیر" className="flex items-center gap-1.5 text-[0.75rem] text-ink-400">
          <Link href="/cart" className="rounded-full py-1 transition-colors hover:text-ink-900">
            سبد خرید
          </Link>
          <ChevronLeft className="size-3.5 text-ink-200" strokeWidth={2} aria-hidden />
          <span className="font-medium text-ink-700" aria-current="page">
            تکمیل خرید
          </span>
        </nav>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sage-200 bg-sage-50 px-2.5 py-1 text-[0.6875rem] font-medium text-sage-700 sm:hidden">
          <LockKeyhole className="size-3" strokeWidth={2} />
          پرداخت امن
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 sm:mt-6">
        <div className="min-w-0">
          <p className="text-[0.625rem] font-semibold text-sage-600">
            <span dir="ltr" className="inline-block tracking-[0.42em]">
              SECURE CHECKOUT
            </span>
          </p>
          <h1 className="display-md mt-1.5 text-ink-900">تکمیل خرید</h1>
          <p className="mt-2 max-w-[46ch] text-[0.8125rem] leading-[1.95] text-ink-500">
            سه گام کوتاه تا رسیدن سفارش به دستتان. اطلاعات شما رمزنگاری می‌شود و پرداخت فقط از درگاه رسمی بانکی انجام می‌شود.
          </p>
        </div>

        <div className="hidden items-center gap-3 rounded-full border border-line-soft bg-white py-2 ps-2 pe-5 shadow-soft sm:flex">
          <span className="relative flex size-10 items-center justify-center rounded-full bg-ink-900 text-cream-50">
            <LockKeyhole className="size-4" strokeWidth={1.8} />
            <span className="absolute -bottom-0.5 -end-0.5 flex size-4 items-center justify-center rounded-full bg-sage-500 ring-2 ring-white">
              <Check className="size-2.5 text-white" strokeWidth={3.2} />
            </span>
          </span>
          <span className="leading-tight">
            <span className="block text-[0.8125rem] font-semibold text-ink-900">پرداخت امن و رمزنگاری‌شده</span>
            <span className="mt-0.5 block text-[0.6875rem] text-ink-400">درگاه شاپرک · اتصال SSL</span>
          </span>
        </div>
      </div>
    </header>
  );
}

/* ───────────────────────────── stepper ───────────────────────────── */
export function Stepper({ steps, step, onStep }: { steps: StepDef[]; step: number; onStep: (id: number) => void }) {
  const reduce = useReducedMotion();
  const current = steps.find((s) => s.id === step) ?? steps[0];
  const next = steps.find((s) => s.id === step + 1);
  const CurrentIcon = current.icon;

  return (
    <>
      {/* ≥ sm — segmented track with a sliding highlight */}
      <ol className="hidden grid-cols-3 gap-1 rounded-full border border-line-soft bg-white p-1.5 shadow-soft sm:grid">
        {steps.map((s) => {
          const done = step > s.id;
          const active = step === s.id;
          const Icon = s.icon;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => done && onStep(s.id)}
                disabled={!done}
                aria-current={active ? 'step' : undefined}
                className={cn(
                  'relative flex h-14 w-full items-center gap-3 rounded-full px-2.5 text-start transition-colors duration-300',
                  done && 'cursor-pointer hover:bg-cream-100',
                  active && 'cursor-default',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="checkout-step-pill"
                    className="absolute inset-0 rounded-full bg-ink-900 shadow-[0_12px_26px_-14px_rgba(48,44,41,.7)]"
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
                  />
                )}
                <span
                  className={cn(
                    'relative flex size-10 shrink-0 items-center justify-center rounded-full transition-colors duration-300',
                    active ? 'bg-cream-50/12 text-cream-50' : done ? 'bg-sage-500 text-white' : 'bg-cream-100 text-ink-300',
                  )}
                >
                  {done ? <Check className="size-4" strokeWidth={2.8} /> : <Icon className="size-[1.0625rem]" strokeWidth={1.7} />}
                </span>
                <span className="relative min-w-0 leading-tight">
                  <span className={cn('block text-[0.625rem] font-medium', active ? 'text-cream-50/60' : 'text-ink-300')}>
                    {done ? 'انجام شد' : `مرحلهٔ ${stepNo(s.id)}`}
                  </span>
                  <span className={cn('mt-0.5 block truncate text-[0.8125rem] font-semibold', active ? 'text-cream-50' : done ? 'text-ink-800' : 'text-ink-400')}>
                    {s.title}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* < sm — compact: current step + segmented progress */}
      <div className="rounded-[22px] border border-line-soft bg-white p-3.5 shadow-soft sm:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink-900 text-cream-50">
              <CurrentIcon className="size-[1.0625rem]" strokeWidth={1.7} />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="text-[0.6875rem] text-ink-400">
                مرحلهٔ {num(step)} از {num(steps.length)}
              </p>
              <p className="mt-0.5 truncate text-[0.9375rem] font-bold text-ink-900">{current.title}</p>
            </div>
          </div>
          {next && <p className="shrink-0 text-[0.6875rem] text-ink-400">بعدی: {next.title}</p>}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-1.5" aria-hidden>
          {steps.map((s) => (
            <span key={s.id} className="h-1 overflow-hidden rounded-full bg-cream-200">
              <motion.span
                className={cn('block h-full origin-right rounded-full', step > s.id ? 'bg-sage-500' : 'bg-ink-900')}
                initial={false}
                animate={{ scaleX: step >= s.id ? 1 : 0 }}
                transition={{ duration: reduce ? 0 : 0.55, ease: EASE }}
              />
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

/* ───────────────────────────── section heading ───────────────────────────── */
export function StepHeading({ index, kicker, title, description }: { index?: number; kicker: string; title: string; description?: string }) {
  return (
    <div className="mb-6 flex items-start gap-4 sm:mb-8 sm:gap-5">
      {index !== undefined && (
        <span className="mt-0.5 text-[2.5rem] font-extrabold leading-none text-cream-300 sm:text-[3.25rem]" aria-hidden>
          {stepNo(index)}
        </span>
      )}
      <div className="min-w-0">
        <p className="kicker">
          <span dir="ltr" className="inline-block tracking-[0.3em]">
            {kicker}
          </span>
        </p>
        <h2 className="mt-1.5 text-[1.3125rem] font-extrabold leading-snug text-ink-900 sm:text-[1.5rem]">{title}</h2>
        {description && <p className="mt-1.5 text-[0.8125rem] leading-[1.9] text-ink-500">{description}</p>}
      </div>
    </div>
  );
}

/** small label above a group of fields */
export function GroupLabel({ icon: Icon, children, aside }: { icon: LucideIcon; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <p className="flex items-center gap-2 text-[0.8125rem] font-semibold text-ink-800">
        <span className="flex size-7 items-center justify-center rounded-full bg-sage-100 text-sage-700">
          <Icon className="size-3.5" strokeWidth={1.9} />
        </span>
        {children}
      </p>
      {aside}
    </div>
  );
}

/* ───────────────────────────── selectable card ───────────────────────────── */
export function ChoiceCard({
  active,
  onClick,
  icon,
  children,
  disabled,
  dashed,
  className,
}: {
  active: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  children: React.ReactNode;
  disabled?: boolean;
  dashed?: boolean;
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-disabled={disabled || undefined}
      whileTap={disabled ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.18, ease: EASE }}
      className={cn(
        'group relative flex w-full items-start gap-3.5 rounded-[22px] border p-4 text-start transition-[border-color,background-color,box-shadow] duration-300 ease-silk',
        active
          ? 'border-sage-500 bg-sage-50/70 shadow-[0_0_0_3px_rgba(143,160,140,.16)]'
          : cn('bg-white', dashed ? 'border-dashed border-cream-400' : 'border-line', !disabled && 'hover:border-cream-400 hover:shadow-soft'),
        disabled && 'cursor-not-allowed',
        className,
      )}
    >
      {icon && (
        <span
          className={cn(
            'flex size-11 shrink-0 items-center justify-center rounded-[14px] transition-colors duration-300',
            active ? 'bg-ink-900 text-cream-50' : 'bg-cream-100 text-ink-500 group-hover:bg-cream-200',
            disabled && 'opacity-50',
          )}
        >
          {icon}
        </span>
      )}
      <span className={cn('min-w-0 flex-1 pe-7', disabled && 'opacity-55')}>{children}</span>
      <span
        className={cn(
          'absolute end-4 top-4 flex size-5 items-center justify-center rounded-full border transition-colors duration-300',
          active ? 'border-sage-500 bg-sage-500' : 'border-cream-400 bg-white',
        )}
        aria-hidden
      >
        <motion.span initial={false} animate={{ scale: active ? 1 : 0, opacity: active ? 1 : 0 }} transition={{ duration: 0.25, ease: EASE }}>
          <Check className="size-3 text-white" strokeWidth={3.2} />
        </motion.span>
      </span>
    </motion.button>
  );
}

/* ───────────────────────────── action bar (sticky on phones) ───────────────────────────── */
export function ActionBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-7 border-t border-line-soft bg-white/92 px-4 pb-[calc(env(safe-area-inset-bottom)+0.875rem)] pt-3 backdrop-blur-md sm:static sm:mx-0 sm:mt-9 sm:border-t sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-6 sm:backdrop-blur-none">
      <div className="flex items-center gap-2 sm:justify-between">{children}</div>
    </div>
  );
}

/** secure bank gateway illustration (card + lock) */
export function GatewayArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 76 58" className={cn('h-[58px] w-[76px] shrink-0', className)} aria-hidden>
      <rect x="2" y="6" width="56" height="38" rx="8" fill="var(--color-ink-900)" />
      <rect x="2" y="14" width="56" height="7" fill="var(--color-ink-700)" />
      <rect x="9" y="30" width="15" height="4" rx="2" fill="var(--color-sage-300)" />
      <rect x="27" y="30" width="10" height="4" rx="2" fill="var(--color-cream-400)" opacity=".55" />
      <rect x="40" y="30" width="7" height="4" rx="2" fill="var(--color-cream-400)" opacity=".35" />
      <circle cx="58" cy="41" r="15" fill="var(--color-sage-500)" stroke="var(--color-sage-50)" strokeWidth="3" />
      <rect x="52" y="40" width="12" height="9" rx="2.2" fill="#fff" />
      <path d="M54.6 40v-2.4a3.4 3.4 0 0 1 6.8 0V40" stroke="#fff" strokeWidth="1.9" fill="none" strokeLinecap="round" />
    </svg>
  );
}
