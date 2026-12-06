'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowLeft, Flame, Star } from 'lucide-react';
import type { ProductCardData } from '@/lib/card';
import { PLACEHOLDER_BLUR } from '@/lib/images';
import { money, num } from '@/lib/format';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const fa2 = (n: number) => num(n).padStart(2, '۰');

/**
 * «پرفروش‌ترین‌های این ماه» — dark, ranked, horizontal.
 * Desktop: the section pins and vertical scroll drives the gallery sideways.
 * Mobile / reduced motion: a native snap-scrolling rail.
 */
export function BestSellers({ products }: { products: ProductCardData[] }) {
  const root = React.useRef<HTMLElement>(null);
  const [step, setStep] = React.useState(1);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const q = gsap.utils.selector(root);
        const track = q('[data-track]')[0] as HTMLElement;
        const viewport = q('[data-viewport]')[0] as HTMLElement;
        const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

        const tween = gsap.to(track, {
          x: () => distance(), // RTL: overflow sits to the left, so slide right
          ease: 'none',
          scrollTrigger: {
            trigger: q('[data-pin]')[0],
            start: 'top 64px',
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              gsap.set(q('[data-progress]'), { scaleX: self.progress });
              setStep(Math.min(products.length, Math.max(1, Math.round(self.progress * (products.length - 1)) + 1)));
            },
          },
        });

        // each card's photo drifts inside its frame while the track moves
        q('[data-parallax]').forEach((img) => {
          gsap.fromTo(
            img,
            { xPercent: -8 },
            {
              xPercent: 8,
              ease: 'none',
              scrollTrigger: { trigger: img, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
            },
          );
        });
      });
    },
    { scope: root, dependencies: [products.length] },
  );

  if (!products.length) return null;

  return (
    <section ref={root} className="px-2 py-6 sm:px-4 sm:py-10" aria-labelledby="best-heading">
      <div data-pin className="grain relative overflow-hidden rounded-[32px] bg-night-900 text-cream-50 sm:rounded-[44px] lg:h-[calc(100svh-80px)] lg:min-h-[620px]">
        {/* ambient */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <span className="absolute -top-32 end-[-8%] size-[30rem] animate-drift rounded-full bg-sage-600/25 blur-[110px]" />
          <span className="absolute -bottom-40 start-[10%] size-[26rem] animate-drift-slow rounded-full bg-blush-500/20 blur-[110px]" />
        </div>

        <div data-viewport className="relative flex h-full flex-col justify-center overflow-hidden py-8 sm:py-12 lg:py-0">
          <div data-track className="flex w-max items-center gap-4 px-5 will-change-transform sm:gap-6 sm:px-10 lg:gap-8 lg:ps-[5vw] lg:pe-[8vw] max-lg:snap-x max-lg:snap-mandatory max-lg:w-auto max-lg:overflow-x-auto max-lg:scroll-px-5 max-lg:pt-14 max-lg:pb-2 sm:max-lg:scroll-px-10 no-scrollbar">
            {/* intro panel */}
            <div className="w-[78vw] shrink-0 sm:w-[26rem] lg:w-[30vw] lg:max-w-[30rem] max-lg:snap-start">
              <p className="kicker !text-sage-300">
                <Flame className="size-3.5" strokeWidth={1.8} />
                محبوب‌ترین‌ها
              </p>
              <h2 id="best-heading" className="display-lg mt-4 text-cream-50">
                پرفروش‌ترین‌های <span className="text-sage-300">این ماه</span>
              </h2>
              <p className="mt-4 max-w-[38ch] text-[0.875rem] leading-[2] text-cream-200/65">
                انتخاب‌هایی که بیشترین بار سفارش داده شده‌اند و کمترین بازگشت را داشته‌اند — رتبه‌بندی بر اساس فروش واقعی همین ماه.
              </p>
              <div className="mt-8 flex items-center gap-5">
                <Link
                  href="/shop?sort=popular"
                  className="group inline-flex h-12 items-center gap-2.5 rounded-full bg-cream-50 pe-1.5 ps-5 text-[0.8125rem] font-medium text-ink-900 transition-transform duration-500 ease-silk hover:-translate-y-0.5"
                >
                  همهٔ پرفروش‌ها
                  <span className="flex size-9 items-center justify-center rounded-full bg-ink-900 text-cream-50 transition-transform duration-500 ease-silk group-hover:-rotate-45">
                    <ArrowLeft className="size-4" strokeWidth={2} />
                  </span>
                </Link>
                <span className="hidden items-baseline gap-1 tabular-nums text-cream-200/60 lg:flex" aria-hidden>
                  <span className="text-[1.75rem] font-extrabold text-cream-50">{fa2(step)}</span>/ {fa2(products.length)}
                </span>
              </div>
            </div>

            {products.map((p, i) => (
              <RankCard key={p.slug} product={p} rank={i + 1} />
            ))}

            {/* outro */}
            <Link
              href="/shop?sort=popular"
              className="group flex aspect-square w-[46vw] shrink-0 flex-col items-center justify-center gap-3 rounded-full border border-white/15 text-center transition-colors duration-500 hover:border-sage-300 hover:bg-white/[0.04] sm:w-56 lg:w-[16vw] max-lg:snap-start"
            >
              <span className="flex size-14 items-center justify-center rounded-full bg-cream-50 text-ink-900 transition-transform duration-700 ease-silk group-hover:-rotate-45 group-hover:scale-110">
                <ArrowLeft className="size-5" strokeWidth={1.8} />
              </span>
              <span className="text-[0.875rem] font-semibold">مشاهدهٔ همه</span>
              <span className="text-[0.6875rem] text-cream-200/55">مرتب‌شده بر اساس فروش</span>
            </Link>
          </div>

          {/* progress */}
          <div className="absolute inset-x-[5vw] bottom-8 hidden h-px bg-white/10 lg:block">
            <span data-progress className="absolute inset-0 origin-right scale-x-0 bg-sage-300" />
          </div>
        </div>
      </div>
    </section>
  );
}

function RankCard({ product, rank }: { product: ProductCardData; rank: number }) {
  const color = product.colors.find((c) => (product.colorStock?.[c] ?? 1) > 0) ?? product.colors[0] ?? '';
  const photo = (product.images[color]?.length ? product.images[color] : product.images['']) ?? [];
  const img = photo[0] ?? { src: '/images/hero.webp', blur: PLACEHOLDER_BLUR };
  const discount = product.compareAtPrice && product.compareAtPrice > product.price ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group relative w-[64vw] shrink-0 sm:w-[19rem] lg:w-[24vw] lg:max-w-[23rem] max-lg:snap-start"
      aria-label={`رتبهٔ ${num(rank)}: ${product.name}`}
    >
      <span
        data-rank
        aria-hidden
        className="text-outline pointer-events-none absolute -top-[0.42em] start-3 z-10 select-none text-[5.5rem] font-black leading-none text-cream-50/70 sm:text-[7rem]"
      >
        {fa2(rank)}
      </span>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[26px] bg-night-800">
        <div data-parallax className="absolute -inset-x-[12%] inset-y-0">
          <Image
            src={img.src}
            alt=""
            fill
            sizes="(max-width: 1024px) 64vw, 24vw"
            placeholder="blur"
            blurDataURL={img.blur}
            className="object-cover transition-transform duration-[1.1s] ease-silk group-hover:scale-[1.07]"
          />
        </div>
        <span className="absolute inset-0 bg-gradient-to-t from-night-950/80 via-night-950/5 to-transparent" />
        {discount > 0 && (
          <span className="absolute end-3 top-3 rounded-full bg-sage-400 px-2.5 py-1 text-[0.6875rem] font-bold text-ink-900" dir="ltr">
            −{num(discount)}٪
          </span>
        )}
        <div className="absolute inset-x-4 bottom-4">
          <div className="flex items-center gap-2 text-[0.6875rem] text-cream-200/80">
            {!!product.rating && (
              <span className="flex items-center gap-1">
                <Star className="size-3 fill-sage-300 text-sage-300" strokeWidth={0} />
                {num(Math.round(product.rating * 10) / 10)}
              </span>
            )}
            {!!product.reviewCount && <span>· {num(product.reviewCount)} نظر</span>}
          </div>
          <p className="mt-1.5 line-clamp-2 text-[0.9375rem] font-semibold leading-7 text-cream-50">{product.name}</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[1rem] font-bold">
              {money(product.price)} <span className="text-[0.625rem] font-normal text-cream-200/70">تومان</span>
            </span>
            <span className="flex -space-x-1 space-x-reverse">
              {product.colors.slice(0, 4).map((c) => (
                <span
                  key={c}
                  className="size-3.5 rounded-full border border-night-900"
                  style={{ backgroundColor: product.palette[c]?.hex ?? '#E3D5C3', backgroundImage: product.palette[c]?.swatch }}
                />
              ))}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
