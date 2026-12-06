'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  type MotionValue,
  type PanInfo,
} from 'framer-motion';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { blurOf } from '@/lib/images';
import { num } from '@/lib/format';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;
const WIPE = [0.76, 0, 0.24, 1] as const;
const SLIDE_MS = 7000;
const FULL = 'inset(0% 0% 0% 0%)';
// RTL: «next» arrives from the left edge, «previous» from the right
const HIDE_NEXT = 'inset(0% 100% 0% 0%)';
const HIDE_PREV = 'inset(0% 0% 0% 100%)';
const fa2 = (n: number) => num(n).padStart(2, '۰');

type Slide = {
  id: string;
  tab: string;
  kicker: string;
  title: [string, string];
  text: string;
  cta: { href: string; label: string };
  ghost: { href: string; label: string };
  image: string;
  alt: string;
  tint: string;
  word: string;
};

const SLIDES: Slide[] = [
  {
    id: 'signature',
    tab: 'کالکشن ۱۴۰۵',
    kicker: 'کالکشن پاییز و زمستان ۱۴۰۵',
    title: ['لطافت،', 'در هر قدم'],
    text: 'جوراب، جوراب‌شلواری، اکسسوری مو و پوشاک زیره — با الیاف نخی نرم، رنگ‌های آرام و دوختی که سال‌ها همراه شما می‌ماند.',
    cta: { href: '/shop', label: 'خرید از کالکشن' },
    ghost: { href: '/about', label: 'داستان ما' },
    image: 'hero',
    alt: 'ست کرم و جوراب‌شلواری نود الارادشاپ روی پایهٔ سنگی با روبان سبز مریم‌گلی',
    tint: '#f5ede6',
    word: 'SOFT',
  },
  {
    id: 'tights',
    tab: 'جوراب‌شلواری',
    kicker: 'جوراب‌شلواری و ساق',
    title: ['یکدست و گرم،', 'هم‌رنگ پوست'],
    text: 'توکرکی، سه‌بعدی و ضخیم — برای روزهای سرد، با کمری نرم که زیر لباس دیده نمی‌شود و رنگی که با پوست هماهنگ است.',
    cta: { href: '/shop/tights', label: 'دیدن جوراب‌شلواری‌ها' },
    ghost: { href: '/shop?tag=winter', label: 'کالکشن زمستان' },
    image: 'cat-tights',
    alt: 'جوراب‌شلواری نود و مشکی شفاف کنار روبان سبز',
    tint: '#e3eef2',
    word: 'SHEER',
  },
  {
    id: 'hair',
    tab: 'اکسسوری مو',
    kicker: 'اکسسوری مو',
    title: ['جزئیاتی کوچک،', 'حسی بزرگ'],
    text: 'کلیپس، کش مو، تل و هدبند — از مرواریدی و ساتن تا بافت گلدوزی‌شده، برای هر روز و هر مناسبت.',
    cta: { href: '/shop/accessories', label: 'دیدن اکسسوری‌ها' },
    ghost: { href: '/shop?sort=newest', label: 'تازه‌ها' },
    image: 'cat-hair',
    alt: 'اسکرانچی ساتن کرم، کلیپس مرواریدی و کش موی سبز',
    tint: '#edf1ea',
    word: 'DETAIL',
  },
  {
    id: 'underwear',
    tab: 'لباس زیر',
    kicker: 'لباس زیر',
    title: ['راحتی، از', 'نزدیک‌ترین لایه'],
    text: 'شورت‌های نخی زنانه، مردانه و بچگانه با دوخت تمیز و الیاف نفس‌کشنده؛ همان چیزی که هر روز لمسش می‌کنید.',
    cta: { href: '/shop/underwear', label: 'دیدن لباس زیر' },
    ghost: { href: '/help#sizes', label: 'راهنمای سایز' },
    image: 'cat-underwear',
    alt: 'شورت‌های نخی تاشده در رنگ‌های صورتی، سفید و سبز',
    tint: '#f9eeea',
    word: 'COMFORT',
  },
];

/**
 * Home hero — an editorial slider.
 * Each change wipes the photo in from the direction of travel (Ken Burns settle underneath),
 * the stage tint blends to the next palette and the headline rises line by line.
 * Autoplay pauses on hover/focus, off-screen, on the pause button and under reduced motion.
 */
export function Hero() {
  const reduce = useReducedMotion();
  const n = SLIDES.length;
  const [s, setS] = React.useState({ index: 0, prev: -1, dir: 1 as 1 | -1 });
  const [playing, setPlaying] = React.useState(true);
  const [hover, setHover] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const rootRef = React.useRef<HTMLElement>(null);
  const inView = useInView(rootRef, { amount: 0.35 });
  const progress = useMotionValue(0);

  // respect reduced motion: no autoplay (the visitor can still start it)
  React.useEffect(() => {
    if (reduce) setPlaying(false);
  }, [reduce]);

  const go = React.useCallback(
    (to: number, dir: 1 | -1) => {
      progress.set(0);
      setS((cur) => {
        const t = ((to % n) + n) % n;
        return t === cur.index ? cur : { index: t, prev: cur.index, dir };
      });
    },
    [n, progress],
  );
  const step = React.useCallback((d: 1 | -1) => setS((cur) => ({ index: (cur.index + d + n) % n, prev: cur.index, dir: d })), [n]);
  const nav = (d: 1 | -1) => {
    progress.set(0);
    step(d);
  };

  const running = playing && !hover && !focused && inView;
  useAnimationFrame((_, delta) => {
    if (!running) return;
    const p = progress.get() + Math.min(delta, 64) / SLIDE_MS;
    if (p >= 1) {
      progress.set(0);
      step(1);
    } else progress.set(p);
  });

  const onPanEnd = (_: unknown, info: PanInfo) => {
    const { x, y } = info.offset;
    if (Math.abs(x) < 56 || Math.abs(x) < Math.abs(y)) return;
    nav(x > 0 ? 1 : -1); // RTL: dragging right pulls in the next slide from the left
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      nav(1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      nav(-1);
    }
  };

  const slide = SLIDES[s.index];
  const nextSlide = SLIDES[(s.index + 1) % n];

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={rootRef}
        className="px-2 pb-2 sm:px-4 sm:pb-4"
        aria-roledescription="carousel"
        aria-label="ویترین الارادشاپ"
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
        }}
      >
        <motion.div
          initial={false}
          animate={{ backgroundColor: slide.tint }}
          transition={{ duration: 1.1, ease: EASE }}
          onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
          onPointerLeave={() => setHover(false)}
          className="grain relative isolate overflow-hidden rounded-[30px] sm:rounded-[44px] lg:h-[calc(100svh-128px)] lg:max-h-[880px] lg:min-h-[600px]"
        >
          {/* outline watermark that slides with the story */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[3%] -z-10 hidden select-none overflow-hidden lg:block" dir="ltr">
            <AnimatePresence initial={false} custom={s.dir}>
              <motion.span
                key={slide.word}
                custom={s.dir}
                variants={{
                  enter: (d: number) => ({ x: d === 1 ? '-30%' : '30%', opacity: 0 }),
                  show: { x: '0%', opacity: 1 },
                  exit: (d: number) => ({ x: d === 1 ? '30%' : '-30%', opacity: 0 }),
                }}
                initial="enter"
                animate="show"
                exit="exit"
                transition={{ duration: 1.2, ease: EASE }}
                className="text-outline absolute bottom-0 right-[3.5vw] block whitespace-nowrap text-[9.5vw] font-black leading-[0.8] text-ink-900/[0.14]"
              >
                {slide.word}
              </motion.span>
            </AnimatePresence>
            <span className="invisible block text-[9.5vw] font-black leading-[0.8]">S</span>
          </div>

          <div className="grid h-full lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            {/* ───────────── copy ───────────── */}
            <div className="relative z-10 flex flex-col px-5 pb-6 pt-6 sm:px-10 sm:pb-9 sm:pt-9 lg:justify-between lg:py-12 lg:pe-8 lg:ps-[4.5vw]">
              <div className="lg:my-auto lg:pb-10 lg:pt-16">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={slide.id} initial="enter" animate="show" exit="exit">
                    <motion.p
                      variants={{ enter: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } }, exit: { opacity: 0, y: -10, transition: { duration: 0.25 } } }}
                      className="kicker"
                    >
                      {slide.kicker}
                    </motion.p>

                    <h1 className="mt-4 font-extrabold leading-[1.12] tracking-tight text-ink-900 sm:mt-5">
                      {slide.title.map((line, li) => (
                        <span key={li} className="block overflow-hidden pb-[0.1em]">
                          <motion.span
                            variants={{
                              enter: { y: '110%' },
                              show: { y: '0%', transition: { duration: 1, delay: 0.06 + li * 0.09, ease: EASE } },
                              exit: { y: '-105%', transition: { duration: 0.32, ease: [0.4, 0, 1, 1] } },
                            }}
                            className={cn(
                              'block text-[clamp(2.4rem,10.5vw,3.6rem)] lg:text-[clamp(3rem,5.4vw,6rem)]',
                              li === 1 && 'text-sage-600',
                            )}
                          >
                            {line}
                          </motion.span>
                        </span>
                      ))}
                    </h1>

                    <motion.p
                      variants={{ enter: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, delay: 0.22, ease: EASE } }, exit: { opacity: 0, transition: { duration: 0.2 } } }}
                      className="mt-4 max-w-[42ch] text-[0.875rem] leading-[2] text-ink-600 sm:mt-5 lg:text-[0.9375rem]"
                    >
                      {slide.text}
                    </motion.p>

                    <motion.div
                      variants={{ enter: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, delay: 0.3, ease: EASE } }, exit: { opacity: 0, transition: { duration: 0.2 } } }}
                      className="mt-6 flex flex-wrap items-center gap-2.5 sm:mt-8"
                    >
                      <Link
                        href={slide.cta.href}
                        className="group relative inline-flex h-[52px] items-center gap-3 overflow-hidden rounded-full bg-ink-900 pe-2 ps-6 text-[0.875rem] font-medium text-cream-50 shadow-[0_18px_36px_-18px_rgba(48,44,41,.8)] transition-transform duration-500 ease-silk hover:-translate-y-0.5 active:scale-[.98]"
                      >
                        {slide.cta.label}
                        <span className="flex size-9 items-center justify-center rounded-full bg-cream-50 text-ink-900 transition-transform duration-500 ease-silk group-hover:-rotate-45">
                          <ArrowLeft className="size-4" strokeWidth={2} />
                        </span>
                        <span className="sheen" />
                      </Link>
                      <Link
                        href={slide.ghost.href}
                        className="inline-flex h-[52px] items-center rounded-full border border-ink-900/15 bg-white/40 px-6 text-[0.875rem] text-ink-800 backdrop-blur-sm transition-colors duration-300 hover:border-ink-900/40 hover:bg-white/70"
                      >
                        {slide.ghost.label}
                      </Link>
                    </motion.div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* controls */}
              <div className="mt-7 flex items-center gap-4 lg:mt-0">
                <div className="flex flex-1 gap-2 sm:gap-3" role="group" aria-label="اسلایدها">
                  {SLIDES.map((sl, i) => (
                    <button
                      key={sl.id}
                      type="button"
                      aria-current={i === s.index ? 'true' : undefined}
                      aria-label={`اسلاید ${num(i + 1)}: ${sl.tab}`}
                      onClick={() => go(i, i > s.index ? 1 : -1)}
                      className="group flex min-w-0 flex-1 flex-col gap-2 py-2 text-start"
                    >
                      <span className="relative block h-[3px] overflow-hidden rounded-full bg-ink-900/12">
                        <TabFill state={i < s.index ? 'done' : i === s.index ? 'active' : 'idle'} progress={progress} />
                      </span>
                      <span
                        className={cn(
                          'hidden truncate text-[0.6875rem] transition-colors duration-300 xl:block',
                          i === s.index ? 'font-medium text-ink-900' : 'text-ink-400 group-hover:text-ink-700',
                        )}
                      >
                        {fa2(i + 1)} · {sl.tab}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <CtrlButton label="اسلاید قبلی" onClick={() => nav(-1)}>
                    <ArrowRight className="size-4" strokeWidth={1.8} />
                  </CtrlButton>
                  <CtrlButton label={playing ? 'توقف نمایش خودکار' : 'پخش نمایش خودکار'} onClick={() => setPlaying((p) => !p)}>
                    {playing ? <Pause className="size-3.5" strokeWidth={2} /> : <Play className="size-3.5" strokeWidth={2} />}
                  </CtrlButton>
                  <CtrlButton label="اسلاید بعدی" onClick={() => nav(1)}>
                    <ArrowLeft className="size-4" strokeWidth={1.8} />
                  </CtrlButton>
                </div>
              </div>
            </div>

            {/* ───────────── media ───────────── */}
            <div className="relative p-2 max-lg:order-first sm:p-3 lg:p-4 lg:ps-0">
              <motion.div
                onPanEnd={onPanEnd}
                style={{ touchAction: 'pan-y' }}
                className="relative aspect-[4/4.4] w-full cursor-grab motion-safe:animate-[hero-in_1.2s_var(--ease-silk)_both] overflow-hidden rounded-[24px] bg-cream-200 active:cursor-grabbing sm:aspect-[16/11] sm:rounded-[34px] lg:aspect-auto lg:h-full"
              >
                {SLIDES.map((sl, i) => {
                  const role = i === s.index ? 'active' : i === s.prev ? 'prev' : 'idle';
                  const hidden = s.dir === 1 ? HIDE_NEXT : HIDE_PREV;
                  return (
                    <motion.div
                      key={sl.id}
                      aria-hidden={role !== 'active'}
                      initial={false}
                      animate={role === 'active' ? { clipPath: [hidden, FULL] } : role === 'prev' ? { clipPath: FULL } : { clipPath: hidden }}
                      transition={role === 'idle' || reduce ? { duration: 0 } : { duration: 1.15, ease: WIPE }}
                      className="absolute inset-0 overflow-hidden"
                      style={{ zIndex: role === 'active' ? 3 : role === 'prev' ? 2 : 1 }}
                    >
                      <motion.div
                        initial={false}
                        animate={
                          role === 'active'
                            ? { scale: [1.16, 1], x: '0%' }
                            : role === 'prev'
                              ? { x: s.dir === 1 ? '14%' : '-14%' }
                              : { scale: 1.16, x: '0%' }
                        }
                        transition={
                          role === 'active'
                            ? { scale: { duration: 7.5, ease: [0.16, 1, 0.3, 1] }, x: { duration: 0 } }
                            : role === 'prev'
                              ? { duration: 1.15, ease: WIPE }
                              : { duration: 0 }
                        }
                        className="absolute inset-0"
                      >
                        <Image
                          src={`/images/${sl.image}.webp`}
                          alt={sl.alt}
                          fill
                          priority={i === 0}
                          draggable={false}
                          sizes="(max-width: 1024px) 96vw, 58vw"
                          placeholder="blur"
                          blurDataURL={blurOf(sl.image)}
                          className="select-none object-cover"
                        />
                      </motion.div>
                      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-900/25 via-transparent to-transparent" />
                    </motion.div>
                  );
                })}

                {/* next-up card (desktop) */}
                <button
                  type="button"
                  onClick={() => nav(1)}
                  aria-label={`بعدی: ${nextSlide.tab}`}
                  className="glass group absolute bottom-5 end-5 z-10 hidden items-center gap-3 rounded-[22px] p-2 pe-4 shadow-float transition-transform duration-500 ease-silk hover:-translate-y-1 lg:flex"
                >
                  <span className="relative block h-16 w-[52px] overflow-hidden rounded-[15px] bg-cream-200">
                    <AnimatePresence initial={false}>
                      <motion.span
                        key={nextSlide.id}
                        initial={{ opacity: 0, scale: 1.2 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.6, ease: EASE }}
                        className="absolute inset-0"
                      >
                        <Image src={`/images/${nextSlide.image}.webp`} alt="" fill sizes="52px" className="object-cover" />
                      </motion.span>
                    </AnimatePresence>
                  </span>
                  <span className="text-start">
                    <span className="block text-[0.625rem] tracking-wide text-ink-400">بعدی</span>
                    <span className="block text-[0.8125rem] font-semibold text-ink-900">{nextSlide.tab}</span>
                  </span>
                  <span className="relative ms-2 flex size-10 items-center justify-center">
                    <svg viewBox="0 0 40 40" className="absolute inset-0 size-full -rotate-90" aria-hidden>
                      <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-ink-900/10" />
                      <motion.circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-ink-900" style={{ pathLength: progress }} />
                    </svg>
                    <ArrowLeft className="size-4 text-ink-900 transition-transform duration-500 ease-silk group-hover:-translate-x-0.5" strokeWidth={1.8} />
                  </span>
                </button>

                {/* mobile counter */}
                <span className="glass absolute end-3 top-3 z-10 rounded-full px-3 py-1 text-[0.6875rem] font-medium tabular-nums text-ink-800 lg:hidden">
                  {fa2(s.index + 1)} / {fa2(n)}
                </span>
              </motion.div>
            </div>
          </div>

          <p className="sr-only" aria-live={running ? 'off' : 'polite'} aria-atomic>
            {`اسلاید ${num(s.index + 1)} از ${num(n)}: ${slide.tab}`}
          </p>
        </motion.div>
      </section>
    </MotionConfig>
  );
}

function TabFill({ state, progress }: { state: 'done' | 'active' | 'idle'; progress: MotionValue<number> }) {
  if (state === 'active') return <motion.span className="absolute inset-0 origin-right rounded-full bg-ink-900" style={{ scaleX: progress }} />;
  return <span className={cn('absolute inset-0 origin-right rounded-full transition-transform duration-500', state === 'done' ? 'scale-x-100 bg-ink-900/40' : 'scale-x-0 bg-ink-900')} />;
}

function CtrlButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex size-10 items-center justify-center rounded-full border border-ink-900/12 bg-white/45 text-ink-800 backdrop-blur-sm transition-all duration-300 hover:border-ink-900 hover:bg-ink-900 hover:text-cream-50 active:scale-95"
    >
      {children}
    </button>
  );
}
