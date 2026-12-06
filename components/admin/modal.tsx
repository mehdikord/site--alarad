'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ───────────────────────── context ───────────────────────── */

const ModalCtx = React.createContext<{ close: () => void } | null>(null);
/** inside a modal: `useModal()?.close()` */
export const useModal = () => React.useContext(ModalCtx);

/* ───────────────────────── scroll lock (ref-counted for stacked modals) ───────────────────────── */

let locks = 0;
function lockScroll() {
  if (locks++ === 0) {
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (gap > 0) document.body.style.paddingInlineEnd = `${gap}px`;
  }
}
function unlockScroll() {
  if (--locks <= 0) {
    locks = 0;
    document.body.style.overflow = '';
    document.body.style.paddingInlineEnd = '';
  }
}

const FOCUSABLE = 'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';

const SIZES = {
  sm: 'max-w-[420px]',
  md: 'max-w-[560px]',
  lg: 'max-w-[760px]',
  xl: 'max-w-[1000px]',
  full: 'max-w-[1240px] h-[min(88dvh,860px)]',
} as const;

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  size?: keyof typeof SIZES;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** prevent closing (e.g. while saving) */
  locked?: boolean;
  /** remove body padding (custom layouts) */
  bare?: boolean;
  className?: string;
  icon?: React.ReactNode;
}

/**
 * Accessible dialog: portal, focus trap + restore, Esc / backdrop to close,
 * scroll lock, reduced-motion aware spring.
 */
export function Modal({ open, onClose, title, description, size = 'md', children, footer, locked, bare, className, icon }: ModalProps) {
  const [mounted, setMounted] = React.useState(false);
  const panel = React.useRef<HTMLDivElement>(null);
  const restore = React.useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const titleId = React.useId();
  const descId = React.useId();
  const lockedRef = React.useRef(locked);
  lockedRef.current = locked;
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;

  React.useEffect(() => setMounted(true), []);

  React.useEffect(() => {
    if (!open) return;
    restore.current = document.activeElement as HTMLElement | null;
    lockScroll();
    const t = window.setTimeout(() => {
      const el = panel.current;
      if (!el) return;
      const auto = el.querySelector<HTMLElement>('[data-autofocus]') ?? el.querySelector<HTMLElement>('input:not([type=hidden]):not([disabled]),textarea,select');
      (auto ?? el).focus({ preventScroll: true });
    }, 40);
    const onKey = (e: KeyboardEvent) => {
      const el = panel.current;
      if (!el) return;
      // only the top-most modal reacts
      const all = document.querySelectorAll('[data-admin-modal]');
      if (all[all.length - 1] !== el) return;
      if (e.key === 'Escape' && !lockedRef.current) {
        e.stopPropagation();
        onCloseRef.current();
      }
      if (e.key === 'Tab') {
        const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey, true);
      unlockScroll();
      restore.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  const close = React.useCallback(() => {
    if (!lockedRef.current) onCloseRef.current();
  }, []);

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-6" dir="rtl">
          <motion.div
            className="absolute inset-0 bg-ink-900/35 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={close}
            aria-hidden
          />
          <motion.div
            ref={panel}
            data-admin-modal
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-describedby={description ? descId : undefined}
            tabIndex={-1}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.8 }}
            className={cn(
              'relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-line-soft bg-white shadow-[0_30px_80px_-30px_rgba(48,44,41,.45)] outline-none sm:rounded-3xl',
              SIZES[size],
              className,
            )}
          >
            <ModalCtx.Provider value={{ close }}>
              {title && (
                <div className="flex shrink-0 items-start gap-3 border-b border-line-soft px-5 py-4 sm:px-6">
                  {icon && <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-sage-700">{icon}</span>}
                  <div className="min-w-0 flex-1">
                    <h2 id={titleId} className="text-[0.9375rem] font-semibold leading-7 text-ink-900">
                      {title}
                    </h2>
                    {description && (
                      <p id={descId} className="mt-0.5 text-[0.75rem] leading-6 text-ink-400">
                        {description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={close}
                    disabled={locked}
                    aria-label="بستن"
                    className="-me-1.5 flex size-9 shrink-0 items-center justify-center rounded-xl text-ink-400 transition-colors hover:bg-cream-200 hover:text-ink-900 disabled:opacity-40"
                  >
                    <X className="size-[18px]" strokeWidth={1.8} />
                  </button>
                </div>
              )}
              <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', !bare && 'px-5 py-5 sm:px-6')}>{children}</div>
              {footer && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line-soft bg-cream-50/60 px-5 py-3.5 sm:px-6">{footer}</div>}
            </ModalCtx.Provider>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
