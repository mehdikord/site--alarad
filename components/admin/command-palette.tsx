'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CornerDownLeft, Search, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { NAV, QUICK_ACTIONS } from '@/components/admin/nav';

type Entry = { href: string; label: string; group: string; icon?: React.ElementType; keywords?: string };

const ENTRIES: Entry[] = [
  ...QUICK_ACTIONS.map((a) => ({ ...a, group: 'اقدام سریع', icon: Sparkles })),
  ...NAV.flatMap((g) => g.items.map((i) => ({ href: i.href, label: i.label, icon: i.icon, keywords: i.keywords, group: g.title ?? 'عمومی' }))),
];

const norm = (s: string) => s.replace(/[ىي]/g, 'ی').replace(/ك/g, 'ک').replace(/‌/g, ' ').toLowerCase();

/** ⌘K / Ctrl+K navigator */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = React.useState('');
  const [index, setIndex] = React.useState(0);
  const listRef = React.useRef<HTMLDivElement>(null);

  const results = React.useMemo(() => {
    const t = norm(q.trim());
    if (!t) return ENTRIES;
    return ENTRIES.filter((e) => norm(`${e.label} ${e.keywords ?? ''} ${e.group}`).includes(t));
  }, [q]);

  React.useEffect(() => {
    if (open) {
      setQ('');
      setIndex(0);
    }
  }, [open]);
  React.useEffect(() => setIndex(0), [q]);
  React.useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  const go = (e?: Entry) => {
    if (!e) return;
    onClose();
    router.push(e.href);
  };

  let lastGroup = '';
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[130] flex items-start justify-center px-4 pt-[12vh]" dir="rtl">
          <motion.div className="absolute inset-0 bg-ink-900/30 backdrop-blur-[3px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="جست‌وجو در پنل"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 460, damping: 36 }}
            className="relative w-full max-w-[560px] overflow-hidden rounded-3xl border border-line-soft bg-white shadow-[0_30px_80px_-30px_rgba(48,44,41,.5)]"
          >
            <div className="flex items-center gap-3 border-b border-line-soft px-4">
              <Search className="size-[18px] shrink-0 text-ink-300" strokeWidth={1.8} />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setIndex((i) => Math.min(results.length - 1, i + 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setIndex((i) => Math.max(0, i - 1));
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    go(results[index]);
                  } else if (e.key === 'Escape') onClose();
                }}
                placeholder="کجا برویم؟ بخش یا کاری را جست‌وجو کنید…"
                className="h-14 flex-1 bg-transparent text-[0.875rem] text-ink-900 outline-none placeholder:text-ink-300"
                role="combobox"
                aria-expanded="true"
                aria-controls="cmdk-list"
                aria-activedescendant={`cmdk-${index}`}
              />
              <kbd className="rounded-md border border-line px-1.5 py-0.5 font-sans text-[0.625rem] text-ink-400">Esc</kbd>
            </div>
            <div ref={listRef} id="cmdk-list" role="listbox" className="max-h-[52vh] overflow-y-auto p-2">
              {results.length === 0 && <p className="px-3 py-10 text-center text-[0.8125rem] text-ink-400">نتیجه‌ای پیدا نشد.</p>}
              {results.map((e, i) => {
                const header = e.group !== lastGroup ? e.group : null;
                lastGroup = e.group;
                const Icon = e.icon ?? ArrowLeft;
                return (
                  <React.Fragment key={`${e.href}-${i}`}>
                    {header && <p className="px-3 pb-1 pt-3 text-[0.625rem] font-medium text-ink-300 first:pt-1">{header}</p>}
                    <button
                      id={`cmdk-${i}`}
                      data-index={i}
                      role="option"
                      aria-selected={i === index}
                      onMouseMove={() => setIndex(i)}
                      onClick={() => go(e)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-[0.8125rem] transition-colors',
                        i === index ? 'bg-cream-100 text-ink-900' : 'text-ink-600',
                      )}
                    >
                      <span className={cn('flex size-8 items-center justify-center rounded-lg border', i === index ? 'border-sage-200 bg-white text-sage-700' : 'border-line-soft text-ink-400')}>
                        <Icon className="size-4" strokeWidth={1.8} />
                      </span>
                      <span className="flex-1">{e.label}</span>
                      {i === index && <CornerDownLeft className="size-3.5 text-ink-300" />}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
            <div className="flex items-center gap-4 border-t border-line-soft bg-cream-50/70 px-4 py-2 text-[0.625rem] text-ink-400">
              <span>↑ ↓ جابه‌جایی</span>
              <span>Enter رفتن</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
