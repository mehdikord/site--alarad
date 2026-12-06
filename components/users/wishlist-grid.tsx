'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Star, X } from 'lucide-react';
import { api, useUi } from '@/lib/store';
import type { WishlistItem } from '@/lib/services/account';
import { num, percent, toman } from '@/lib/format';
import { EmptyState } from '@/components/ui/misc';

export function WishlistGrid({ items: initial }: { items: WishlistItem[] }) {
  const router = useRouter();
  const notify = useUi((s) => s.notify);
  const [items, setItems] = React.useState(initial);

  const remove = async (w: WishlistItem) => {
    setItems((list) => list.filter((x) => x.productId !== w.productId));
    const r = await api<{ wishlisted: boolean }>('/api/wishlist', { productId: String(w.productId) });
    if (!r.ok || r.wishlisted) {
      setItems(initial);
      notify(r.message ?? 'حذف انجام نشد.', 'error');
      return;
    }
    notify('از علاقه‌مندی‌ها حذف شد.');
    router.refresh(); // nav badge
  };

  if (!items.length) {
    return (
      <div className="rounded-[22px] border border-line-soft bg-white">
        <EmptyState
          variant="heart"
          compact
          title="فهرست علاقه‌مندی‌ها خالی است"
          description="در صفحهٔ هر محصول روی آیکون قلب بزنید تا اینجا ذخیره شود."
          action={
            <Link href="/shop" className="inline-flex h-11 items-center rounded-xl bg-ink-900 px-5 text-[0.8125rem] font-medium text-cream-50 hover:bg-ink-800">
              گشتی در فروشگاه
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 xl:grid-cols-4">
      <AnimatePresence initial={false}>
        {items.map((w) => {
          const off = w.compareAtPrice && w.compareAtPrice > w.price ? ((w.compareAtPrice - w.price) / w.compareAtPrice) * 100 : 0;
          return (
            <motion.li key={w.productId} layout exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25 }} className="group relative">
              <Link href={`/product/${w.slug}`} className="block">
                <span className="relative block aspect-[4/5] overflow-hidden rounded-[16px] bg-cream-200">
                  {w.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={w.image}
                      alt={w.name}
                      loading="lazy"
                      className={`size-full object-cover transition-transform duration-700 ease-silk group-hover:scale-[1.04] ${w.inStock ? '' : 'opacity-60 grayscale-[35%]'}`}
                    />
                  )}
                  {off >= 1 && <span className="absolute start-2.5 top-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[0.6875rem] font-medium text-sage-700">{percent(off)} تخفیف</span>}
                  {!w.inStock && (
                    <span className="absolute inset-x-2.5 bottom-2.5 rounded-full bg-white/92 py-1 text-center text-[0.6875rem] text-ink-600">فعلاً ناموجود</span>
                  )}
                </span>
                <span className="mt-2.5 block text-[0.6875rem] text-ink-400">{w.category}</span>
                <span className="mt-0.5 line-clamp-1 block text-[0.8125rem] font-medium text-ink-900">{w.name}</span>
                <span className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-[0.8125rem] font-semibold text-ink-900 fa-num">
                    {toman(w.price)}
                    {off >= 1 && <s className="ms-1.5 text-[0.6875rem] font-normal text-ink-300">{num(w.compareAtPrice!)}</s>}
                  </span>
                  {w.rating > 0 && (
                    <span className="flex items-center gap-0.5 text-[0.6875rem] text-ink-500">
                      <Star className="size-3 fill-sage-400 text-sage-400" strokeWidth={1.5} />
                      {num(w.rating)}
                    </span>
                  )}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => remove(w)}
                aria-label={`حذف ${w.name} از علاقه‌مندی‌ها`}
                className="absolute end-2.5 top-2.5 flex size-8 items-center justify-center rounded-full bg-white/90 text-ink-500 shadow-soft backdrop-blur transition-colors hover:bg-white hover:text-blush-500"
              >
                <X className="size-3.5" strokeWidth={2} />
              </button>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
