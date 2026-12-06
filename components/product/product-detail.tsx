'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Truck, RotateCcw, Ruler } from 'lucide-react';
import type { Product } from '@/lib/types';
import { imagesForColor } from '@/lib/card';
import { money, num, toman } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useCart, makeCartItem, useUi, useAuth, api } from '@/lib/store';
import { Gallery } from '@/components/product/gallery';
import { Stars } from '@/components/ui/misc';
import { StockBadge } from '@/components/ui/badge';

const EASE = [0.22, 1, 0.36, 1] as const;
const SPRING = { type: 'spring', stiffness: 440, damping: 34, mass: 0.7 } as const;

export interface ProductDetailProps {
  product: Product;
  /** colorStock[color][size] = stock */
  stockMatrix: Record<string, Record<string, number>>;
  categoryName: string;
  freeShippingThreshold: number;
  wishlisted?: boolean;
}

export function ProductDetail({ product, stockMatrix, categoryName, freeShippingThreshold, wishlisted = false }: ProductDetailProps) {
  const add = useCart((s) => s.add);
  const notify = useUi((s) => s.notify);
  const user = useAuth((s) => s.user);
  const colorOf = (key: string) => product.palette[key] ?? { key, name: key || 'تک‌رنگ', hex: '#E3D5C3', swatch: undefined };
  const sizeLabel = (key: string) => product.sizeMeta[key]?.label ?? key;
  const sizeNote = (key: string) => product.sizeMeta[key]?.note;

  const firstAvailableColor =
    product.colors.find((c) => Object.values(stockMatrix[c] ?? {}).some((n) => n > 0)) ?? product.colors[0];
  const [color, setColor] = React.useState(firstAvailableColor);
  // '' is a real size key (products without sizes), so «no selection» is null, never a falsy check
  const [size, setSize] = React.useState<string | null>(
    () => product.sizes.find((s) => (stockMatrix[firstAvailableColor]?.[s] ?? 0) > 0) ?? null,
  );
  const [qty, setQty] = React.useState(1);
  const [wish, setWish] = React.useState(wishlisted);
  const [flash, setFlash] = React.useState(false);

  const sizesForColor = stockMatrix[color] ?? {};
  const availableSizes = product.sizes.filter((s) => (sizesForColor[s] ?? 0) > 0);

  // keep a valid size selected when the colour changes
  React.useEffect(() => {
    setSize((prev) => (prev !== null && (sizesForColor[prev] ?? 0) > 0 ? prev : availableSizes[0] ?? null));
    setQty(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color]);

  const stock = size !== null ? sizesForColor[size] ?? 0 : 0;
  const totalStock = Object.values(stockMatrix).reduce(
    (sum, sizes) => sum + Object.values(sizes).reduce((a, b) => a + b, 0),
    0,
  );
  const soldOut = totalStock <= 0;
  const low = !soldOut && stock > 0 && stock <= 5;
  const images = imagesForColor(product.images, color || null).map((im, i) => ({ src: im.src, blur: im.blur, key: `${im.src}-${i}` }));
  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : 0;
  const hasColors = !(product.colors.length === 1 && product.colors[0] === '');
  const hasSizes = !(product.sizes.length === 1 && product.sizes[0] === '');
  const canBuy = !soldOut && stock > 0;

  const handleAdd = () => {
    if (size === null || stock <= 0) {
      notify('لطفاً رنگ و سایز موجود را انتخاب کنید.', 'error');
      return;
    }
    const item = makeCartItem(product, color, size, qty);
    if (!item) {
      notify('این ترکیب رنگ و سایز موجود نیست.', 'error');
      return;
    }
    add(item);
    notify('به سبد خرید اضافه شد.', 'success');
    setFlash(true);
    setTimeout(() => setFlash(false), 1600);
  };

  const toggleWish = async () => {
    if (!user) {
      notify('برای ذخیرهٔ علاقه‌مندی‌ها ابتدا وارد حساب شوید.');
      return;
    }
    setWish((w) => !w);
    const res = await api<{ wishlisted: boolean }>('/api/wishlist', { productId: product.id });
    if (res.ok) {
      setWish(res.wishlisted);
      notify(res.wishlisted ? 'به علاقه‌مندی‌ها اضافه شد.' : 'از علاقه‌مندی‌ها حذف شد.', 'success');
    } else setWish((w) => !w);
  };

  const ctaLabel = (short?: boolean) => (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={flash ? 'flash' : soldOut ? 'out' : canBuy ? 'add' : 'pick'}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.22, ease: EASE }}
        className="inline-flex items-center gap-2"
      >
        {flash ? (
          <>
            <Check className="size-4" strokeWidth={2.4} />
            {short ? 'اضافه شد' : 'به سبد اضافه شد'}
          </>
        ) : soldOut ? (
          'ناموجود'
        ) : !canBuy ? (
          'ناموجود در این ترکیب'
        ) : (
          <>
            <ShoppingBag className="size-4" strokeWidth={1.8} />
            {short ? 'افزودن به سبد' : 'افزودن به سبد خرید'}
          </>
        )}
      </motion.span>
    </AnimatePresence>
  );

  return (
    <>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] md:gap-10 xl:gap-16">
        {/* gallery — sticks while the (longer) info column scrolls */}
        <div className="md:sticky md:top-24 md:self-start">
          <Gallery images={images} alt={product.name} />
        </div>

        <div className="min-w-0">
          {/* ─── header ─── */}
          <div className="flex items-center justify-between gap-3">
            <Link
              href={`/shop/${product.category}`}
              className="inline-flex h-8 items-center gap-2 rounded-full bg-sage-50 px-3 text-[0.6875rem] font-medium text-sage-700 shadow-[inset_0_0_0_1px_var(--color-sage-200)] transition-colors hover:bg-sage-100"
            >
              <span className="size-1.5 rounded-full bg-sage-500" aria-hidden />
              {categoryName}
            </Link>
            {/* wishlist lives here on phones (the CTA row is in the sticky bar) */}
            <WishButton active={wish} onClick={toggleWish} className="size-11 sm:hidden" />
          </div>

          <h1 className="mt-3 text-[1.625rem] font-extrabold leading-[1.45] text-ink-900 sm:text-[2rem] lg:text-[2.25rem] lg:leading-[1.35]">
            {product.name}
          </h1>
          {product.subtitle && <p className="mt-1.5 text-[0.875rem] leading-[1.9] text-ink-400">{product.subtitle}</p>}

          <button
            type="button"
            onClick={() => document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' })}
            className="mt-3 inline-flex h-9 items-center gap-2 rounded-full text-[0.75rem] text-ink-500 transition-colors hover:text-ink-900"
          >
            <Stars rating={product.rating} size={14} />
            <span className="font-semibold text-ink-800 fa-num">{num(product.rating)}</span>
            <span className="text-ink-300 underline decoration-line underline-offset-4">
              <span className="fa-num">{num(product.reviewCount)}</span> نظر
            </span>
          </button>

          {/* ─── price ─── */}
          <div className="mt-4 flex flex-wrap items-end gap-x-3 gap-y-2">
            <p className="text-[1.875rem] font-extrabold leading-none text-ink-900 fa-num sm:text-[2.125rem]">
              {money(product.price)}
              <span className="ms-1.5 text-[0.8125rem] font-medium text-ink-400">تومان</span>
            </p>
            {discount > 0 && (
              <div className="flex items-center gap-2 pb-0.5">
                <span className="text-[0.875rem] text-ink-300 line-through decoration-ink-300/70 fa-num">{money(product.compareAtPrice!)}</span>
                <span className="rounded-full bg-blush-500 px-2.5 py-1 text-[0.6875rem] font-semibold text-white fa-num">
                  {num(discount)}٪ تخفیف
                </span>
              </div>
            )}
          </div>
          {discount > 0 && (
            <p className="mt-2 text-[0.75rem] text-sage-700">
              <span className="fa-num">{toman(product.compareAtPrice! - product.price)}</span> صرفه‌جویی در این خرید
            </p>
          )}

          {/* ─── highlights ─── */}
          {product.highlights.length > 0 && (
            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {product.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2 text-[0.8125rem] leading-[1.8] text-ink-600">
                  <span className="mt-1 flex size-4 shrink-0 items-center justify-center rounded-full bg-sage-100">
                    <Check className="size-2.5 text-sage-700" strokeWidth={3} />
                  </span>
                  {h}
                </li>
              ))}
            </ul>
          )}

          <div className="my-6 h-px bg-line-soft" />

          {/* ─── colour ─── */}
          {hasColors && (
            <fieldset>
              <legend className="mb-3 flex w-full items-center justify-between">
                <span className="text-[0.8125rem] font-semibold text-ink-900">
                  رنگ <span className="ms-1 font-normal text-ink-500">{colorOf(color).name}</span>
                </span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => {
                  const co = colorOf(c);
                  const colStock = Object.values(stockMatrix[c] ?? {}).reduce((a, b) => a + b, 0);
                  const active = color === c;
                  const out = colStock === 0;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-pressed={active}
                      aria-label={`رنگ ${co.name}${out ? ' — ناموجود' : ''}`}
                      className={cn(
                        'relative flex h-12 items-center gap-2.5 rounded-full ps-1.5 pe-4 text-[0.75rem] transition-colors duration-300',
                        active ? 'text-ink-900' : 'text-ink-500 hover:text-ink-900',
                      )}
                    >
                      <span
                        className={cn(
                          'absolute inset-0 rounded-full transition-shadow duration-300',
                          active ? 'shadow-none' : 'shadow-[inset_0_0_0_1px_var(--color-line)] hover:shadow-[inset_0_0_0_1px_var(--color-sage-300)]',
                        )}
                        aria-hidden
                      />
                      {active && (
                        <motion.span
                          layoutId="pdp-color-ring"
                          transition={SPRING}
                          className="absolute inset-0 rounded-full bg-white shadow-[inset_0_0_0_1.5px_var(--color-ink-900),0_6px_16px_-10px_rgba(48,44,41,.45)]"
                          aria-hidden
                        />
                      )}
                      <span className="relative size-9 overflow-hidden rounded-full shadow-[inset_0_0_0_1px_rgba(58,50,44,.12)]">
                        <span className="absolute inset-0" style={{ backgroundColor: co.hex, backgroundImage: co.swatch }} />
                        {out && (
                          <span className="absolute inset-0 flex items-center justify-center bg-cream-50/40">
                            <span className="h-px w-[130%] -rotate-45 bg-ink-500/80" />
                          </span>
                        )}
                      </span>
                      <span className={cn('relative whitespace-nowrap', active && 'font-semibold', out && 'text-ink-300')}>
                        {co.name}
                        {out && <span className="ms-1 text-[0.625rem]">(ناموجود)</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {/* ─── size ─── */}
          {hasSizes && (
            <fieldset className={cn(hasColors && 'mt-6')}>
              <legend className="mb-3 flex w-full items-center justify-between">
                <span className="text-[0.8125rem] font-semibold text-ink-900">
                  سایز {size && <span className="ms-1 font-normal text-ink-500">{sizeLabel(size)}</span>}
                </span>
                <Link
                  href="/help#sizes"
                  className="inline-flex h-9 items-center gap-1.5 text-[0.75rem] text-sage-700 underline decoration-sage-300 underline-offset-4 hover:text-sage-600"
                >
                  <Ruler className="size-3.5" strokeWidth={1.7} />
                  راهنمای سایز
                </Link>
              </legend>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => {
                  const n = sizesForColor[s] ?? 0;
                  const active = size === s;
                  const out = n <= 0;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => !out && setSize(s)}
                      disabled={out}
                      aria-pressed={active}
                      aria-label={`سایز ${sizeLabel(s)}${out ? ' — ناموجود در این رنگ' : ''}`}
                      title={out ? 'این سایز در این رنگ ناموجود است' : sizeNote(s)}
                      className={cn(
                        'relative h-12 min-w-16 overflow-hidden rounded-2xl px-4 text-[0.875rem] transition-colors duration-300',
                        active
                          ? 'font-semibold text-cream-50'
                          : out
                            ? 'cursor-not-allowed bg-cream-100 text-ink-300'
                            : 'bg-white text-ink-700 shadow-[inset_0_0_0_1px_var(--color-line)] hover:shadow-[inset_0_0_0_1px_var(--color-sage-400)]',
                      )}
                    >
                      {active && <motion.span layoutId="pdp-size-fill" transition={SPRING} className="absolute inset-0 rounded-2xl bg-ink-900" aria-hidden />}
                      <span className="relative fa-num">{sizeLabel(s)}</span>
                      {out && (
                        <svg className="absolute inset-0 size-full text-ink-200" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden>
                          <line x1="0" y1="100" x2="100" y2="0" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
              {size && sizeNote(size) && <p className="mt-2.5 text-[0.75rem] text-ink-400">{sizeNote(size)}</p>}
            </fieldset>
          )}

          {/* ─── stock state ─── */}
          <div className="mt-5 flex min-h-7 items-center" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${color}-${size}-${stock}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                {soldOut ? (
                  <StockLine tone="muted">این محصول فعلاً موجود نیست — به‌زودی شارژ می‌شود.</StockLine>
                ) : low ? (
                  <StockLine tone="low">
                    تنها <span className="fa-num">{num(stock)}</span> عدد در انبار — پیش از پایان موجودی ثبت کنید
                  </StockLine>
                ) : stock > 0 ? (
                  <StockLine tone="ok">موجود در انبار — آمادهٔ ارسال</StockLine>
                ) : (
                  <StockLine tone="muted">این ترکیب رنگ و سایز ناموجود است.</StockLine>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* ─── CTA (≥sm; phones use the sticky bar) ─── */}
          <div className="mt-5 hidden items-center gap-2.5 sm:flex">
            <Stepper value={qty} onChange={setQty} max={Math.max(stock, 1)} disabled={!canBuy} />
            <motion.button
              type="button"
              onClick={handleAdd}
              disabled={!canBuy}
              whileTap={{ scale: 0.98 }}
              className={cn(
                'group relative flex h-14 flex-1 items-center justify-center overflow-hidden rounded-full text-[0.9375rem] font-semibold text-cream-50 transition-[background-color,box-shadow] duration-300 disabled:pointer-events-none disabled:opacity-45',
                flash ? 'bg-sage-600' : 'bg-ink-900 shadow-[0_14px_30px_-16px_rgba(48,44,41,.7)] hover:bg-ink-800',
              )}
            >
              <span className="sheen" aria-hidden />
              {ctaLabel()}
            </motion.button>
            <WishButton active={wish} onClick={toggleWish} className="size-14" />
          </div>

          {/* ─── trust ─── */}
          <ul className="mt-6 grid grid-cols-3 gap-2">
            {[
              { icon: Truck, title: 'ارسال سریع', note: `رایگان بالای ${toman(freeShippingThreshold)}` },
              { icon: RotateCcw, title: '۷ روز بازگشت', note: 'بدون پرسش اضافه' },
              { icon: ShieldCheck, title: 'ضمانت اصالت', note: 'کیفیت تضمین‌شده' },
            ].map(({ icon: Icon, title, note }) => (
              <li key={title} className="rounded-[20px] bg-cream-100 px-3 py-3.5 sm:px-4">
                <Icon className="size-[18px] text-sage-600" strokeWidth={1.6} />
                <p className="mt-2 text-[0.75rem] font-semibold text-ink-900">{title}</p>
                <p className="mt-0.5 text-[0.625rem] leading-[1.7] text-ink-400 fa-num">{note}</p>
              </li>
            ))}
          </ul>

          {/* ─── details ─── */}
          <div className="mt-8">
            <DetailSection index={1} title="توضیحات محصول" defaultOpen>
              <div className="space-y-3">
                {product.description.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </DetailSection>
            {product.specs.length > 0 && (
              <DetailSection index={2} title="مشخصات محصول">
                <dl className="overflow-hidden rounded-2xl bg-cream-100/70">
                  {product.specs.map((s) => (
                    <div key={s.id} className="grid grid-cols-[minmax(84px,38%)_1fr] gap-3 px-4 py-2.5 odd:bg-cream-100">
                      <dt className="text-ink-400">{s.title}</dt>
                      <dd className="text-ink-800">{s.display}</dd>
                    </div>
                  ))}
                </dl>
              </DetailSection>
            )}
            <DetailSection index={product.specs.length > 0 ? 3 : 2} title="ارسال و بازگشت">
              <ul className="space-y-2">
                <li>ارسال با پست پیشتاز: ۲ تا ۴ روز کاری (رایگان برای سفارش‌های بالای {toman(freeShippingThreshold)}).</li>
                <li>ارسال سریع تهران و کرج: همان روز برای سفارش‌های تا ساعت ۱۲.</li>
                <li>بازگشت یا تعویض تا ۷ روز پس از دریافت، در صورت باز نشدن بسته‌بندی بهداشتی.</li>
                <li>کد رهگیری مرسوله پس از ارسال در بخش «سفارش‌های من» نمایش داده می‌شود.</li>
              </ul>
            </DetailSection>
            <DetailSection index={product.specs.length > 0 ? 4 : 3} title="سایزبندی و انتخاب درست">
              <p className="mb-2">{product.sizes.map((s) => `${sizeLabel(s)}${sizeNote(s) ? ` — ${sizeNote(s)}` : ''}`).join(' · ')}</p>
              <p>اگر بین دو سایز هستید، سایز بزرگ‌تر را انتخاب کنید؛ کشباف الارادشاپ بعد از چند شست‌وشو جمع نمی‌شود.</p>
            </DetailSection>
          </div>
        </div>
      </div>

      {/* ─── sticky buy bar (phones) ─── */}
      <motion.div
        initial={{ y: '120%' }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, delay: 0.3, ease: EASE }}
        className="fixed inset-x-0 bottom-0 z-40 px-3 sm:hidden"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <div className="glass flex items-center gap-3 rounded-[26px] p-2 ps-4 shadow-float">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 truncate text-[0.6875rem] text-ink-500">
              {hasColors && (
                <>
                  <span
                    className="size-3 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgba(58,50,44,.15)]"
                    style={{ backgroundColor: colorOf(color).hex, backgroundImage: colorOf(color).swatch }}
                  />
                  <span className="truncate">{colorOf(color).name}</span>
                </>
              )}
              {hasSizes && size && (
                <>
                  {hasColors && <span className="text-ink-200">·</span>}
                  <span className="whitespace-nowrap">سایز {sizeLabel(size)}</span>
                </>
              )}
            </p>
            <p className="mt-0.5 flex items-baseline gap-1.5 text-[1.0625rem] font-extrabold leading-tight text-ink-900 fa-num">
              {money(product.price * qty)}
              <span className="text-[0.625rem] font-normal text-ink-400">تومان</span>
              {discount > 0 && <span className="text-[0.6875rem] font-normal text-ink-300 line-through">{money(product.compareAtPrice!)}</span>}
            </p>
          </div>
          <motion.button
            type="button"
            onClick={handleAdd}
            disabled={!canBuy}
            whileTap={{ scale: 0.97 }}
            className={cn(
              'flex h-12 min-w-[9.5rem] shrink-0 items-center justify-center rounded-full px-5 text-[0.8125rem] font-semibold text-cream-50 transition-colors duration-300 disabled:opacity-45',
              flash ? 'bg-sage-600' : 'bg-ink-900',
            )}
          >
            {ctaLabel(true)}
          </motion.button>
        </div>
      </motion.div>
    </>
  );
}

/* ───────────────────────── pieces ───────────────────────── */

function WishButton({ active, onClick, className }: { active: boolean; onClick: () => void; className?: string }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.9 }}
      aria-pressed={active}
      aria-label={active ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full transition-[background-color,color,box-shadow] duration-300',
        active
          ? 'bg-blush-100 text-blush-500 shadow-[inset_0_0_0_1px_var(--color-blush-300)]'
          : 'bg-white text-ink-500 shadow-[inset_0_0_0_1px_var(--color-line)] hover:text-blush-500',
        className,
      )}
    >
      <motion.span key={String(active)} initial={{ scale: active ? 0.6 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
        <Heart className={cn('size-[18px]', active && 'fill-current')} strokeWidth={1.7} />
      </motion.span>
    </motion.button>
  );
}

function Stepper({ value, onChange, max, disabled }: { value: number; onChange: (v: number) => void; max: number; disabled?: boolean }) {
  return (
    <div
      className={cn('inline-flex h-14 items-center rounded-full bg-white shadow-[inset_0_0_0_1px_var(--color-line)]', disabled && 'opacity-50')}
      role="group"
      aria-label="تعداد"
    >
      <button
        type="button"
        onClick={() => onChange(Math.min(value + 1, max))}
        disabled={disabled || value >= max}
        aria-label="افزایش تعداد"
        className="flex size-12 items-center justify-center rounded-full text-ink-500 transition-colors hover:text-ink-900 disabled:opacity-30"
      >
        <Plus className="size-4" strokeWidth={2} />
      </button>
      <span className="min-w-6 text-center text-[0.9375rem] font-semibold text-ink-900 fa-num" aria-live="polite">
        {num(value)}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.max(value - 1, 1))}
        disabled={disabled || value <= 1}
        aria-label="کاهش تعداد"
        className="flex size-12 items-center justify-center rounded-full text-ink-500 transition-colors hover:text-ink-900 disabled:opacity-30"
      >
        <Minus className="size-4" strokeWidth={2} />
      </button>
    </div>
  );
}

function StockLine({ tone, children }: { tone: 'ok' | 'low' | 'muted'; children: React.ReactNode }) {
  return (
    <p
      className={cn(
        'flex items-center gap-2 text-[0.8125rem]',
        tone === 'ok' ? 'text-sage-700' : tone === 'low' ? 'text-blush-500' : 'text-ink-400',
      )}
    >
      <span className="relative flex size-2">
        {tone !== 'muted' && (
          <span className={cn('absolute inset-0 animate-ping rounded-full opacity-60', tone === 'ok' ? 'bg-sage-400' : 'bg-blush-300')} />
        )}
        <span className={cn('relative size-2 rounded-full', tone === 'ok' ? 'bg-sage-500' : tone === 'low' ? 'bg-blush-500' : 'bg-ink-200')} />
      </span>
      <span>{children}</span>
    </p>
  );
}

function DetailSection({
  index,
  title,
  defaultOpen = false,
  children,
}: {
  index: number;
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  const id = React.useId();
  return (
    <div className="border-t border-line-soft last:border-b">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        className="group flex min-h-16 w-full items-center gap-4 py-4 text-start"
      >
        <span dir="ltr" className="w-6 text-[0.625rem] font-semibold tracking-[0.2em] text-ink-300">
          {String(index).padStart(2, '0')}
        </span>
        <span className="flex-1 text-[0.9375rem] font-semibold text-ink-900">{title}</span>
        <span
          className={cn(
            'flex size-9 items-center justify-center rounded-full transition-colors duration-300',
            open ? 'bg-ink-900 text-cream-50' : 'bg-cream-200 text-ink-600 group-hover:bg-cream-300',
          )}
        >
          <Plus className={cn('size-4 transition-transform duration-400 ease-silk', open && 'rotate-45')} strokeWidth={1.8} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.38, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="pb-6 sm:ps-10 text-[0.8125rem] leading-[2] text-ink-500">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function StickyBuyBarSpacer() {
  return <div className="h-24 sm:hidden" aria-hidden />;
}

export { StockBadge, Minus, Plus };
