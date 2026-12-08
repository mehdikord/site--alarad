import Link from 'next/link';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

/* Server-safe table + list primitives for the admin panel. */

export function Table({
  children,
  className,
  toolbar,
  footer,
  tour,
}: {
  children: React.ReactNode;
  className?: string;
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
  /** `data-tour` anchor for the guided tour */
  tour?: string;
}) {
  return (
    <div data-tour={tour} className={cn('overflow-hidden rounded-2xl border border-line-soft bg-white shadow-[0_1px_2px_rgba(58,50,44,.03)]', className)}>
      {toolbar && <div className="flex flex-wrap items-center gap-2 border-b border-line-soft px-3 py-3 sm:px-4">{toolbar}</div>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-[0.8125rem]">{children}</table>
      </div>
      {footer && <div className="border-t border-line-soft px-4 py-3">{footer}</div>}
    </div>
  );
}

export function THead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="border-b border-line-soft bg-cream-50/80 text-start text-[0.6875rem] text-ink-400">
      <tr>{children}</tr>
    </thead>
  );
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <th className={cn('whitespace-nowrap px-4 py-3 text-start font-medium', className)}>{children}</th>;
}

export function Td({ children, className, colSpan, tour }: { children?: React.ReactNode; className?: string; colSpan?: number; tour?: string }) {
  return (
    <td colSpan={colSpan} data-tour={tour} className={cn('px-4 py-3 align-middle text-ink-700', className)}>
      {children}
    </td>
  );
}

export function Tr({ children, className, tour }: { children: React.ReactNode; className?: string; tour?: string }) {
  return <tr data-tour={tour} className={cn('border-b border-line-soft transition-colors last:border-0 hover:bg-cream-50/70', className)}>{children}</tr>;
}

export function EmptyRow({ colSpan, children = 'موردی یافت نشد.' }: { colSpan: number; children?: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-16 text-center text-[0.8125rem] text-ink-400">
        {children}
      </td>
    </tr>
  );
}

export function Badge({ children, tone = 'bg-cream-200 text-ink-600', className, dot }: { children: React.ReactNode; tone?: string; className?: string; dot?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.6875rem] font-medium', tone, className)}>
      {dot && <span className="size-1.5 rounded-full bg-current opacity-70" />}
      {children}
    </span>
  );
}

/** builds `?page=` links that keep the other search params */
export function Pagination({
  page,
  pages,
  total,
  basePath,
  params,
}: {
  page: number;
  pages: number;
  total?: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  if (pages <= 1) return total !== undefined ? <p className="mt-3 text-[0.6875rem] text-ink-400">{fa(total)} مورد</p> : null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== 'page') sp.set(k, v);
    if (p > 1) sp.set('page', String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const window = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 2);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      {total !== undefined && (
        <p className="text-[0.6875rem] text-ink-400">
          {fa(total)} مورد · صفحهٔ {fa(page)} از {fa(pages)}
        </p>
      )}
      <nav className="flex items-center gap-1" aria-label="صفحه‌بندی">
        <PageLink href={href(Math.max(1, page - 1))} disabled={page <= 1} aria-label="قبلی">
          <ChevronRight className="size-3.5" />
        </PageLink>
        {window.map((p, i) => (
          <span key={p} className="flex items-center gap-1">
            {i > 0 && window[i - 1] !== p - 1 && <span className="px-1 text-ink-300">…</span>}
            <PageLink href={href(p)} active={p === page}>
              {fa(p)}
            </PageLink>
          </span>
        ))}
        <PageLink href={href(Math.min(pages, page + 1))} disabled={page >= pages} aria-label="بعدی">
          <ChevronLeft className="size-3.5" />
        </PageLink>
      </nav>
    </div>
  );
}

function PageLink({
  href,
  children,
  active,
  disabled,
  ...rest
}: {
  href: string;
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  'aria-label'?: string;
}) {
  return (
    <Link
      href={href}
      aria-disabled={disabled}
      aria-current={active ? 'page' : undefined}
      {...rest}
      className={cn(
        'flex h-9 min-w-9 items-center justify-center rounded-xl border px-2 text-[0.75rem] tabular-nums transition-colors',
        active ? 'border-ink-900 bg-ink-900 text-cream-50' : 'border-line bg-white text-ink-600 hover:border-ink-200',
        disabled && 'pointer-events-none opacity-40',
      )}
    >
      {children}
    </Link>
  );
}

/** horizontal filter tabs (server links) */
export function FilterTabs({
  items,
  active,
  className,
  tour,
}: {
  items: { href: string; label: string; count?: number; value: string }[];
  active: string;
  className?: string;
  /** `data-tour` anchor for the guided tour */
  tour?: string;
}) {
  return (
    <div className={cn('no-scrollbar -mx-1 mb-4 flex gap-1 overflow-x-auto px-1', className)}>
      <div data-tour={tour} className="flex gap-1 rounded-2xl border border-line-soft bg-white p-1">
        {items.map((it) => (
          <Link
            key={it.value}
            href={it.href}
            aria-current={active === it.value ? 'page' : undefined}
            className={cn(
              'flex h-8 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[0.75rem] transition-colors',
              active === it.value ? 'bg-ink-900 text-cream-50 shadow-sm' : 'text-ink-500 hover:bg-cream-100 hover:text-ink-900',
            )}
          >
            {it.label}
            {it.count !== undefined && (
              <span className={cn('rounded-full px-1.5 text-[0.625rem] tabular-nums', active === it.value ? 'bg-white/15' : 'bg-cream-200 text-ink-500')}>{fa(it.count)}</span>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}

/** GET search form (no JS needed) */
export function SearchBar({
  action,
  placeholder = 'جست‌وجو…',
  defaultValue,
  hidden,
  children,
  className,
  tour,
}: {
  action: string;
  placeholder?: string;
  defaultValue?: string;
  hidden?: Record<string, string | undefined>;
  children?: React.ReactNode;
  className?: string;
  /** `data-tour` anchor for the guided tour */
  tour?: string;
}) {
  return (
    <form action={action} method="get" role="search" data-tour={tour} className={cn('mb-4 flex flex-wrap items-center gap-2', className)}>
      {Object.entries(hidden ?? {}).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <label className="relative min-w-0 flex-1 sm:max-w-sm">
        <span className="sr-only">{placeholder}</span>
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-300" strokeWidth={1.8} />
        <input
          name="q"
          defaultValue={defaultValue}
          placeholder={placeholder}
          className="h-10 w-full rounded-xl border border-line bg-white pe-3 ps-9 text-[0.8125rem] outline-none transition-[border-color,box-shadow] placeholder:text-ink-300 focus:border-sage-400 focus:shadow-[0_0_0_4px_rgba(168,181,162,.2)]"
        />
      </label>
      {children}
      <button className="h-10 rounded-xl bg-ink-900 px-4 text-[0.8125rem] text-cream-50 transition-colors hover:bg-ink-800">جست‌وجو</button>
    </form>
  );
}

const faFmt = new Intl.NumberFormat('fa-IR');
export const fa = (n: number) => faFmt.format(n);

/** page helper: ?page= → { page, skip, take } */
export function paging(raw: string | undefined, perPage = 20) {
  const page = Math.min(10_000, Math.max(1, Number(raw) || 1));
  return { page, skip: (page - 1) * perPage, take: perPage };
}
