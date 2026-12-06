'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowLeft, Heart, Plus, Star } from 'lucide-react';
import { PLACEHOLDER_BLUR } from '@/lib/images';
import { money, num } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ProductCardData } from '@/lib/card';
import { useIsWishlisted, useWishlist } from '@/lib/store/wishlist';

const EASE = [0.22, 1, 0.36, 1] as const;

export function ProductCard({
  product,
  priority = false,
  index = 0,
  className,
}: {
  product: ProductCardData;
  priority?: boolean;
  index?: number;
  className?: string;
}) {
  const defaultColor = React.useMemo(() => {
    const inStock = product.colors.filter((c) => (product.colorStock?.[c] ?? 1) > 0);
    return (inStock.length ? inStock : product.colors)[0] ?? '';
  }, [product.colors, product.colorStock]);
  const colorOf = (key: string) => product.palette[key] ?? { key, name: key, hex: '#E3D5C3', swatch: undefined };
  const [activeColor, setActiveColor] = React.useState(defaultColor);
  const wished = useIsWishlisted(product.id);
  const toggleWish = useWishlist((s) => s.toggle);
  const [pop, setPop] = React.useState(false);
  const uid = React.useId();

  const photos = product.images[activeColor]?.length ? product.images[activeColor] : product.images[''] ?? [];
  const primary = photos[0] ?? { src: '/images/hero.webp', blur: PLACEHOLDER_BLUR };
  const secondary = photos[1];
  const stock = product.colorStock?.[activeColor] ?? product.totalStock;
  const soldOut = product.totalStock <= 0;
  const low = !soldOut && stock > 0 && stock <= 5;
  const activeName = activeColor ? colorOf(activeColor).name : '';
  const href = `/product/${product.slug}`;

  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;

  const badge = soldOut
    ? { label: 'ناموجود', cls: 'bg-cream-50/90 text-ink-500' }
    : product.tags?.includes('new')
      ? { label: 'تازه', cls: 'bg-ink-900/85 text-cream-50' }
      : low
        ? { label: `فقط ${num(stock)} عدد`, cls: 'bg-blush-100/95 text-blush-500', dot: true }
        : product.tags?.includes('bestseller')
          ? { label: 'پرفروش', cls: 'bg-cream-50/90 text-ink-800' }
          : null;

  return (
    <motion.article
      className={cn('group/card relative', className)}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.7, delay: Math.min(index * 0.06, 0.42), ease: EASE }}
    >
      {/* ── media ── */}
      <div className="group relative overflow-hidden rounded-[22px] bg-cream-200 transition-[box-shadow,transform] duration-700 ease-silk sm:rounded-[26px] sm:group-hover/card:-translate-y-1 sm:group-hover/card:shadow-[0_28px_50px_-30px_rgba(48,44,41,.55)]">
        <Link href={href} className="block" aria-label={product.name} tabIndex={-1}>
          <div className="relative aspect-[4/5] w-full">
            <Image
              src={primary.src}
              alt={activeName ? `${product.name} — ${activeName}` : product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              placeholder="blur"
              blurDataURL={primary.blur}
              quality={82}
              priority={priority}
              className={cn(
                'object-cover transition-[transform,opacity,filter] duration-[900ms] ease-silk sm:group-hover/card:scale-[1.06]',
                secondary && 'sm:group-hover/card:opacity-0',
                soldOut && 'grayscale-[.35]',
              )}
            />
            {secondary && (
              <Image
                src={secondary.src}
                alt=""
                aria-hidden
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                placeholder="blur"
                blurDataURL={secondary.blur}
                quality={80}
                className="hidden scale-[1.1] object-cover opacity-0 transition-[transform,opacity] duration-[900ms] ease-silk sm:block sm:group-hover/card:scale-100 sm:group-hover/card:opacity-100"
              />
            )}
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-night-950/15 via-transparent to-night-950/25 opacity-60 transition-opacity duration-500 group-hover/card:opacity-100" />
            <span className="sheen" />
          </div>
        </Link>

        {/* top row: badges + wishlist */}
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2 sm:inset-x-3 sm:top-3">
          <div className="flex flex-col items-start gap-1.5">
            {badge && (
              <span className={cn('inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[0.625rem] font-semibold backdrop-blur-md sm:text-[0.6875rem]', badge.cls)}>
                {badge.dot && <span className="size-1.5 animate-pulse rounded-full bg-current" />}
                {badge.label}
              </span>
            )}
            {discount > 0 && !soldOut && (
              <span className="inline-flex h-6 items-center rounded-full bg-sage-500 px-2.5 text-[0.625rem] font-bold text-white sm:text-[0.6875rem]" dir="ltr">
                −{num(discount)}٪
              </span>
            )}
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={() => {
              setPop(true);
              setTimeout(() => setPop(false), 500);
              void toggleWish(product.id);
            }}
            aria-pressed={wished}
            aria-label={wished ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
            className={cn(
              'pointer-events-auto flex size-9 items-center justify-center rounded-full backdrop-blur-md transition-all duration-300',
              wished ? 'bg-blush-100 text-blush-500' : 'bg-cream-50/80 text-ink-700 hover:bg-white sm:opacity-0 sm:group-hover/card:opacity-100 sm:focus-visible:opacity-100',
            )}
          >
            <motion.span animate={pop ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.45, ease: EASE }} className="flex">
              <Heart className={cn('size-4', wished && 'fill-current')} strokeWidth={1.8} />
            </motion.span>
          </motion.button>
        </div>

        {/* desktop hover panel: sizes + CTA */}
        {!soldOut && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 hidden translate-y-[calc(100%+1rem)] transition-transform duration-500 ease-silk group-hover/card:pointer-events-auto group-hover/card:translate-y-0 group-focus-within/card:pointer-events-auto group-focus-within/card:translate-y-0 sm:block">
            <div className="glass flex items-center gap-2 rounded-[18px] p-1.5 ps-3 shadow-soft">
              <div className="min-w-0 flex-1">
                <p className="text-[0.5625rem] text-ink-400">سایزها</p>
                <div className="mt-0.5 flex gap-1 overflow-hidden">
                  {product.sizeLabels.slice(0, 4).map((s) => (
                    <span key={s} className="truncate text-[0.6875rem] font-medium text-ink-800">
                      {s}
                    </span>
                  ))}
                  {product.sizeLabels.length > 4 && <span className="text-[0.6875rem] text-ink-400">+{num(product.sizeLabels.length - 4)}</span>}
                </div>
              </div>
              <Link
                href={href}
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-[14px] bg-ink-900 px-3 text-[0.6875rem] font-medium text-cream-50 transition-colors hover:bg-ink-800"
              >
                خرید
                <ArrowLeft className="size-3.5" strokeWidth={2} />
              </Link>
            </div>
          </div>
        )}

        {/* mobile quick-view */}
        <Link
          href={href}
          className="absolute bottom-2.5 end-2.5 flex size-9 items-center justify-center rounded-full bg-cream-50/90 text-ink-800 shadow-soft backdrop-blur-md transition-transform duration-300 active:scale-90 sm:hidden"
          aria-label={`مشاهدهٔ ${product.name}`}
        >
          <Plus className="size-4" strokeWidth={2} />
        </Link>
      </div>

      {/* ── info ── */}
      <div className="mt-3 px-0.5 sm:mt-3.5">
        <div className="flex min-h-5 items-center justify-between gap-2">
          {product.colors.length > 1 ? (
            <div className="flex items-center gap-1" role="group" aria-label="رنگ‌ها">
              {product.colors.slice(0, 5).map((c) => {
                const co = colorOf(c);
                const out = (product.colorStock?.[c] ?? 1) <= 0;
                const on = activeColor === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setActiveColor(c)}
                    onMouseEnter={() => setActiveColor(c)}
                    aria-label={`رنگ ${co.name}${out ? ' (ناموجود)' : ''}`}
                    aria-pressed={on}
                    className="relative flex size-6 items-center justify-center"
                  >
                    <span
                      className={cn(
                        'size-3.5 rounded-full shadow-[inset_0_0_0_1px_rgba(48,44,41,.12)] transition-transform duration-300',
                        on ? 'scale-100' : 'scale-[.82] hover:scale-100',
                        out && 'opacity-40',
                      )}
                      style={{ backgroundColor: co.hex, backgroundImage: co.swatch }}
                    />
                    {on && <motion.span layoutId={`swatch-${uid}`} className="absolute inset-0.5 rounded-full ring-1 ring-ink-900/60" transition={{ duration: 0.3, ease: EASE }} />}
                  </button>
                );
              })}
              {product.colors.length > 5 && <span className="ms-0.5 text-[0.625rem] text-ink-400">+{num(product.colors.length - 5)}</span>}
            </div>
          ) : (
            <span className="text-[0.6875rem] text-ink-400">{activeName || product.subtitle}</span>
          )}
          {!!product.rating && product.rating > 0 && (
            <span className="flex shrink-0 items-center gap-1 text-[0.6875rem] text-ink-500">
              <Star className="size-3 fill-sage-500 text-sage-500" strokeWidth={0} />
              {num(Math.round(product.rating * 10) / 10)}
            </span>
          )}
        </div>

        <Link href={href} className="mt-1.5 block">
          <h3 className="line-clamp-2 text-[0.8125rem] font-semibold leading-[1.75] text-ink-900 transition-colors duration-300 group-hover/card:text-sage-700 sm:text-[0.9375rem]">
            {product.name}
          </h3>
        </Link>

        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className={cn('text-[0.9375rem] font-bold tracking-tight sm:text-base', soldOut ? 'text-ink-400' : 'text-ink-900')}>
            {money(product.price)}
            <span className="ms-1 text-[0.625rem] font-normal text-ink-400">تومان</span>
          </span>
          {discount > 0 && <span className="text-[0.6875rem] text-ink-300 line-through decoration-ink-200">{money(product.compareAtPrice!)}</span>}
        </div>
      </div>
    </motion.article>
  );
}
