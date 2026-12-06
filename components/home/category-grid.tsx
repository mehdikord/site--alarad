'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import type { CategoryNode } from '@/lib/types';
import { PLACEHOLDER_BLUR } from '@/lib/images';
import { num } from '@/lib/format';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;
const fa2 = (n: number) => num(n).padStart(2, '۰');

const TINT: Record<string, { card: string; plate: string; pill: string }> = {
  blush: { card: 'bg-blush-100', plate: 'bg-blush-200/70', pill: 'text-blush-500' },
  sage: { card: 'bg-sage-100', plate: 'bg-sage-200/70', pill: 'text-sage-700' },
  cream: { card: 'bg-cream-200', plate: 'bg-cream-300/70', pill: 'text-ink-700' },
};
const FALLBACK_IMG: Record<string, string> = {
  'women-socks': '/images/cat-socks.webp',
  underwear: '/images/cat-underwear.webp',
  accessories: '/images/cat-hair.webp',
};

/**
 * «از کجا شروع کنیم؟» — the root categories as a row of tinted sticker cards, side by side.
 * Cards are dealt in with a stagger; hovering one lifts it, straightens its tilted plate,
 * follows the cursor with a soft spotlight and quietly dims its neighbours.
 * Phones get a snap-scrolling rail; tablets a 3-up grid.
 */
export function CategoryGrid({ categories }: { categories: CategoryNode[] }) {
  const items = categories.slice(0, 6);
  if (!items.length) return null;
  const total = categories.reduce((a, c) => a + c.productCount, 0);

  return (
    <section className="py-16 sm:py-24" aria-labelledby="categories-heading">
      <div className="container-x">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="mb-8 flex flex-wrap items-end justify-between gap-5 sm:mb-12"
        >
          <div>
            <p className="kicker">دسته‌بندی‌ها</p>
            <h2 id="categories-heading" className="display-lg mt-3 text-ink-900">
              از کجا شروع کنیم؟
            </h2>
            <p className="mt-2 max-w-[46ch] text-[0.8125rem] leading-[1.9] text-ink-500 sm:text-sm">
              {num(items.length)} دنیای کوچک، از جوراب تا اکسسوری مو — یکی را انتخاب کنید.
            </p>
          </div>
          <Link
            href="/shop"
            className="group inline-flex items-center gap-2.5 rounded-full border border-line bg-white/60 py-1.5 pe-1.5 ps-4 text-[0.8125rem] font-medium text-ink-700 transition-colors duration-300 hover:border-ink-900 hover:text-ink-900"
          >
            همهٔ محصولات
            <span className="text-[0.6875rem] tabular-nums text-ink-400">{num(total)}</span>
            <span className="flex size-8 items-center justify-center rounded-full bg-ink-900 text-cream-50 transition-transform duration-500 ease-silk group-hover:-rotate-45">
              <ArrowLeft className="size-3.5" strokeWidth={2} />
            </span>
          </Link>
        </motion.div>
      </div>

      <motion.ul
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.25 }}
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
        className={cn(
          'group/row no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-6 pt-3',
          'sm:mx-auto sm:grid sm:max-w-[1280px] sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-8 sm:pb-2',
          'lg:flex lg:gap-4',
        )}
      >
        {items.map((c, i) => (
          <CategoryCard key={c.slug} category={c} index={i} />
        ))}
      </motion.ul>
    </section>
  );
}

function CategoryCard({ category: c, index: i }: { category: CategoryNode; index: number }) {
  const tint = TINT[c.accent ?? ''] ?? TINT.cream;
  const img = c.image ?? FALLBACK_IMG[c.slug] ?? '/images/story-socks.webp';
  const tilt = i % 2 ? 'rotate-[3deg]' : 'rotate-[-3deg]';

  // cursor spotlight, written to CSS vars (no re-render)
  const onMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
  };

  return (
    <motion.li
      variants={{
        hidden: { opacity: 0, y: 48, rotate: i % 2 ? 4 : -4 },
        show: { opacity: 1, y: 0, rotate: 0, transition: { duration: 0.9, ease: EASE } },
      }}
      className="w-[46vw] max-w-[15rem] shrink-0 snap-start transition-opacity duration-500 sm:w-auto sm:max-w-none lg:min-w-0 lg:flex-1"
    >
      <Link
        href={`/shop/${c.slug}`}
        onPointerMove={onMove}
        className={cn(
          'group relative flex h-full flex-col items-center overflow-hidden rounded-[28px] px-3 pb-4 pt-3.5 text-center ring-1 ring-inset ring-white/70',
          'transition-[transform,translate,box-shadow,opacity] duration-700 ease-silk hover:-translate-y-2 hover:shadow-float focus-visible:-translate-y-2 sm:px-4 sm:pb-5',
          'lg:group-hover/row:[&:not(:hover)]:opacity-55',
          tint.card,
        )}
      >
        {/* spotlight */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: 'radial-gradient(260px circle at var(--x, 50%) var(--y, 30%), rgba(255,255,255,.65), transparent 62%)' }}
        />

        {/* index + count */}
        <span className="relative flex w-full items-center justify-between">
          <span className="text-[0.6875rem] font-semibold tabular-nums text-ink-400">{fa2(i + 1)}</span>
          <span className={cn('rounded-full bg-white/70 px-2 py-0.5 text-[0.625rem] font-semibold tabular-nums backdrop-blur-sm', tint.pill)}>
            {num(c.productCount)} کالا
          </span>
        </span>

        {/* plate */}
        <span className="relative mt-3 block w-full px-[6%]">
          <span
            aria-hidden
            className={cn(
              'absolute inset-x-[10%] inset-y-[6%] rounded-full transition-transform duration-700 ease-silk group-hover:[transform:scale(1.15)]',
              tint.plate,
            )}
          />
          <span
            className={cn(
              'relative block aspect-square overflow-hidden rounded-[22px] border-[5px] border-white bg-white shadow-[0_18px_30px_-18px_rgba(48,44,41,.45)]',
              'transition-transform duration-700 ease-silk group-hover:rotate-0 group-hover:[transform:translateY(-4px)_scale(1.04)]',
              tilt,
            )}
          >
            <Image
              src={img}
              alt=""
              fill
              sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 200px"
              placeholder="blur"
              blurDataURL={c.imageBlur ?? PLACEHOLDER_BLUR}
              className="object-cover transition-transform duration-1000 ease-silk group-hover:[transform:scale(1.08)]"
            />
          </span>
        </span>

        {/* text */}
        <span className="relative mt-4 block text-[0.9375rem] font-bold text-ink-900 sm:text-[1rem]">{c.name}</span>
        {c.tagline && <span className="relative mt-1 line-clamp-1 block text-[0.6875rem] text-ink-500">{c.tagline}</span>}

        <span className="relative mt-auto flex pt-4">
          <span className="flex size-9 items-center justify-center rounded-full border border-ink-900/15 bg-white/50 text-ink-700 transition-all duration-500 ease-silk group-hover:rotate-[-45deg] group-hover:border-ink-900 group-hover:bg-ink-900 group-hover:text-cream-50">
            <ArrowLeft className="size-4" strokeWidth={1.8} />
          </span>
        </span>
      </Link>
    </motion.li>
  );
}
