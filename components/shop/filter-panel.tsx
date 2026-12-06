'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { useFacets } from '@/components/shop/facets';
import { money, num, toLatinDigits } from '@/lib/format';
import { cn } from '@/lib/utils';
import { AUDIENCE_LABELS, activeFilterCount, buildHref, type ShopQuery, type SpecFacet } from '@/lib/shop';

const EASE = [0.22, 1, 0.36, 1] as const;

/* ───────────────────────── option controls ───────────────────────── */

/** Multi-select colour swatches — circles with their names underneath */
function ColorFilter({ selected, onToggle }: { selected: string[]; onToggle: (c: string) => void }) {
  const { colors } = useFacets();
  return (
    <div className="grid grid-cols-4 gap-x-1 gap-y-3 @xs:grid-cols-5">
      {colors.map((c) => {
        const active = selected.includes(c.key);
        return (
          <button
            key={c.key}
            type="button"
            onClick={() => onToggle(c.key)}
            aria-pressed={active}
            aria-label={`رنگ ${c.name}`}
            className="group flex min-w-0 flex-col items-center gap-1.5 rounded-xl py-1"
          >
            <span
              className={cn(
                'relative flex size-9 items-center justify-center rounded-full transition-[box-shadow,transform] duration-300 ease-silk',
                active
                  ? 'shadow-[0_0_0_2px_var(--color-cream-50),0_0_0_3.5px_var(--color-ink-900)]'
                  : 'shadow-[0_0_0_1px_rgba(58,50,44,.12)] group-hover:scale-105',
              )}
            >
              <span className="absolute inset-0 rounded-full" style={{ backgroundColor: c.hex, backgroundImage: c.swatch }} />
              <AnimatePresence>
                {active && (
                  <motion.span
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.4, opacity: 0 }}
                    transition={{ duration: 0.22, ease: EASE }}
                    className="absolute -end-1 -top-1 flex size-4 items-center justify-center rounded-full bg-ink-900 text-cream-50"
                  >
                    <Check className="size-2.5" strokeWidth={3.2} />
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            <span className={cn('w-full truncate text-center text-[0.6875rem]', active ? 'font-medium text-ink-900' : 'text-ink-500')}>
              {c.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ChipGroup({
  options,
  selected,
  onToggle,
}: {
  options: { value: string; label: string; count?: number }[];
  selected: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = selected.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onToggle(o.value)}
            aria-pressed={active}
            className={cn(
              'flex h-11 min-w-12 items-center justify-center gap-1.5 rounded-full px-4 text-[0.75rem] transition-[background-color,color,box-shadow] duration-300 ease-silk lg:h-10',
              active
                ? 'bg-ink-900 text-cream-50 shadow-[0_8px_18px_-10px_rgba(48,44,41,.6)]'
                : 'bg-white text-ink-600 shadow-[inset_0_0_0_1px_var(--color-line)] hover:shadow-[inset_0_0_0_1px_var(--color-sage-400)]',
            )}
          >
            {o.label}
            {typeof o.count === 'number' && (
              <span className={cn('text-[0.625rem] fa-num', active ? 'text-cream-50/55' : 'text-ink-300')}>{num(o.count)}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

const thumb =
  'pointer-events-none absolute inset-0 w-full appearance-none bg-transparent ' +
  '[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[5px] [&::-webkit-slider-thumb]:border-ink-900 [&::-webkit-slider-thumb]:bg-cream-50 [&::-webkit-slider-thumb]:shadow-[0_4px_10px_-2px_rgba(48,44,41,.35)] ' +
  '[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[5px] [&::-moz-range-thumb]:border-ink-900 [&::-moz-range-thumb]:bg-cream-50';

/** Dual price range using two native sliders (fully accessible, no heavy lib). */
function PriceFilter({ min, max, onChange }: { min: number; max: number; onChange: (min: number, max: number) => void }) {
  const step = 10_000;
  const { bounds: PRICE_BOUNDS } = useFacets();
  const [lo, setLo] = React.useState(min);
  const [hi, setHi] = React.useState(max);

  React.useEffect(() => {
    setLo(min);
    setHi(max);
  }, [min, max]);

  const commit = (a: number, b: number) => onChange(Math.min(a, b), Math.max(a, b));
  const span = Math.max(1, PRICE_BOUNDS.max - PRICE_BOUNDS.min);
  const pct = (v: number) => ((v - PRICE_BOUNDS.min) / span) * 100;

  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: 'از', value: lo },
          { label: 'تا', value: hi },
        ].map((b) => (
          <div key={b.label} className="rounded-2xl bg-white px-3.5 py-2 shadow-[inset_0_0_0_1px_var(--color-line)]">
            <p className="text-[0.625rem] text-ink-300">{b.label}</p>
            <p className="text-[0.8125rem] font-semibold text-ink-900 fa-num">
              {money(b.value)} <span className="text-[0.625rem] font-normal text-ink-400">تومان</span>
            </p>
          </div>
        ))}
      </div>
      <div className="relative mt-3 h-11">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-cream-300" />
        <div
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-ink-900"
          style={{ right: `${pct(lo)}%`, left: `${100 - pct(hi)}%` }}
        />
        <input
          type="range"
          min={PRICE_BOUNDS.min}
          max={PRICE_BOUNDS.max}
          step={step}
          value={lo}
          aria-label="حداقل قیمت"
          onChange={(e) => setLo(Math.min(+e.target.value, hi - step))}
          onPointerUp={() => commit(lo, hi)}
          onKeyUp={() => commit(lo, hi)}
          className={thumb}
        />
        <input
          type="range"
          min={PRICE_BOUNDS.min}
          max={PRICE_BOUNDS.max}
          step={step}
          value={hi}
          aria-label="حداکثر قیمت"
          onChange={(e) => setHi(Math.max(+e.target.value, lo + step))}
          onPointerUp={() => commit(lo, hi)}
          onKeyUp={() => commit(lo, hi)}
          className={thumb}
        />
      </div>
      <div className="flex justify-between text-[0.625rem] text-ink-300 fa-num">
        <span>{money(PRICE_BOUNDS.min)}</span>
        <span>{money(PRICE_BOUNDS.max)}</span>
      </div>
    </div>
  );
}

/* ───────────────────────── grouped, collapsible section ───────────────────────── */

function FilterGroup({
  title,
  count = 0,
  defaultOpen = true,
  children,
}: {
  title: string;
  count?: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  const id = React.useId();
  return (
    <section className="border-b border-line-soft last:border-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-start"
      >
        <span className="flex items-center gap-2 text-[0.8125rem] font-semibold text-ink-900">
          {title}
          {count > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-sage-500 px-1.5 text-[0.625rem] font-medium text-white fa-num">
              {num(count)}
            </span>
          )}
        </span>
        <ChevronDown
          className={cn('size-4 text-ink-300 transition-transform duration-400 ease-silk', open && 'rotate-180')}
          strokeWidth={1.8}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.34, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="pb-5 pt-0.5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ───────────────────────── panel ───────────────────────── */

export function FilterPanel({
  query,
  base,
  variant = 'sidebar',
  navigate,
  pending: pendingProp,
}: {
  query: ShopQuery;
  base: string;
  /** kept for API compatibility */
  resultCount?: number;
  variant?: 'sidebar' | 'sheet';
  /** optional navigation override (the mobile sheet shares its transition with the footer) */
  navigate?: (href: string) => void;
  pending?: boolean;
}) {
  const router = useRouter();
  const [ownPending, startTransition] = React.useTransition();
  const pending = pendingProp ?? ownPending;
  const { specs: specFacets, sizes } = useFacets();

  const push = (patch: Partial<ShopQuery>) => {
    const href = buildHref(base, query, patch);
    if (navigate) navigate(href);
    else startTransition(() => router.push(href, { scroll: false }));
  };

  const toggle = (key: 'colors' | 'sizes', value: string) => {
    const current = query[key];
    push({ [key]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value] } as Partial<ShopQuery>);
  };

  const toggleSpec = (id: number, value: string) => {
    const current = query.specs[String(id)] ?? [];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    push({ specs: { ...query.specs, [String(id)]: next } });
  };

  const activeCount = activeFilterCount(query);
  const priceActive = query.min > query.bounds.min || query.max < query.bounds.max;

  return (
    <div className="@container" aria-busy={pending}>
      {variant === 'sidebar' && (
        <div className="flex items-center justify-between pb-2">
          <p className="flex items-center gap-2 text-[0.9375rem] font-bold text-ink-900">
            فیلترها
            <span
              className={cn('size-1.5 rounded-full bg-sage-500 transition-opacity duration-300', pending ? 'animate-pulse opacity-100' : 'opacity-0')}
              aria-hidden
            />
          </p>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => push({ colors: [], sizes: [], specs: {}, min: query.bounds.min, max: query.bounds.max, audience: null })}
              className="flex h-9 items-center rounded-full px-3 text-[0.6875rem] text-sage-700 transition-colors hover:bg-sage-50"
            >
              پاک کردن ({num(activeCount)})
            </button>
          )}
        </div>
      )}

      <FilterGroup title="مخاطب" count={query.audience ? 1 : 0}>
        <ChipGroup
          options={Object.entries(AUDIENCE_LABELS).map(([value, label]) => ({ value, label }))}
          selected={query.audience ? [query.audience] : []}
          onToggle={(key) => push({ audience: query.audience === key ? null : (key as ShopQuery['audience']) })}
        />
      </FilterGroup>

      <FilterGroup title="رنگ" count={query.colors.length}>
        <ColorFilter selected={query.colors} onToggle={(c) => toggle('colors', c)} />
      </FilterGroup>

      <FilterGroup title="سایز" count={query.sizes.length}>
        <ChipGroup
          options={sizes.map((s) => ({ value: s.key, label: s.label }))}
          selected={query.sizes}
          onToggle={(s) => toggle('sizes', s)}
        />
      </FilterGroup>

      <FilterGroup title="محدودهٔ قیمت" count={priceActive ? 1 : 0}>
        <PriceFilter min={query.min} max={query.max} onChange={(min, max) => push({ min, max })} />
      </FilterGroup>

      {specFacets.map((f: SpecFacet) => (
        <FilterGroup key={f.id} title={f.title} count={(query.specs[String(f.id)] ?? []).length} defaultOpen={variant === 'sheet' || specFacets.length <= 2}>
          <ChipGroup options={f.options} selected={query.specs[String(f.id)] ?? []} onToggle={(v) => toggleSpec(f.id, v)} />
        </FilterGroup>
      ))}
    </div>
  );
}

/** Filter button with an active-count badge (used in the toolbar) */
export function FilterSheetTrigger({
  activeCount,
  onClick,
  className,
}: {
  activeCount: number;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex h-11 items-center justify-center gap-2 rounded-full bg-white px-4 text-[0.8125rem] font-medium text-ink-800 shadow-[inset_0_0_0_1px_var(--color-line)] transition-shadow hover:shadow-[inset_0_0_0_1px_var(--color-sage-400)]',
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
        <path d="M4 7h10M18 7h2M4 17h2M10 17h10" strokeLinecap="round" />
        <circle cx="16" cy="7" r="2" />
        <circle cx="8" cy="17" r="2" />
      </svg>
      فیلتر
      {activeCount > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-sage-500 px-1.5 text-[0.625rem] text-white fa-num">
          {num(activeCount)}
        </span>
      )}
    </button>
  );
}

export { toLatinDigits };
