'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Clock3, CornerDownLeft, Flame, LayoutGrid, Loader2, Search, SearchX, X } from 'lucide-react';
import type { CategoryNode } from '@/lib/types';
import { money, num } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PLACEHOLDER_BLUR } from '@/lib/images';

const EASE = [0.22, 1, 0.36, 1] as const;
const RECENT_KEY = 'alarad:recent-searches';
const POPULAR = ['جوراب نخی', 'جوراب‌شلواری شفاف', 'اسکرانچی ابریشم', 'شورت بی‌درز', 'جوراب ساق بلند', 'کش مو'];

interface Hit {
  slug: string;
  name: string;
  subtitle?: string;
  category: string;
  price: number;
  compareAtPrice: number | null;
  image: string | null;
  blur: string | null;
  colors: string[];
  inStock: boolean;
}
interface CatHit {
  slug: string;
  name: string;
  image: string | null;
  productCount: number;
}
interface Result {
  products: Hit[];
  categories: CatHit[];
  total: number;
}

/* ───────────── open/close state shared by the header, tab bar, shortcuts ───────────── */
const SearchCtx = React.createContext<{ open: () => void }>({ open: () => {} });
export const useSearchModal = () => React.useContext(SearchCtx);

export function SearchProvider({ categories, children }: { categories: CategoryNode[]; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const value = React.useMemo(() => ({ open: () => setOpen(true) }), []);

  // ⌘K / Ctrl+K anywhere, "/" when not typing
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <SearchCtx.Provider value={value}>
      {children}
      <SearchModal open={open} onClose={() => setOpen(false)} categories={categories} />
    </SearchCtx.Provider>
  );
}

/* ─────────────────────────────── modal ─────────────────────────────── */
function SearchModal({ open, onClose, categories }: { open: boolean; onClose: () => void; categories: CategoryNode[] }) {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const [q, setQ] = React.useState('');
  const [result, setResult] = React.useState<Result | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const [recent, setRecent] = React.useState<string[]>([]);
  const term = q.trim();

  /* lifecycle: lock scroll, restore focus, load recent searches */
  React.useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    try {
      setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]').slice(0, 6));
    } catch {
      setRecent([]);
    }
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [open]);

  /* debounced live search */
  React.useEffect(() => {
    if (term.length < 2) {
      setResult(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const data = (await r.json()) as Result & { ok: boolean };
        if (data.ok) {
          setResult({ products: data.products, categories: data.categories, total: data.total });
          setActive(0);
        }
      } catch {
        /* aborted or offline — keep the previous result */
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [term]);

  const remember = (value: string) => {
    const v = value.trim();
    if (!v) return;
    const next = [v, ...recent.filter((r) => r !== v)].slice(0, 6);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      /* storage full / private mode */
    }
  };

  const close = () => {
    onClose();
    setTimeout(() => {
      setQ('');
      setResult(null);
    }, 300);
  };

  const go = (href: string, rememberTerm?: string) => {
    if (rememberTerm) remember(rememberTerm);
    close();
    router.push(href);
  };

  const searchAll = (value = term) => go(value ? `/shop?q=${encodeURIComponent(value)}` : '/shop', value);

  /* keyboard navigation across product hits (+ the "all results" row) */
  const hits = result?.products ?? [];
  const rowCount = hits.length + (term ? 1 : 0);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.target !== inputRef.current) return;
    if (e.key === 'ArrowDown' && rowCount) {
      e.preventDefault();
      setActive((a) => (a + 1) % rowCount);
    } else if (e.key === 'ArrowUp' && rowCount) {
      e.preventDefault();
      setActive((a) => (a - 1 + rowCount) % rowCount);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (active < hits.length && hits[active]) go(`/product/${hits[active].slug}`, term);
      else searchAll();
    }
  };

  React.useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-row="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const roots = categories.slice(0, 6);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[120]" role="dialog" aria-modal="true" aria-label="جست‌وجو در الارادشاپ" onKeyDown={onKeyDown}>
          <motion.div
            className="absolute inset-0 bg-night-950/40 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={close}
          />

          <motion.div
            initial={{ opacity: 0, y: -24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.98 }}
            transition={{ duration: 0.42, ease: EASE }}
            className="relative mx-auto flex h-dvh w-full max-w-[760px] flex-col overflow-hidden bg-cream-50 shadow-float sm:mt-[9vh] sm:h-auto sm:max-h-[78vh] sm:w-[calc(100%-2rem)] sm:rounded-[28px] sm:border sm:border-white/70"
          >
            {/* input */}
            <div className="relative border-b border-line-soft px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:py-4">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink-900 text-cream-50 sm:size-11">
                  {loading ? <Loader2 className="size-[1.1rem] animate-spin" strokeWidth={2} /> : <Search className="size-[1.1rem]" strokeWidth={2} />}
                </span>
                <input
                  ref={inputRef}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="دنبال چه می‌گردید؟"
                  aria-label="عبارت جست‌وجو"
                  role="combobox"
                  aria-expanded={!!result}
                  aria-controls="search-results"
                  aria-activedescendant={result ? `search-row-${active}` : undefined}
                  enterKeyHint="search"
                  className="h-11 min-w-0 flex-1 bg-transparent text-[1.0625rem] font-medium text-ink-900 outline-none placeholder:font-normal placeholder:text-ink-300 sm:text-[1.25rem]"
                />
                {q && (
                  <button
                    type="button"
                    onClick={() => {
                      setQ('');
                      inputRef.current?.focus();
                    }}
                    className="flex size-8 items-center justify-center rounded-full bg-cream-200 text-ink-500 transition-colors hover:bg-cream-300 hover:text-ink-900"
                    aria-label="پاک کردن"
                  >
                    <X className="size-3.5" strokeWidth={2.2} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={close}
                  className="flex h-8 shrink-0 items-center rounded-lg border border-line px-2.5 text-[0.6875rem] text-ink-400 transition-colors hover:border-ink-300 hover:text-ink-900"
                  aria-label="بستن جست‌وجو"
                >
                  <span className="hidden sm:inline">Esc</span>
                  <X className="size-4 sm:hidden" strokeWidth={1.8} />
                </button>
              </div>
              {/* progress hairline */}
              <span
                className={cn(
                  'absolute inset-x-0 bottom-0 h-px origin-right bg-gradient-to-l from-sage-400 via-blush-300 to-transparent transition-transform duration-700 ease-silk',
                  loading ? 'scale-x-100' : 'scale-x-0',
                )}
              />
            </div>

            {/* body */}
            <div ref={listRef} id="search-results" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5" role="listbox">
              {term.length < 2 ? (
                <IdleState
                  recent={recent}
                  onPick={(t) => setQ(t)}
                  onClearRecent={() => {
                    setRecent([]);
                    localStorage.removeItem(RECENT_KEY);
                  }}
                  categories={roots}
                  onNavigate={(href) => go(href)}
                />
              ) : !result && loading ? (
                <ResultSkeleton />
              ) : result && result.products.length === 0 && result.categories.length === 0 ? (
                <NoResults term={term} onPick={(t) => setQ(t)} />
              ) : result ? (
                <div className="space-y-5">
                  {result.categories.length > 0 && (
                    <div>
                      <GroupLabel>دسته‌ها</GroupLabel>
                      <div className="flex flex-wrap gap-2 px-1">
                        {result.categories.map((c) => (
                          <Link
                            key={c.slug}
                            href={`/shop/${c.slug}`}
                            onClick={() => (remember(term), close())}
                            className="group flex items-center gap-2 rounded-full border border-line bg-white py-1 pe-3.5 ps-1 text-[0.8125rem] text-ink-800 transition-all duration-300 hover:border-sage-400 hover:shadow-soft"
                          >
                            <span className="relative size-7 overflow-hidden rounded-full bg-cream-200">
                              {c.image && <Image src={c.image} alt="" fill sizes="28px" className="object-cover" />}
                            </span>
                            {c.name}
                            <span className="text-[0.6875rem] text-ink-300">{num(c.productCount)}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.products.length > 0 && (
                    <div>
                      <GroupLabel>محصولات</GroupLabel>
                      <ul className="space-y-1">
                        {result.products.map((p, i) => (
                          <motion.li
                            key={p.slug}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.35, delay: i * 0.035, ease: EASE }}
                          >
                            <Link
                              id={`search-row-${i}`}
                              data-row={i}
                              role="option"
                              aria-selected={active === i}
                              href={`/product/${p.slug}`}
                              onMouseEnter={() => setActive(i)}
                              onClick={() => (remember(term), close())}
                              className={cn(
                                'relative flex items-center gap-3.5 rounded-2xl p-2 pe-3 transition-colors duration-200',
                                active === i ? 'bg-cream-200/80' : 'hover:bg-cream-100',
                              )}
                            >
                              {active === i && (
                                <motion.span layoutId="search-active" className="absolute inset-y-3 start-0 w-[3px] rounded-full bg-sage-500" transition={{ duration: 0.25, ease: EASE }} />
                              )}
                              <span className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden rounded-xl bg-cream-200 sm:w-16">
                                {p.image && (
                                  <Image src={p.image} alt="" fill sizes="64px" placeholder="blur" blurDataURL={p.blur ?? PLACEHOLDER_BLUR} className="object-cover" />
                                )}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-[0.6875rem] text-sage-600">{p.category}</span>
                                <span className="mt-0.5 line-clamp-1 block text-[0.875rem] font-medium text-ink-900">
                                  <Highlight text={p.name} term={term} />
                                </span>
                                <span className="mt-1 flex items-center gap-2">
                                  <span className="flex -space-x-1 space-x-reverse">
                                    {p.colors.map((hex, ci) => (
                                      <span key={ci} className="size-3 rounded-full border border-white shadow-[0_0_0_0.5px_rgba(58,50,44,.15)]" style={{ backgroundColor: hex }} />
                                    ))}
                                  </span>
                                  {!p.inStock && <span className="text-[0.625rem] text-ink-300">ناموجود</span>}
                                </span>
                              </span>
                              <span className="shrink-0 text-end">
                                <span className="block text-[0.875rem] font-semibold text-ink-900">
                                  {money(p.price)}
                                  <span className="ms-1 text-[0.625rem] font-normal text-ink-400">تومان</span>
                                </span>
                                {p.compareAtPrice && p.compareAtPrice > p.price && (
                                  <span className="block text-[0.6875rem] text-ink-300 line-through">{money(p.compareAtPrice)}</span>
                                )}
                              </span>
                            </Link>
                          </motion.li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <button
                    type="button"
                    data-row={hits.length}
                    id={`search-row-${hits.length}`}
                    role="option"
                    aria-selected={active === hits.length}
                    onMouseEnter={() => setActive(hits.length)}
                    onClick={() => searchAll()}
                    className={cn(
                      'group flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-start transition-all duration-300',
                      active === hits.length ? 'border-ink-900 bg-ink-900 text-cream-50' : 'border-line bg-white text-ink-800 hover:border-ink-300',
                    )}
                  >
                    <span className="text-[0.8125rem]">
                      مشاهدهٔ همهٔ {num(result.total)} نتیجه برای <b className="font-semibold">«{term}»</b>
                    </span>
                    <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-1" strokeWidth={2} />
                  </button>
                </div>
              ) : null}
            </div>

            {/* footer hints (desktop) */}
            <div className="hidden items-center justify-between border-t border-line-soft bg-cream-100/60 px-6 py-2.5 text-[0.6875rem] text-ink-400 sm:flex">
              <span className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <Kbd>↑</Kbd>
                  <Kbd>↓</Kbd> جابه‌جایی
                </span>
                <span className="flex items-center gap-1">
                  <Kbd>
                    <CornerDownLeft className="size-3" />
                  </Kbd>
                  انتخاب
                </span>
              </span>
              <span className="flex items-center gap-1">
                میان‌بر جست‌وجو <Kbd>Ctrl</Kbd>
                <Kbd>K</Kbd>
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ─────────────────────────────── parts ─────────────────────────────── */
function IdleState({
  recent,
  onPick,
  onClearRecent,
  categories,
  onNavigate,
}: {
  recent: string[];
  onPick: (t: string) => void;
  onClearRecent: () => void;
  categories: CategoryNode[];
  onNavigate: (href: string) => void;
}) {
  return (
    <div className="space-y-6">
      {recent.length > 0 && (
        <div>
          <div className="flex items-center justify-between">
            <GroupLabel icon={<Clock3 className="size-3.5" strokeWidth={1.8} />}>جست‌وجوهای اخیر</GroupLabel>
            <button type="button" onClick={onClearRecent} className="mb-2 px-2 text-[0.6875rem] text-ink-400 transition-colors hover:text-ink-900">
              پاک کردن
            </button>
          </div>
          <div className="flex flex-wrap gap-2 px-1">
            {recent.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onPick(t)}
                className="flex h-9 items-center gap-1.5 rounded-full bg-cream-200/80 px-3.5 text-[0.8125rem] text-ink-700 transition-colors hover:bg-cream-300"
              >
                <Clock3 className="size-3 text-ink-300" strokeWidth={2} />
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <GroupLabel icon={<Flame className="size-3.5" strokeWidth={1.8} />}>جست‌وجوهای پرطرفدار</GroupLabel>
        <div className="flex flex-wrap gap-2 px-1">
          {POPULAR.map((t, i) => (
            <motion.button
              key={t}
              type="button"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.05 + i * 0.03, ease: EASE }}
              onClick={() => onPick(t)}
              className="h-9 rounded-full border border-line bg-white px-3.5 text-[0.8125rem] text-ink-700 transition-all duration-300 hover:-translate-y-0.5 hover:border-sage-400 hover:text-sage-700 hover:shadow-soft"
            >
              {t}
            </motion.button>
          ))}
        </div>
      </div>

      {categories.length > 0 && (
        <div>
          <GroupLabel icon={<LayoutGrid className="size-3.5" strokeWidth={1.8} />}>مرور دسته‌ها</GroupLabel>
          <div className="grid grid-cols-2 gap-2.5 px-1 sm:grid-cols-3">
            {categories.map((c, i) => (
              <motion.button
                key={c.slug}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.1 + i * 0.04, ease: EASE }}
                onClick={() => onNavigate(`/shop/${c.slug}`)}
                className="group relative flex h-20 items-end overflow-hidden rounded-2xl bg-cream-200 p-3 text-start sm:h-24"
              >
                {c.image && (
                  <Image src={c.image} alt="" fill sizes="(max-width:640px) 45vw, 220px" className="object-cover transition-transform duration-700 ease-silk group-hover:scale-110" />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-night-950/70 via-night-950/15 to-transparent" />
                <span className="relative">
                  <span className="block text-[0.8125rem] font-semibold text-cream-50">{c.name}</span>
                  <span className="block text-[0.625rem] text-cream-200/80">{num(c.productCount)} محصول</span>
                </span>
              </motion.button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function NoResults({ term, onPick }: { term: string; onPick: (t: string) => void }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-cream-200 text-ink-400">
        <SearchX className="size-7" strokeWidth={1.4} />
      </span>
      <p className="mt-4 text-[0.9375rem] font-semibold text-ink-900">برای «{term}» چیزی پیدا نکردیم</p>
      <p className="mt-1 max-w-xs text-[0.8125rem] leading-7 text-ink-500">املای عبارت را بررسی کنید یا یکی از این‌ها را امتحان کنید:</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {POPULAR.slice(0, 4).map((t) => (
          <button key={t} type="button" onClick={() => onPick(t)} className="h-9 rounded-full border border-line bg-white px-3.5 text-[0.8125rem] text-ink-700 hover:border-sage-400">
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div className="space-y-2">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3.5 p-2">
          <div className="skeleton aspect-[4/5] w-14 rounded-xl sm:w-16" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-2.5 w-16 rounded-full" />
            <div className="skeleton h-3.5 w-2/3 rounded-full" />
          </div>
          <div className="skeleton h-3.5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function GroupLabel({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <p className="mb-2 flex items-center gap-1.5 px-2 text-[0.6875rem] font-semibold tracking-wide text-ink-400">
      {icon}
      {children}
    </p>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-line bg-white px-1 font-sans text-[0.625rem] text-ink-500 shadow-[0_1px_0_var(--color-line)]">
      {children}
    </kbd>
  );
}

/** wraps the first occurrence of the query in a soft highlight */
function Highlight({ text, term }: { text: string; term: string }) {
  const i = text.indexOf(term);
  if (!term || i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-sage-100 px-0.5 text-sage-700">{text.slice(i, i + term.length)}</mark>
      {text.slice(i + term.length)}
    </>
  );
}
