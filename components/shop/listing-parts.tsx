import Link from 'next/link';
import { ArrowLeft, Ruler } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { num } from '@/lib/format';
import { cn } from '@/lib/utils';

/** quiet breadcrumb — single line, scrolls sideways on narrow screens */
export function Crumbs({
  items,
  className,
  tone = 'light',
}: {
  items: { href?: string; label: string }[];
  className?: string;
  tone?: 'light' | 'dark';
}) {
  return (
    <nav aria-label="مسیر" className={cn('no-scrollbar overflow-x-auto', className)}>
      <ol className={cn('flex items-center gap-2 whitespace-nowrap text-[0.6875rem]', tone === 'dark' ? 'text-cream-50/60' : 'text-ink-300')}>
        {items.map((it, i) => (
          <li key={`${it.label}-${i}`} className="flex items-center gap-2">
            {i > 0 && <span className={cn('size-1 rounded-full', tone === 'dark' ? 'bg-cream-50/35' : 'bg-ink-200')} aria-hidden />}
            {it.href ? (
              <Link href={it.href} className={cn('transition-colors', tone === 'dark' ? 'hover:text-cream-50' : 'hover:text-ink-700')}>
                {it.label}
              </Link>
            ) : (
              <span aria-current="page" className={tone === 'dark' ? 'text-cream-50/90' : 'text-ink-600'}>
                {it.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** empty result — a calm panel with two exits */
export function ShopEmpty({
  title,
  description,
  primary,
  secondary,
}: {
  title: string;
  description: string;
  primary: { href: string; label: string };
  secondary: { href: string; label: string };
}) {
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-cream-100 px-6 py-14 text-center sm:py-20">
      <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-cream-50 shadow-soft">
        <svg viewBox="0 0 48 48" className="size-9 text-sage-500" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
          <circle cx="21" cy="21" r="11" />
          <path d="m29.5 29.5 8 8" strokeLinecap="round" />
          <path d="M17 21h8" strokeLinecap="round" opacity=".55" />
        </svg>
      </div>
      <h2 className="mx-auto mt-6 max-w-md text-[1.25rem] font-bold leading-[1.6] text-ink-900 sm:text-[1.5rem]">{title}</h2>
      <p className="mx-auto mt-2 max-w-[38ch] text-[0.8125rem] leading-[2] text-ink-500">{description}</p>
      <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
        <ButtonLink href={primary.href} variant="primary" size="md" className="rounded-full">
          {primary.label}
        </ButtonLink>
        <ButtonLink href={secondary.href} variant="outline" size="md" className="rounded-full bg-cream-50">
          {secondary.label}
        </ButtonLink>
      </div>
    </div>
  );
}

/** end-of-list marker with a full progress line */
export function ListEnd({ count, note }: { count: number; note?: string }) {
  return (
    <div className="mx-auto mt-14 flex max-w-xs flex-col items-center text-center sm:mt-20">
      <p className="text-[0.75rem] text-ink-500">
        همهٔ <span className="font-semibold text-ink-900 fa-num">{num(count)}</span> محصول را دیدید
      </p>
      <span className="mt-3 h-[3px] w-40 overflow-hidden rounded-full bg-cream-300" aria-hidden>
        <span className="block h-full w-full rounded-full bg-ink-900" />
      </span>
      {note && <p className="mt-4 text-[0.6875rem] leading-[1.9] text-ink-300">{note}</p>}
    </div>
  );
}

/** dark contrast band — size guide nudge */
export function SizeGuideBand() {
  return (
    <div className="grain relative mt-14 overflow-hidden rounded-[28px] bg-night-900 p-6 text-cream-50 sm:mt-20 sm:p-9">
      <span className="pointer-events-none absolute -end-16 -top-20 size-64 rounded-full bg-sage-500/20 blur-3xl" aria-hidden />
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-cream-50/10">
            <Ruler className="size-5 text-sage-300" strokeWidth={1.6} />
          </span>
          <div>
            <p className="text-[1.0625rem] font-bold">در انتخاب سایز شک دارید؟</p>
            <p className="mt-1.5 max-w-md text-[0.8125rem] leading-[2] text-cream-50/65">
              راهنمای سایزبندی الارادشاپ بر اساس قد و دور باسن تنظیم شده — اگر سایز شما مرز بین دو عدد بود، سایز بزرگ‌تر را انتخاب کنید.
            </p>
          </div>
        </div>
        <Link
          href="/help#sizes"
          className="group inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-cream-50 px-6 text-[0.8125rem] font-medium text-ink-900 transition-colors hover:bg-cream-200"
        >
          راهنمای سایز
          <ArrowLeft className="size-4 transition-transform duration-300 ease-silk group-hover:-translate-x-1" strokeWidth={1.8} />
        </Link>
      </div>
    </div>
  );
}
