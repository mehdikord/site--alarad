'use client';

import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUp, ChevronDown, ListOrdered } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TocItem {
  id: string;
  /** leading section number, if the heading starts with one («۱.») */
  num: string | null;
  text: string;
}

const SILK = [0.22, 1, 0.36, 1] as const;

/** id of the section being read + reading progress (0..1) of the article */
function useScrollSpy(ids: string[], articleId: string) {
  const [active, setActive] = React.useState(ids[0] ?? '');
  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const line = window.innerHeight * 0.28;
      let current = ids[0] ?? '';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top - line <= 0) current = id;
      }
      // at the very bottom, the last section wins even if its heading never reaches the line
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = ids[ids.length - 1] ?? current;
      setActive(current);
      const article = document.getElementById(articleId);
      if (article) {
        const r = article.getBoundingClientRect();
        const total = r.height - window.innerHeight * 0.6;
        setProgress(Math.min(1, Math.max(0, (line - r.top) / Math.max(1, total))));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ids, articleId]);

  return { active, progress };
}

function useJump() {
  const reduce = useReducedMotion();
  return React.useCallback(
    (e: React.MouseEvent, id: string) => {
      const el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', `#${id}`);
    },
    [reduce],
  );
}

/** Sticky side table of contents with scroll-spy (desktop). */
export function TocDesktop({ items, articleId }: { items: TocItem[]; articleId: string }) {
  const ids = React.useMemo(() => items.map((i) => i.id), [items]);
  const { active, progress } = useScrollSpy(ids, articleId);
  const jump = useJump();

  return (
    <nav aria-label="فهرست مطالب" className="sticky top-28">
      <div className="flex items-center justify-between">
        <p className="text-[0.6875rem] font-semibold text-ink-400">فهرست مطالب</p>
        <span className="text-[0.625rem] tabular-nums text-ink-300">{new Intl.NumberFormat('fa-IR', { style: 'percent' }).format(Math.round(progress * 100) / 100)}</span>
      </div>
      <div className="relative mt-4">
        {/* progress rail */}
        <span aria-hidden className="absolute inset-y-0 start-[5px] w-px bg-line" />
        <motion.span
          aria-hidden
          className="absolute start-[5px] top-0 w-px origin-top bg-sage-500"
          style={{ height: '100%', scaleY: progress }}
        />
        <ol className="relative space-y-0.5">
          {items.map((it) => {
            const on = it.id === active;
            return (
              <li key={it.id}>
                <a
                  href={`#${it.id}`}
                  onClick={(e) => jump(e, it.id)}
                  aria-current={on ? 'location' : undefined}
                  className={cn(
                    'group relative flex items-baseline gap-3 rounded-xl py-2 pe-3 ps-6 text-[0.8125rem] leading-6 transition-colors duration-300',
                    on ? 'text-ink-900' : 'text-ink-400 hover:text-ink-800',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'absolute start-0 top-[0.95rem] size-[11px] rounded-full border-2 transition-[background-color,border-color,transform] duration-300',
                      on ? 'scale-100 border-sage-500 bg-cream-50' : 'scale-75 border-line bg-cream-50 group-hover:border-ink-200',
                    )}
                  />
                  {on && (
                    <motion.span layoutId="toc-active" className="absolute inset-0 -z-0 rounded-xl bg-sage-50" transition={{ type: 'spring', stiffness: 400, damping: 36 }} />
                  )}
                  {it.num && <span className="relative w-4 shrink-0 text-[0.6875rem] tabular-nums text-sage-600">{it.num}</span>}
                  <span className={cn('relative', on && 'font-semibold')}>{it.text}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="mt-6 inline-flex items-center gap-1.5 text-[0.6875rem] text-ink-400 transition-colors hover:text-ink-800"
      >
        <ArrowUp className="size-3.5" />
        بازگشت به بالا
      </a>
    </nav>
  );
}

/** Compact sticky bar with the current section; expands into the full list (phones / tablets). */
export function TocMobile({ items, articleId }: { items: TocItem[]; articleId: string }) {
  const ids = React.useMemo(() => items.map((i) => i.id), [items]);
  const { active, progress } = useScrollSpy(ids, articleId);
  const [open, setOpen] = React.useState(false);
  const jump = useJump();
  const current = items.find((i) => i.id === active) ?? items[0];
  const listId = React.useId();

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  if (!current) return null;
  return (
    <div className="sticky top-[4.5rem] z-30 -mx-1 mb-8 lg:hidden">
      <div className="glass overflow-hidden rounded-[22px] shadow-lift">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={listId}
          className="flex min-h-[52px] w-full items-center gap-3 px-4 text-start"
        >
          <ListOrdered className="size-4 shrink-0 text-sage-600" strokeWidth={1.8} />
          <span className="min-w-0 flex-1">
            <span className="block text-[0.625rem] text-ink-400">فهرست مطالب</span>
            <span className="block truncate text-[0.8125rem] font-semibold text-ink-900">
              {current.num && <span className="me-1.5 text-sage-600">{current.num}</span>}
              {current.text}
            </span>
          </span>
          <ChevronDown className={cn('size-4 shrink-0 text-ink-400 transition-transform duration-300 ease-silk', open && 'rotate-180')} />
        </button>
        <span aria-hidden className="block h-0.5 w-full bg-line-soft">
          <motion.span className="block h-full origin-right bg-sage-500" style={{ scaleX: progress }} />
        </span>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              id={listId}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: SILK }}
              className="max-h-[55vh] overflow-y-auto overscroll-contain"
            >
              <ol className="p-2">
                {items.map((it) => {
                  const on = it.id === active;
                  return (
                    <li key={it.id}>
                      <a
                        href={`#${it.id}`}
                        onClick={(e) => {
                          setOpen(false);
                          jump(e, it.id);
                        }}
                        aria-current={on ? 'location' : undefined}
                        className={cn(
                          'flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.8125rem] transition-colors',
                          on ? 'bg-sage-50 font-semibold text-ink-900' : 'text-ink-600 active:bg-cream-200',
                        )}
                      >
                        {it.num && <span className="w-4 shrink-0 text-[0.6875rem] text-sage-600">{it.num}</span>}
                        <span className="min-w-0 flex-1">{it.text}</span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
