'use client';

import { ProductCard } from '@/components/product/product-card';
import type { ProductCardData } from '@/lib/card';
import { cn } from '@/lib/utils';

/**
 * Mobile: snap-scrolling rail with a peek of the next card.
 * Tablet / desktop: calm 2- / 4-up grid. Same markup, so no layout shift when resizing.
 */
export function ProductRail({
  products,
  priorityCount = 0,
  className,
}: {
  products: ProductCardData[];
  priorityCount?: number;
  className?: string;
}) {
  return (
    <div className={cn('relative', className)}>
      <div className="rail no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
        {products.map((p, i) => (
          <div key={p.slug} data-card className="w-[64%] max-w-[280px] shrink-0 xs:w-[58%] sm:w-auto sm:max-w-none">
            <ProductCard product={p} index={i} priority={i < priorityCount} />
          </div>
        ))}
      </div>
    </div>
  );
}
