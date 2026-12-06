import { cn } from '@/lib/utils';

/* Server-safe class helpers for the admin panel (usable from server and client components). */

const btnBase =
  'inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-xl font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white';

export type BtnVariant = 'primary' | 'outline' | 'ghost' | 'danger' | 'sage' | 'soft' | 'danger-solid';
export type BtnSize = 'xs' | 'sm' | 'md' | 'icon' | 'icon-sm';

export const adminBtn = (variant: BtnVariant = 'primary', size: BtnSize = 'md') =>
  cn(
    btnBase,
    size === 'xs' && 'h-7 rounded-lg px-2.5 text-[0.6875rem]',
    size === 'sm' && 'h-8 rounded-lg px-3 text-[0.75rem]',
    size === 'md' && 'h-10 px-4 text-[0.8125rem]',
    size === 'icon' && 'size-9 text-[0.8125rem]',
    size === 'icon-sm' && 'size-8 rounded-lg text-[0.75rem]',
    variant === 'primary' && 'bg-ink-900 text-cream-50 shadow-[0_1px_0_rgba(255,255,255,.08)_inset,0_6px_16px_-8px_rgba(48,44,41,.6)] hover:bg-ink-800',
    variant === 'sage' && 'bg-sage-600 text-white shadow-[0_6px_16px_-8px_rgba(86,100,79,.7)] hover:bg-sage-700',
    variant === 'outline' && 'border border-line bg-white text-ink-700 hover:border-ink-200 hover:bg-cream-50 hover:text-ink-900',
    variant === 'ghost' && 'text-ink-500 hover:bg-cream-200/70 hover:text-ink-900',
    variant === 'soft' && 'bg-cream-200/80 text-ink-700 hover:bg-cream-300 hover:text-ink-900',
    variant === 'danger' && 'border border-blush-300 bg-white text-blush-500 hover:border-blush-500/40 hover:bg-blush-100',
    variant === 'danger-solid' && 'bg-[#b5655a] text-white hover:bg-[#a25a50]',
  );

export const adminInput =
  'h-10 w-full rounded-xl border border-line bg-white px-3 text-[0.8125rem] text-ink-900 outline-none transition-[border-color,box-shadow] placeholder:text-ink-300 hover:border-ink-200 focus:border-sage-400 focus:shadow-[0_0_0_4px_rgba(168,181,162,.2)] disabled:cursor-not-allowed disabled:bg-cream-100 disabled:text-ink-400 aria-[invalid=true]:border-blush-500/50 aria-[invalid=true]:focus:shadow-[0_0_0_4px_rgba(185,132,119,.15)]';

export const adminCard = 'rounded-2xl border border-line-soft bg-white shadow-[0_1px_2px_rgba(58,50,44,.03)]';
