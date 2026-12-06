'use client';

import * as React from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { num } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface GalleryImage {
  src: string;
  blur: string;
  key: string;
}

const EASE = [0.22, 1, 0.36, 1] as const;
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Horizontal scroll-snap track helpers (RTL aware: scrollLeft runs 0 → negative in RTL).
 * Returns the index currently in view and a function to move to an index.
 */
function useSnapTrack(ref: React.RefObject<HTMLDivElement | null>, count: number) {
  const [index, setIndex] = React.useState(0);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const w = el.clientWidth || 1;
        setIndex(Math.max(0, Math.min(count - 1, Math.round(Math.abs(el.scrollLeft) / w))));
      });
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [ref, count]);

  const scrollTo = React.useCallback(
    (i: number, smooth = true) => {
      const el = ref.current;
      if (!el) return;
      const rtl = getComputedStyle(el).direction === 'rtl';
      el.scrollTo({ left: (rtl ? -1 : 1) * i * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
      setIndex(i);
    },
    [ref],
  );

  return { index, setIndex, scrollTo };
}

export function Gallery({ images, alt }: { images: GalleryImage[]; alt: string }) {
  const [active, setActive] = React.useState(0);
  const [viewer, setViewer] = React.useState<number | null>(null);
  const trackRef = React.useRef<HTMLDivElement>(null);
  const zoomRef = React.useRef<HTMLDivElement>(null);
  const track = useSnapTrack(trackRef, images.length);
  const firstSrc = images[0]?.src;
  const count = images.length;

  // colour change → new image set: back to the first frame
  React.useEffect(() => {
    setActive(0);
    track.scrollTo(0, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstSrc]);

  // keep desktop + mobile in step
  React.useEffect(() => setActive(track.index), [track.index]);

  if (!count) return <div className="aspect-[4/5] rounded-[28px] bg-cream-200" />;

  const current = images[Math.min(active, count - 1)];
  const go = (dir: 1 | -1) => setActive((i) => (i + dir + count) % count);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    zoomRef.current?.style.setProperty('--zx', `${x}%`);
    zoomRef.current?.style.setProperty('--zy', `${y}%`);
  };

  return (
    <div>
      {/* ───────── phones / small tablets: full-bleed swipe carousel ───────── */}
      <div className="relative -mx-4 sm:mx-0 md:hidden">
        <div
          ref={trackRef}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain sm:rounded-[28px]"
          aria-roledescription="carousel"
          aria-label={`تصاویر ${alt}`}
        >
          {images.map((img, i) => (
            <button
              key={img.key}
              type="button"
              onClick={() => setViewer(i)}
              aria-label={`نمایش تمام‌صفحهٔ تصویر ${num(i + 1)}`}
              className="relative aspect-[4/5] w-full shrink-0 snap-center snap-always bg-cream-200"
            >
              <Image
                src={img.src}
                alt={`${alt} — تصویر ${num(i + 1)}`}
                fill
                priority={i === 0}
                sizes="100vw"
                placeholder={img.blur ? 'blur' : 'empty'}
                blurDataURL={img.blur || undefined}
                quality={85}
                className="object-cover"
              />
            </button>
          ))}
        </div>

        {count > 1 && (
          <>
            <span className="glass pointer-events-none absolute end-4 top-4 rounded-full px-3 py-1.5 text-[0.6875rem] font-medium text-ink-800 fa-num shadow-soft">
              {num(track.index + 1)} / {num(count)}
            </span>
            <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
              <div className="glass pointer-events-auto flex items-center gap-1 rounded-full px-2 py-1.5 shadow-soft">
                {images.map((img, i) => (
                  <button
                    key={img.key}
                    type="button"
                    onClick={() => track.scrollTo(i)}
                    aria-label={`تصویر ${num(i + 1)}`}
                    aria-current={i === track.index}
                    className="flex h-4 items-center px-0.5"
                  >
                    <span
                      className={cn(
                        'block h-1.5 rounded-full transition-[width,background-color] duration-500 ease-silk',
                        i === track.index ? 'w-5 bg-ink-900' : 'w-1.5 bg-ink-900/25',
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* ───────── md+: thumbnail rail + zoomable main image ───────── */}
      <div className={cn('hidden gap-3 md:grid', count > 1 ? 'grid-cols-[64px_1fr] lg:grid-cols-[76px_1fr]' : 'grid-cols-1')}>
        {count > 1 && (
          <div className="relative">
          <div className="no-scrollbar absolute inset-0 flex flex-col gap-2.5 overflow-y-auto" role="tablist" aria-label="تصاویر محصول">
            {images.map((img, i) => (
              <button
                key={img.key}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`تصویر ${num(i + 1)}`}
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                className="relative aspect-[4/5] w-full shrink-0 rounded-[14px] p-[3px]"
              >
                {i === active && (
                  <motion.span
                    layoutId="pdp-thumb-ring"
                    transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    className="absolute inset-0 rounded-[16px] shadow-[inset_0_0_0_1.5px_var(--color-ink-900)]"
                    aria-hidden
                  />
                )}
                <span className={cn('relative block size-full overflow-hidden rounded-[11px] bg-cream-200 transition-opacity duration-300', i === active ? 'opacity-100' : 'opacity-60 hover:opacity-100')}>
                  <Image src={img.src} alt="" fill sizes="80px" placeholder={img.blur ? 'blur' : 'empty'} blurDataURL={img.blur || undefined} className="object-cover" />
                </span>
              </button>
            ))}
          </div>
          </div>
        )}

        <div
          className="group relative aspect-[4/5] cursor-zoom-in overflow-hidden rounded-[28px] bg-cream-200 shadow-soft"
          onMouseMove={onMove}
          onClick={() => setViewer(active)}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={current.key}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="absolute inset-0"
            >
              <div
                ref={zoomRef}
                className="absolute inset-0 origin-[var(--zx,50%)_var(--zy,50%)] transition-transform duration-500 ease-silk group-hover:scale-[1.9]"
              >
                <Image
                  src={current.src}
                  alt={`${alt} — تصویر ${num(active + 1)}`}
                  fill
                  priority={active === 0}
                  sizes="(max-width: 1024px) 55vw, 600px"
                  placeholder={current.blur ? 'blur' : 'empty'}
                  blurDataURL={current.blur || undefined}
                  quality={88}
                  className="object-cover"
                />
              </div>
            </motion.div>
          </AnimatePresence>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setViewer(active);
            }}
            aria-label="نمایش تمام‌صفحه"
            className="glass absolute end-4 top-4 flex size-11 items-center justify-center rounded-full text-ink-800 shadow-soft transition-transform duration-300 hover:scale-105"
          >
            <Expand className="size-4" strokeWidth={1.7} />
          </button>

          {count > 1 && (
            <>
              <div className="absolute inset-x-4 top-1/2 flex -translate-y-1/2 justify-between opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    go(-1);
                  }}
                  aria-label="تصویر قبلی"
                  className="glass flex size-11 items-center justify-center rounded-full text-ink-800 shadow-soft"
                >
                  <ChevronRight className="size-4" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    go(1);
                  }}
                  aria-label="تصویر بعدی"
                  className="glass flex size-11 items-center justify-center rounded-full text-ink-800 shadow-soft"
                >
                  <ChevronLeft className="size-4" strokeWidth={2} />
                </button>
              </div>
              <span
                dir="ltr"
                className="glass pointer-events-none absolute bottom-4 start-4 rounded-full px-3 py-1.5 text-[0.625rem] font-semibold tracking-[0.25em] text-ink-800 shadow-soft"
              >
                {pad(active + 1)} / {pad(count)}
              </span>
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {viewer !== null && (
          <Viewer
            images={images}
            alt={alt}
            start={viewer}
            onClose={(i) => {
              setViewer(null);
              setActive(i);
              track.scrollTo(i, false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────────────────── fullscreen viewer ───────────────────────── */
function Viewer({
  images,
  alt,
  start,
  onClose,
}: {
  images: GalleryImage[];
  alt: string;
  start: number;
  onClose: (index: number) => void;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const { index, scrollTo } = useSnapTrack(ref, images.length);
  const indexRef = React.useRef(start);
  indexRef.current = index;
  const count = images.length;
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;

  React.useLayoutEffect(() => {
    scrollTo(start, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current(indexRef.current);
      // RTL: the next image sits to the left
      if (e.key === 'ArrowLeft') scrollTo(Math.min(count - 1, indexRef.current + 1));
      if (e.key === 'ArrowRight') scrollTo(Math.max(0, indexRef.current - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [count, scrollTo]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
      className="fixed inset-0 z-[130] flex flex-col bg-night-950/96 text-cream-50 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`تصاویر ${alt}`}
    >
      <div className="flex items-center justify-between px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
        <span dir="ltr" className="text-[0.6875rem] font-semibold tracking-[0.3em] text-cream-50/70">
          {pad(index + 1)} / {pad(count)}
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={() => onClose(index)}
          aria-label="بستن"
          className="flex size-11 items-center justify-center rounded-full bg-cream-50/10 transition-colors hover:bg-cream-50/20"
        >
          <X className="size-5" strokeWidth={1.8} />
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        <div ref={ref} className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-contain">
          {images.map((img, i) => (
            <div key={img.key} className="relative h-full w-full shrink-0 snap-center snap-always">
              <Image
                src={img.src}
                alt={`${alt} — تصویر ${num(i + 1)}`}
                fill
                sizes="100vw"
                quality={88}
                className="object-contain"
                priority={i === start}
              />
            </div>
          ))}
        </div>
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollTo(Math.max(0, index - 1))}
              disabled={index === 0}
              aria-label="تصویر قبلی"
              className="absolute start-4 top-1/2 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-cream-50/10 transition-colors hover:bg-cream-50/20 disabled:opacity-30 sm:flex"
            >
              <ChevronRight className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollTo(Math.min(count - 1, index + 1))}
              disabled={index === count - 1}
              aria-label="تصویر بعدی"
              className="absolute end-4 top-1/2 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-cream-50/10 transition-colors hover:bg-cream-50/20 disabled:opacity-30 sm:flex"
            >
              <ChevronLeft className="size-5" />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="no-scrollbar flex justify-center gap-2 overflow-x-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          {images.map((img, i) => (
            <button
              key={img.key}
              type="button"
              onClick={() => scrollTo(i)}
              aria-label={`تصویر ${num(i + 1)}`}
              aria-current={i === index}
              className={cn(
                'relative h-14 w-11 shrink-0 overflow-hidden rounded-[10px] transition-[opacity,box-shadow] duration-300',
                i === index ? 'opacity-100 shadow-[0_0_0_1.5px_var(--color-cream-50)]' : 'opacity-40 hover:opacity-80',
              )}
            >
              <Image src={img.src} alt="" fill sizes="44px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
}
