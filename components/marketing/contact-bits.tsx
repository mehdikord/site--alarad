'use client';

import * as React from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { Check, Copy, Hand, Navigation } from 'lucide-react';
import { cn } from '@/lib/utils';
import { osmEmbedUrl, routeLinks } from './contact-utils';

const SILK = [0.22, 1, 0.36, 1] as const;

/** small copy-to-clipboard button with a check-mark confirmation */
export function CopyButton({ value, label, className }: { value: string; label: string; className?: string }) {
  const [done, setDone] = React.useState(false);
  React.useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(t);
  }, [done]);

  return (
    <button
      type="button"
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
        } catch {
          /* clipboard blocked — nothing to do */
        }
      }}
      aria-label={done ? 'کپی شد' : `کپی ${label}`}
      title={done ? 'کپی شد' : 'کپی'}
      className={cn(
        'relative z-10 inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-300',
        className,
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={done ? 'done' : 'copy'}
          initial={{ scale: 0.5, opacity: 0, rotate: -30 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          exit={{ scale: 0.5, opacity: 0 }}
          transition={{ duration: 0.25, ease: SILK }}
          className="inline-flex"
        >
          {done ? <Check className="size-4" strokeWidth={2} /> : <Copy className="size-4" strokeWidth={1.7} />}
        </motion.span>
      </AnimatePresence>
      <span role="status" className="sr-only">
        {done ? 'کپی شد' : ''}
      </span>
    </button>
  );
}

/**
 * Lazy OpenStreetMap embed tinted to the cream palette.
 * The iframe only loads near the viewport; until the visitor taps it the map is inert
 * (so it never hijacks page scroll) and an animated pin marks the store.
 */
export function StoreMap({ lat, lng, label, className }: { lat: number; lng: number; label: string; className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const near = useInView(ref, { once: true, margin: '400px 0px' });
  const reduce = useReducedMotion();
  const [loaded, setLoaded] = React.useState(false);
  const [active, setActive] = React.useState(false);

  return (
    <div ref={ref} className={cn('relative isolate overflow-hidden bg-cream-200', className)}>
      {/* paper placeholder while the tiles load */}
      <div
        aria-hidden
        className={cn('absolute inset-0 transition-opacity duration-700', loaded ? 'opacity-0' : 'opacity-100')}
        style={{
          backgroundImage:
            'linear-gradient(var(--color-cream-300) 1px, transparent 1px), linear-gradient(90deg, var(--color-cream-300) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />
      {near && (
        <iframe
          title={`نقشهٔ ${label}`}
          src={osmEmbedUrl(lat, lng, 0.0035)}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          tabIndex={active ? 0 : -1}
          className={cn(
            'absolute inset-0 size-full border-0 transition-opacity duration-700 [filter:grayscale(.35)_sepia(.15)_saturate(.9)_contrast(.97)]',
            loaded ? 'opacity-100' : 'opacity-0',
            !active && 'pointer-events-none',
          )}
        />
      )}
      {/* warm wash so the tiles sit in the palette */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-cream-200/10 mix-blend-multiply" />

      {/* animated pin (covers the default OSM marker until the map is unlocked) */}
      <AnimatePresence>
        {!active && (
          <motion.div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 z-10 size-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          >
            <span className="absolute -left-12 -top-12 size-24 rounded-full bg-sage-500/25 motion-safe:animate-ping [animation-duration:2.2s]" />
            <span className="absolute -left-5 -top-5 size-10 rounded-full bg-sage-500/30" />
            <motion.span
              className="absolute -left-[22px] bottom-0 block"
              initial={{ y: -70, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 16, delay: 0.3 }}
            >
              <svg width="44" height="56" viewBox="0 0 44 56" fill="none" className="drop-shadow-[0_10px_14px_rgba(48,44,41,.35)]">
                <path d="M22 55c-1.2 0-2.2-.6-2.9-1.6C13.6 45.6 2 31.9 2 21.5 2 10.2 11 2 22 2s20 8.2 20 19.5C42 31.9 30.4 45.6 24.9 53.4c-.7 1-1.7 1.6-2.9 1.6Z" fill="#302C29" />
                <circle cx="22" cy="21" r="8" fill="#FFFCF9" />
                <circle cx="22" cy="21" r="3.5" fill="#8FA08C" />
              </svg>
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>

      {!active && (
        <button
          type="button"
          onClick={() => setActive(true)}
          className="group absolute inset-0 z-20 flex items-start justify-center pt-5 focus-visible:outline-none"
          aria-label="فعال‌کردن نقشه برای جابه‌جایی و بزرگ‌نمایی"
        >
          <span className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[0.6875rem] text-ink-700 opacity-90 shadow-soft transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:ring-2 group-focus-visible:ring-sage-400">
            <Hand className="size-3.5" strokeWidth={1.7} />
            برای جابه‌جایی نقشه، ضربه بزنید
          </span>
        </button>
      )}
    </div>
  );
}

/** «مسیریابی» buttons for Google Maps, Neshan and Balad */
export function RouteButtons({ lat, lng, className, tone = 'light' }: { lat: number; lng: number; className?: string; tone?: 'light' | 'dark' }) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {routeLinks(lat, lng).map((r, i) => (
        <motion.a
          key={r.key}
          href={r.href}
          target="_blank"
          rel="noopener noreferrer"
          whileTap={{ scale: 0.97 }}
          className={cn(
            'group inline-flex h-11 items-center gap-2 rounded-full px-4 text-[0.8125rem] font-medium transition-colors duration-300',
            i === 0
              ? 'bg-ink-900 text-cream-50 hover:bg-ink-800'
              : tone === 'dark'
                ? 'border border-cream-50/15 text-cream-50 hover:bg-cream-50/10'
                : 'border border-line bg-cream-50/80 text-ink-800 hover:border-sage-400 hover:bg-cream-50',
          )}
        >
          <Navigation className="size-3.5 -scale-x-100 transition-transform duration-400 ease-silk group-hover:-translate-y-0.5" strokeWidth={1.8} />
          {r.label}
        </motion.a>
      ))}
    </div>
  );
}
