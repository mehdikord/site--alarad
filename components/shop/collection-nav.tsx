'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Flame, Gift, LayoutGrid, Snowflake, Sparkles, type LucideIcon } from 'lucide-react';
import { num } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PLACEHOLDER_BLUR } from '@/lib/images';

const SPRING = { type: 'spring', stiffness: 420, damping: 36, mass: 0.7 } as const;

export interface CategoryChipItem {
  key: string;
  href: string;
  label: string;
  image?: string | null;
  imageBlur?: string | null;
  count?: number;
  active?: boolean;
  /** render a grid glyph instead of a thumbnail («همه») */
  icon?: 'all';
}

/**
 * Category chips with round thumbnails. Horizontal rail on phones, wraps on larger screens.
 * The active fill slides between chips (shared layoutId) when the URL changes within the same page.
 */
export function CategoryChipRail({
  items,
  layoutId = 'shop-cat-active',
  className,
  wrap = true,
}: {
  items: CategoryChipItem[];
  layoutId?: string;
  className?: string;
  /** wrap on ≥sm instead of scrolling */
  wrap?: boolean;
}) {
  return (
    <div
      className={cn(
        'no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6',
        wrap && 'sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0',
        className,
      )}
    >
      {items.map((it) => (
        <Link
          key={it.key}
          href={it.href}
          scroll={false}
          aria-current={it.active ? 'page' : undefined}
          className={cn(
            'group relative flex h-12 shrink-0 items-center gap-2.5 rounded-full ps-1.5 pe-4 text-[0.8125rem] transition-colors duration-300 ease-silk',
            it.active ? 'text-cream-50' : 'bg-white text-ink-700 shadow-[inset_0_0_0_1px_var(--color-line)] hover:shadow-[inset_0_0_0_1px_var(--color-sage-300)]',
          )}
        >
          {it.active && (
            <motion.span layoutId={layoutId} transition={SPRING} className="absolute inset-0 rounded-full bg-ink-900 shadow-lift" aria-hidden />
          )}
          <span
            className={cn(
              'relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full',
              it.active ? 'bg-cream-50/10' : 'bg-cream-200',
            )}
          >
            {it.icon === 'all' || !it.image ? (
              <LayoutGrid className="size-4 opacity-70" strokeWidth={1.6} />
            ) : (
              <Image
                src={it.image}
                alt=""
                fill
                sizes="36px"
                placeholder={it.imageBlur || PLACEHOLDER_BLUR ? 'blur' : 'empty'}
                blurDataURL={it.imageBlur || PLACEHOLDER_BLUR || undefined}
                className="object-cover transition-transform duration-500 ease-silk group-hover:scale-110"
              />
            )}
          </span>
          <span className="relative whitespace-nowrap font-medium">{it.label}</span>
          {typeof it.count === 'number' && (
            <span className={cn('relative text-[0.6875rem] fa-num', it.active ? 'text-cream-50/55' : 'text-ink-300')}>
              {num(it.count)}
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}

const TAG_STYLE: Record<string, { icon: LucideIcon; tone: string }> = {
  new: { icon: Sparkles, tone: 'bg-sage-100 text-sage-700 hover:bg-sage-200/80' },
  bestseller: { icon: Flame, tone: 'bg-blush-100 text-blush-500 hover:bg-blush-200/80' },
  gift: { icon: Gift, tone: 'bg-cream-200 text-ink-700 hover:bg-cream-300' },
  winter: { icon: Snowflake, tone: 'bg-frost-100 text-frost-800 hover:bg-frost-300/50' },
};

/** curated collections (tags) — tinted pills with a glyph, distinct from the category chips */
export function TagChipRail({
  tags,
  className,
}: {
  tags: { key: string; label: string; href: string; active: boolean }[];
  className?: string;
}) {
  return (
    <div className={cn('no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0', className)}>
      {tags.map((t) => {
        const style = TAG_STYLE[t.key] ?? TAG_STYLE.gift;
        const Icon = style.icon;
        return (
          <Link
            key={t.key}
            href={t.href}
            scroll={false}
            aria-current={t.active ? 'page' : undefined}
            className={cn(
              'relative flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[0.75rem] font-medium transition-colors duration-300 ease-silk',
              t.active ? 'text-cream-50' : style.tone,
            )}
          >
            {t.active && <motion.span layoutId="shop-tag-active" transition={SPRING} className="absolute inset-0 rounded-full bg-ink-900" aria-hidden />}
            <Icon className="relative size-3.5" strokeWidth={1.8} />
            <span className="relative whitespace-nowrap">{t.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
