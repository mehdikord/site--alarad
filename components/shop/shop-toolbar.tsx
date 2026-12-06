'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDownUp, Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { money, num } from '@/lib/format';
import { useFacets } from '@/components/shop/facets';
import { useShopView } from '@/components/shop/view-context';
import { AUDIENCE_LABELS, activeFilterCount, buildHref, SORT_OPTIONS, type ShopQuery, type SortKey } from '@/lib/shop';
import { FilterSheetTrigger, FilterPanel } from '@/components/shop/filter-panel';
import { Sheet } from '@/components/ui/misc';

const EASE = [0.22, 1, 0.36, 1] as const;

export function ShopToolbar({
  query,
  base,
  resultCount,
  activeCount,
}: {
  query: ShopQuery;
  base: string;
  resultCount: number;
  activeCount: number;
}) {
  const router = useRouter();
  const [openFilters, setOpenFilters] = React.useState(false);
  const [openSortSheet, setOpenSortSheet] = React.useState(false);
  const [mobileSearch, setMobileSearch] = React.useState(false);
  const [term, setTerm] = React.useState(query.q);
  const [pending, startTransition] = React.useTransition();

  React.useEffect(() => setTerm(query.q), [query.q]);

  const navigate = React.useCallback(
    (href: string) => startTransition(() => router.push(href, { scroll: false })),
    [router],
  );
  const push = (patch: Partial<ShopQuery>) => navigate(buildHref(base, query, patch));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    push({ q: term.trim() });
    (document.activeElement as HTMLElement | null)?.blur();
  };
  const clearSearch = () => {
    setTerm('');
    push({ q: '' });
  };

  const sortLabel = SORT_OPTIONS.find((s) => s.key === query.sort)?.label ?? 'مرتب‌سازی';

  const searchField = (autoFocus?: boolean) => (
    <form onSubmit={submit} role="search" className="relative min-w-0 flex-1">
      <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" strokeWidth={1.8} />
      <input
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder="جست‌وجو در محصولات…"
        aria-label="جست‌وجو"
        autoFocus={autoFocus}
        enterKeyHint="search"
        className="h-11 w-full rounded-full bg-white/80 ps-10 pe-10 text-base text-ink-900 shadow-[inset_0_0_0_1px_var(--color-line)] outline-none transition-shadow duration-300 placeholder:text-ink-300 focus:shadow-[inset_0_0_0_1.5px_var(--color-sage-400),0_0_0_4px_rgba(168,181,162,.18)] sm:text-[0.8125rem]"
      />
      {term && (
        <button
          type="button"
          onClick={clearSearch}
          aria-label="پاک کردن جست‌وجو"
          className="absolute end-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-400 transition-colors hover:bg-cream-200 hover:text-ink-900"
        >
          <X className="size-3.5" strokeWidth={2.2} />
        </button>
      )}
    </form>
  );

  return (
    <>
      <div className="sticky top-14 z-30 -mx-4 mb-4 px-3 pt-2 sm:top-16 sm:mx-0 sm:px-0">
        <div
          className={cn(
            'glass relative flex h-[3.75rem] items-center gap-2 rounded-full p-2 shadow-soft transition-shadow duration-500',
            pending && 'shadow-lift',
          )}
        >
          {/* loading hairline */}
          <span
            aria-hidden
            className={cn(
              'pointer-events-none absolute inset-x-8 bottom-0 h-px origin-right bg-sage-500 transition-[transform,opacity] duration-700 ease-silk',
              pending ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0',
            )}
          />

          {/* ─── phones: filter / sort / search ─── */}
          <div className="flex w-full items-center gap-2 sm:hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              {mobileSearch ? (
                <motion.div
                  key="search"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.28, ease: EASE }}
                  className="flex w-full items-center gap-2"
                >
                  {searchField(true)}
                  <button
                    type="button"
                    onClick={() => setMobileSearch(false)}
                    className="h-11 shrink-0 rounded-full px-3 text-[0.8125rem] text-ink-500"
                  >
                    بستن
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="actions"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.28, ease: EASE }}
                  className="flex w-full items-center gap-2"
                >
                  <FilterSheetTrigger activeCount={activeCount} onClick={() => setOpenFilters(true)} className="flex-1" />
                  <button
                    type="button"
                    onClick={() => setOpenSortSheet(true)}
                    className="flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-white px-3 text-[0.8125rem] font-medium text-ink-800 shadow-[inset_0_0_0_1px_var(--color-line)]"
                  >
                    <ArrowDownUp className="size-4 shrink-0" strokeWidth={1.7} />
                    <span className="truncate">{query.sort === 'popular' ? 'مرتب‌سازی' : sortLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileSearch(true)}
                    aria-label="جست‌وجو"
                    className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-ink-900 text-cream-50"
                  >
                    <Search className="size-4" strokeWidth={1.9} />
                    {query.q && <span className="absolute end-2 top-2 size-2 rounded-full bg-blush-300 ring-2 ring-ink-900" />}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ─── tablet / desktop ─── */}
          <div className="hidden w-full items-center gap-2 sm:flex">
            <div className="w-full max-w-sm">{searchField()}</div>
            <p className="hidden whitespace-nowrap px-2 text-[0.75rem] text-ink-400 md:block">
              <span className="font-semibold text-ink-900 fa-num">{num(resultCount)}</span> محصول
            </p>
            <div className="flex-1" />
            <DensityToggle />
            <div className="lg:hidden">
              <FilterSheetTrigger activeCount={activeCount} onClick={() => setOpenFilters(true)} />
            </div>
            <SortMenu value={query.sort} label={sortLabel} onPick={(k) => push({ sort: k })} />
          </div>
        </div>
      </div>

      {/* filter sheet (phones + tablets) */}
      <Sheet
        open={openFilters}
        onClose={() => setOpenFilters(false)}
        side="bottom"
        title="فیلتر محصولات"
        footer={
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={activeCount === 0}
              onClick={() => push({ colors: [], sizes: [], specs: {}, min: query.bounds.min, max: query.bounds.max, audience: null })}
              className="h-12 shrink-0 rounded-full px-5 text-[0.8125rem] font-medium text-ink-700 shadow-[inset_0_0_0_1px_var(--color-line)] transition-opacity disabled:opacity-40"
            >
              پاک کردن
            </button>
            <button
              type="button"
              onClick={() => setOpenFilters(false)}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink-900 text-[0.875rem] font-medium text-cream-50 shadow-lift"
            >
              {pending ? (
                <span className="flex items-center gap-2">
                  <span className="size-1.5 animate-pulse rounded-full bg-sage-300" />
                  در حال به‌روزرسانی…
                </span>
              ) : (
                <>
                  نمایش <span className="fa-num">{num(resultCount)}</span> محصول
                </>
              )}
            </button>
          </div>
        }
      >
        <div className="px-5 pb-3 pt-1">
          <FilterPanel query={query} base={base} variant="sheet" navigate={navigate} pending={pending} />
        </div>
      </Sheet>

      {/* sort sheet (phones) */}
      <Sheet open={openSortSheet} onClose={() => setOpenSortSheet(false)} side="bottom" title="مرتب‌سازی">
        <ul className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" role="listbox" aria-label="مرتب‌سازی">
          {SORT_OPTIONS.map((o) => {
            const active = query.sort === o.key;
            return (
              <li key={o.key}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    push({ sort: o.key as SortKey });
                    setOpenSortSheet(false);
                  }}
                  className={cn(
                    'flex h-14 w-full items-center justify-between rounded-2xl px-4 text-[0.875rem] transition-colors',
                    active ? 'bg-cream-200/80 font-semibold text-ink-900' : 'text-ink-600 active:bg-cream-200/60',
                  )}
                >
                  {o.label}
                  <span
                    className={cn(
                      'flex size-6 items-center justify-center rounded-full transition-colors',
                      active ? 'bg-ink-900 text-cream-50' : 'shadow-[inset_0_0_0_1.5px_var(--color-line)]',
                    )}
                  >
                    {active && <Check className="size-3.5" strokeWidth={2.6} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </>
  );
}

/* ───────────────────────── sort popover (≥sm) ───────────────────────── */
function SortMenu({ value, label, onPick }: { value: SortKey; label: string; onPick: (k: SortKey) => void }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="shrink-0">
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex h-11 items-center gap-2 rounded-full bg-ink-900 ps-4 pe-3.5 text-[0.8125rem] text-cream-50 transition-colors hover:bg-ink-800"
      >
        <ArrowDownUp className="size-3.5 opacity-70" strokeWidth={1.8} />
        <span className="max-w-[9rem] truncate">{label}</span>
        <ChevronDown className={cn('size-3.5 opacity-60 transition-transform duration-300', open && 'rotate-180')} strokeWidth={2} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            aria-label="مرتب‌سازی"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.22, ease: EASE }}
            style={{ transformOrigin: 'top left' }}
            className="absolute end-2 top-[calc(100%+0.5rem)] z-20 w-60 rounded-[22px] border border-line-soft bg-cream-50/95 p-1.5 shadow-float backdrop-blur-xl"
          >
            {SORT_OPTIONS.map((o) => {
              const active = value === o.key;
              return (
                <li key={o.key}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onPick(o.key);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex h-11 w-full items-center justify-between rounded-2xl px-3.5 text-[0.8125rem] transition-colors',
                      active ? 'bg-cream-200 font-semibold text-ink-900' : 'text-ink-600 hover:bg-cream-200/60',
                    )}
                  >
                    {o.label}
                    {active && <Check className="size-4 text-sage-600" strokeWidth={2.4} />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────────────────── grid density (desktop) ───────────────────────── */
function DensityToggle() {
  const view = useShopView();
  if (!view) return null;
  const opts = [
    { cols: 3 as const, label: 'نمای بزرگ', bars: 2 },
    { cols: 4 as const, label: 'نمای فشرده', bars: 3 },
  ];
  return (
    <div className="hidden h-11 items-center rounded-full bg-white/70 p-1 shadow-[inset_0_0_0_1px_var(--color-line)] lg:flex" role="group" aria-label="تراکم نمایش">
      {opts.map((o) => {
        const active = view.cols === o.cols;
        return (
          <button
            key={o.cols}
            type="button"
            onClick={() => view.setCols(o.cols)}
            aria-pressed={active}
            aria-label={o.label}
            title={o.label}
            className={cn('relative flex h-9 w-10 items-center justify-center rounded-full transition-colors', active ? 'text-ink-900' : 'text-ink-300 hover:text-ink-600')}
          >
            {active && (
              <motion.span layoutId="shop-density" transition={{ type: 'spring', stiffness: 420, damping: 34 }} className="absolute inset-0 rounded-full bg-cream-200" />
            )}
            <span className="relative flex gap-[3px]" aria-hidden>
              {Array.from({ length: o.bars }).map((_, i) => (
                <span key={i} className={cn('h-3.5 rounded-[2px] bg-current', o.bars === 2 ? 'w-[5px]' : 'w-[3.5px]')} />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ───────────────────────── active filter chips ───────────────────────── */
export function ActiveFilterChips({ query, base }: { query: ShopQuery; base: string }) {
  const router = useRouter();
  const { colors, sizes, specs } = useFacets();
  const push = (patch: Partial<ShopQuery>) => router.push(buildHref(base, query, patch), { scroll: false });
  const chips: { key: string; label: string; swatch?: { hex: string; image?: string }; onRemove: () => void }[] = [];

  query.colors.forEach((c) => {
    const co = colors.find((x) => x.key === c);
    chips.push({
      key: `c-${c}`,
      label: co?.name ?? c,
      swatch: co ? { hex: co.hex, image: co.swatch } : undefined,
      onRemove: () => push({ colors: query.colors.filter((x) => x !== c) }),
    });
  });
  query.sizes.forEach((s) =>
    chips.push({
      key: `s-${s}`,
      label: `سایز ${sizes.find((x) => x.key === s)?.label ?? s}`,
      onRemove: () => push({ sizes: query.sizes.filter((x) => x !== s) }),
    }),
  );
  for (const f of specs) {
    const picked = query.specs[String(f.id)] ?? [];
    picked.forEach((v) =>
      chips.push({
        key: `f-${f.id}-${v}`,
        label: `${f.title}: ${f.options.find((o) => o.value === v)?.label ?? v}`,
        onRemove: () => push({ specs: { ...query.specs, [String(f.id)]: picked.filter((x) => x !== v) } }),
      }),
    );
  }
  if (query.min > query.bounds.min || query.max < query.bounds.max)
    chips.push({
      key: 'price',
      label: `${money(query.min)} تا ${money(query.max)} تومان`,
      onRemove: () => push({ min: query.bounds.min, max: query.bounds.max }),
    });
  if (query.q) chips.push({ key: 'q', label: `«${query.q}»`, onRemove: () => push({ q: '' }) });
  if (query.audience)
    chips.push({ key: 'aud', label: AUDIENCE_LABELS[query.audience] ?? 'مخاطب', onRemove: () => push({ audience: null }) });

  if (!chips.length) return null;
  const total = activeFilterCount(query) + (query.q ? 1 : 0);

  return (
    <div className="no-scrollbar -mx-4 mb-5 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
      <AnimatePresence initial={false} mode="popLayout">
        {chips.map((c) => (
          <motion.button
            layout
            key={c.key}
            type="button"
            onClick={c.onRemove}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.24, ease: EASE }}
            aria-label={`حذف فیلتر ${c.label}`}
            className="group flex h-10 shrink-0 items-center gap-2 rounded-full bg-sage-50 ps-3 pe-2 text-[0.75rem] text-sage-700 shadow-[inset_0_0_0_1px_var(--color-sage-200)] transition-colors hover:bg-sage-100"
          >
            {c.swatch && (
              <span
                className="size-4 rounded-full shadow-[0_0_0_1px_rgba(58,50,44,.15)]"
                style={{ backgroundColor: c.swatch.hex, backgroundImage: c.swatch.image }}
              />
            )}
            <span className="whitespace-nowrap">{c.label}</span>
            <span className="flex size-6 items-center justify-center rounded-full bg-white/80 transition-colors group-hover:bg-white">
              <X className="size-3" strokeWidth={2.4} />
            </span>
          </motion.button>
        ))}
      </AnimatePresence>
      {total > 1 && (
        <button
          type="button"
          onClick={() => push({ colors: [], sizes: [], specs: {}, q: '', audience: null, min: query.bounds.min, max: query.bounds.max })}
          className="h-10 shrink-0 whitespace-nowrap rounded-full px-3 text-[0.75rem] text-ink-400 underline decoration-line underline-offset-4 transition-colors hover:text-ink-900"
        >
          پاک کردن همه
        </button>
      )}
    </div>
  );
}
