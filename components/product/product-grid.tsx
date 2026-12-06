'use client';

import { ProductCard } from '@/components/product/product-card';
import { useShopView } from '@/components/shop/view-context';
import type { ProductCardData } from '@/lib/card';
import { cn } from '@/lib/utils';

/**
 * Product grid.
 * - Inside the shop (ShopViewProvider) the desktop density follows the toolbar toggle (3 / 4 columns beside the filter rail).
 * - Elsewhere (related products) it spans the full container: 2 → 4 columns.
 */
export function ProductGrid({
  products,
  className,
  priorityCount = 0,
  columns = 4,
}: {
  products: ProductCardData[];
  className?: string;
  priorityCount?: number;
  columns?: 3 | 4;
}) {
  const view = useShopView();
  const cols = view?.cols ?? columns;

  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-11',
        view
          ? cols === 4
            ? 'md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4'
            : 'md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3'
          : cols === 4
            ? 'md:grid-cols-3 lg:grid-cols-4'
            : 'md:grid-cols-3',
        className,
      )}
    >
      {products.map((p, i) => (
        <ProductCard key={`${p.slug}-${i}`} product={p} index={i % 8} priority={i < priorityCount} />
      ))}
    </div>
  );
}
