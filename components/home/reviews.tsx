'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { BadgeCheck, Quote } from 'lucide-react';
import { Reveal } from '@/components/motion/reveal';
import { Stars } from '@/components/ui/misc';
import { num } from '@/lib/format';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;

export interface HomeReview {
  id: string;
  name: string;
  city?: string;
  rating: number;
  body: string;
  item?: string;
  slug?: string;
  verified?: boolean;
}

const AVATAR_TONES = ['bg-sage-200 text-sage-700', 'bg-blush-200 text-blush-500', 'bg-cream-300 text-ink-700', 'bg-frost-100 text-frost-800'];
const tone = (s: string) => AVATAR_TONES[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TONES.length];

export function Reviews({ reviews, average, total }: { reviews: HomeReview[]; average: number; total: number }) {
  if (!reviews.length) return null;
  // few reviews → both rows carry all of them (second one rotated) so no card sits next to its twin
  const half = Math.ceil(reviews.length / 2);
  const few = reviews.length < 6;
  const rowA = few ? reviews : reviews.slice(0, half);
  const rowB = few ? [...reviews.slice(half), ...reviews.slice(0, half)] : reviews.slice(half);

  return (
    <section className="overflow-hidden py-16 sm:py-24" aria-labelledby="reviews-heading">
      <div className="container-x">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <Reveal>
            <p className="kicker">از مشتریان ما</p>
            <h2 id="reviews-heading" className="display-lg mt-3 max-w-[15ch] text-ink-900">
              آرامش، برای <span className="text-sage-600">۱۸٬۰۰۰</span> نفر
            </h2>
            <p className="mt-3 max-w-[48ch] text-[0.875rem] leading-[2] text-ink-500">آنچه خریداران الارادشاپ دربارهٔ لمس، دوام و خرید از ما گفته‌اند.</p>
          </Reveal>

          {total > 0 && (
          <Reveal delay={0.1} className="lg:justify-self-end">
            <div className="flex items-center gap-5 rounded-[28px] border border-line-soft bg-white p-5 shadow-soft sm:p-6">
              <div className="text-center">
                <p className="text-[3.25rem] font-black leading-none tracking-tight text-ink-900">{num(Math.round(average * 10) / 10)}</p>
                <Stars rating={average} size={14} className="mt-2" />
              </div>
              <div className="h-16 w-px bg-line" />
              <div>
                <div className="flex -space-x-2 space-x-reverse">
                  {['ن', 'م', 'س', 'ز'].map((l, i) => (
                    <span key={l} className={cn('flex size-9 items-center justify-center rounded-full border-2 border-white text-[0.75rem] font-bold', AVATAR_TONES[i])}>
                      {l}
                    </span>
                  ))}
                  <span className="flex size-9 items-center justify-center rounded-full border-2 border-white bg-ink-900 text-[0.625rem] font-bold text-cream-50">+۱۸K</span>
                </div>
                <p className="mt-2.5 text-[0.75rem] text-ink-500">
                  میانگین امتیاز از <b className="font-semibold text-ink-900">{num(total)}</b> نظر تأییدشده
                </p>
              </div>
            </div>
          </Reveal>
          )}
        </div>
      </div>

      <div className="mt-10 space-y-4 sm:mt-14 sm:space-y-5">
        <MarqueeRow items={rowA} />
        <MarqueeRow items={rowB} reverse />
      </div>
    </section>
  );
}

function MarqueeRow({ items, reverse }: { items: HomeReview[]; reverse?: boolean }) {
  // repeat so one copy is always wider than the viewport, then double for a seamless loop
  const base = items.length < 4 ? [...items, ...items, ...items] : items;
  const loop = [...base, ...base];
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.9, ease: EASE }}
      className="marquee-pause mask-x"
    >
      <div
        className={cn('marquee-track flex w-max gap-4 sm:gap-5', reverse ? 'animate-marquee-reverse' : 'animate-marquee')}
        style={{ animationDuration: `${Math.max(40, base.length * 9)}s` }}
      >
        {loop.map((r, i) => (
          <ReviewCard key={`${r.id}-${i}`} review={r} variant={i % 5 === 2 ? 'dark' : i % 3 === 1 ? 'sage' : 'light'} hidden={i >= base.length} />
        ))}
      </div>
    </motion.div>
  );
}

function ReviewCard({ review: r, variant, hidden }: { review: HomeReview; variant: 'light' | 'sage' | 'dark'; hidden: boolean }) {
  const dark = variant === 'dark';
  return (
    <figure
      aria-hidden={hidden || undefined}
      className={cn(
        'flex w-[18.5rem] shrink-0 flex-col rounded-[26px] p-5 transition-transform duration-500 ease-silk hover:-translate-y-1 sm:w-[23rem] sm:p-6',
        variant === 'light' && 'border border-line-soft bg-white shadow-soft',
        variant === 'sage' && 'bg-sage-50 ring-1 ring-sage-100',
        dark && 'bg-night-900 text-cream-50',
      )}
    >
      <div className="flex items-center justify-between">
        <Stars rating={r.rating} size={13} />
        <Quote className={cn('size-7 -scale-x-100', dark ? 'text-sage-300/50' : 'text-sage-300')} strokeWidth={1.2} fill="currentColor" />
      </div>
      <blockquote className={cn('mt-3 line-clamp-5 flex-1 text-[0.8125rem] leading-[2.05] sm:text-[0.875rem]', dark ? 'text-cream-100/90' : 'text-ink-700')}>
        {r.body}
      </blockquote>
      <figcaption className={cn('mt-5 flex items-center gap-3 border-t pt-4', dark ? 'border-white/10' : 'border-line-soft')}>
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full text-[0.875rem] font-bold', tone(r.name))}>{r.name.trim().charAt(0)}</span>
        <span className="min-w-0 flex-1">
          <span className={cn('flex items-center gap-1.5 text-[0.8125rem] font-semibold', dark ? 'text-cream-50' : 'text-ink-900')}>
            {r.name}
            {r.verified && <BadgeCheck className={cn('size-3.5', dark ? 'text-sage-300' : 'text-sage-600')} strokeWidth={2} aria-label="خریدار تأییدشده" />}
            {r.city && <span className={cn('font-normal', dark ? 'text-cream-200/50' : 'text-ink-300')}>· {r.city}</span>}
          </span>
          {r.item &&
            (r.slug ? (
              <Link href={`/product/${r.slug}`} tabIndex={hidden ? -1 : undefined} className={cn('mt-0.5 block truncate text-[0.6875rem] hover:underline', dark ? 'text-cream-200/60' : 'text-ink-400')}>
                {r.item}
              </Link>
            ) : (
              <span className={cn('mt-0.5 block truncate text-[0.6875rem]', dark ? 'text-cream-200/60' : 'text-ink-400')}>{r.item}</span>
            ))}
        </span>
      </figcaption>
    </figure>
  );
}

/* ───────────────────────────── trust strip ───────────────────────────── */
export function TrustStrip() {
  const items = [
    { title: 'الیاف طبیعی', body: 'پنبه، کتان، ابریشم', icon: 'leaf' },
    { title: 'ارسال سریع', body: '۲ تا ۴ روز کاری', icon: 'truck' },
    { title: 'بازگشت آسان', body: 'تا ۷ روز، بدون پرسش', icon: 'refresh' },
    { title: 'پرداخت امن', body: 'درگاه بانکی معتبر', icon: 'shield' },
  ];
  return (
    <section className="container-x pt-6 sm:pt-10">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[26px] border border-line-soft bg-line-soft lg:grid-cols-4">
        {items.map((it, i) => (
          <motion.div
            key={it.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.6, delay: i * 0.06, ease: EASE }}
            className="group flex items-center gap-3.5 bg-cream-50 px-4 py-5 sm:px-6 sm:py-6"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sage-50 text-sage-600 ring-1 ring-sage-100 transition-transform duration-500 ease-silk group-hover:-rotate-6 group-hover:scale-105">
              <TrustIcon name={it.icon} />
            </span>
            <div className="min-w-0">
              <p className="text-[0.8125rem] font-semibold text-ink-900">{it.title}</p>
              <p className="truncate text-[0.6875rem] text-ink-400">{it.body}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function TrustIcon({ name }: { name: string }) {
  const common = { className: 'size-[1.15rem]', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 } as const;
  if (name === 'leaf')
    return (
      <svg viewBox="0 0 24 24" {...common} aria-hidden>
        <path d="M20 4C10 4 4 9 4 16c0 2 1 4 1 4s6-1 9-4 6-8 6-12Z" strokeLinejoin="round" />
        <path d="M5 20c1-5 5-9 10-11" strokeLinecap="round" />
      </svg>
    );
  if (name === 'truck')
    return (
      <svg viewBox="0 0 24 24" {...common} aria-hidden>
        <path d="M3 7h10v9H3zM13 11h4l4 3v2h-8z" strokeLinejoin="round" />
        <circle cx="7" cy="18" r="1.6" />
        <circle cx="17.5" cy="18" r="1.6" />
      </svg>
    );
  if (name === 'refresh')
    return (
      <svg viewBox="0 0 24 24" {...common} aria-hidden>
        <path d="M20 12a8 8 0 1 1-2.6-5.9" strokeLinecap="round" />
        <path d="M20 4v5h-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" {...common} aria-hidden>
      <path d="M12 3l7 3v6c0 4.4-3 7.4-7 9-4-1.6-7-4.6-7-9V6l7-3Z" strokeLinejoin="round" />
      <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ───────────────────────────── lookbook ───────────────────────────── */
export function LookbookStrip() {
  const shots = [
    { key: 'story-folded', label: 'ست‌های کرم', cls: 'lg:mt-10' },
    { key: 'story-tights', label: 'جوراب‌شلواری', cls: '' },
    { key: 'story-hair', label: 'اکسسوری مو', cls: 'lg:mt-16' },
    { key: 'story-socks', label: 'جوراب نخی', cls: 'lg:mt-4' },
    { key: 'story-briefs', label: 'پنبهٔ نرم', cls: 'lg:mt-12' },
  ];
  return (
    <section className="py-16 sm:py-24">
      <div className="container-x">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="kicker">لوک‌بوک</p>
              <h2 className="display-md mt-3 text-ink-900">آرامش در قاب‌های کوچک</h2>
            </div>
            <p className="max-w-sm text-[0.8125rem] leading-[1.9] text-ink-500">رنگ‌های هم‌خانواده، بافت‌های لطیف و جزئیاتی که با هم یک زبان واحد می‌سازند.</p>
          </div>
        </Reveal>
      </div>
      <div className="rail no-scrollbar mt-10 flex gap-3 overflow-x-auto px-4 pb-2 sm:gap-4 sm:px-6 lg:mx-auto lg:grid lg:max-w-[1280px] lg:grid-cols-5 lg:overflow-visible lg:px-8">
        {shots.map((s, i) => (
          <motion.div
            key={s.key}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.9, delay: i * 0.08, ease: EASE }}
            className={cn('group relative aspect-[3/4] w-[44%] shrink-0 overflow-hidden rounded-[24px] bg-cream-200 sm:w-[30%] lg:w-auto', s.cls)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/images/${s.key}.webp`} alt={s.label} loading="lazy" className="size-full object-cover transition-transform duration-[1.1s] ease-silk group-hover:scale-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-night-950/55 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            <span className="absolute inset-x-4 bottom-4 translate-y-2 text-[0.8125rem] font-semibold text-cream-50 opacity-0 transition-all duration-500 ease-silk group-hover:translate-y-0 group-hover:opacity-100">
              {s.label}
            </span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
