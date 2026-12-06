import type { Metadata } from 'next';
import { TAG_LABELS } from '@/lib/shop';
import { loadShop } from '@/lib/services/shop-page';
import { getCategoryTree } from '@/lib/services/catalog';
import { ShopFacetsProvider } from '@/components/shop/facets';
import { ShopViewProvider } from '@/components/shop/view-context';
import { ShopToolbar, ActiveFilterChips } from '@/components/shop/shop-toolbar';
import { FilterPanel } from '@/components/shop/filter-panel';
import { CategoryChipRail, TagChipRail } from '@/components/shop/collection-nav';
import { Crumbs, ListEnd, ShopEmpty } from '@/components/shop/listing-parts';
import { ProductGrid } from '@/components/product/product-grid';
import { num } from '@/lib/format';

export const metadata: Metadata = {
  title: 'فروشگاه — همهٔ محصولات',
  description: 'خرید آنلاین جوراب، جوراب‌شلواری، اکسسوری مو و شورت زنانه، مردانه و کودکان با فیلتر رنگ، سایز و قیمت.',
};

const TAGS = ['new', 'bestseller', 'gift', 'winter'] as const;

const TAG_COPY: Record<string, string> = {
  new: 'تازه‌ترین رسیده‌های الارادشاپ — رنگ‌ها و بافت‌هایی که همین هفته به قفسه‌ها اضافه شده‌اند.',
  bestseller: 'محبوب‌ترین‌ها به انتخاب خریداران؛ همان‌هایی که بارها و بارها دوباره سفارش داده می‌شوند.',
  gift: 'انتخاب‌هایی ظریف و بسته‌بندی‌پسند برای هدیه دادن به کسی که دوستش دارید.',
  winter: 'جوراب‌شلواری‌های پشمی و جوراب‌های گرم و نرم برای روزهای سرد سال.',
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [{ query, results, products, facets, activeCount }, categories] = await Promise.all([loadShop(params), getCategoryTree()]);

  const tag = query.tag && TAG_LABELS[query.tag] ? query.tag : null;
  const heading = tag ? TAG_LABELS[tag] : 'همهٔ محصولات';
  const copy = tag && TAG_COPY[tag]
    ? TAG_COPY[tag]
    : 'جوراب، جوراب‌شلواری، اکسسوری مو و لباس زیر — با فیلتر رنگ و سایز، دقیقاً همان چیزی را پیدا کنید که می‌خواهید.';
  const catalogueCount = categories.reduce((s, c) => s + c.productCount, 0);

  return (
    <ShopFacetsProvider value={facets}>
      <ShopViewProvider>
        <div className="pt-5 sm:pt-8">
          <div className="container-x">
            {/* ─── page header ─── */}
            <header className="pb-6 sm:pb-8">
              <Crumbs items={[{ href: '/', label: 'خانه' }, { label: 'فروشگاه' }]} />

              <div className="mt-5 flex flex-col gap-5 sm:mt-7 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
                <div className="min-w-0">
                  <span dir="ltr" className="inline-block text-[0.625rem] font-semibold uppercase tracking-[0.42em] text-sage-600">
                    Elarad · {tag ? 'Edit' : 'Shop'}
                  </span>
                  <h1 className="display-lg mt-2 text-ink-900">{heading}</h1>
                  <p className="mt-3 max-w-[46ch] text-[0.8125rem] leading-[2] text-ink-500 sm:text-sm">{copy}</p>
                </div>
                <div className="flex shrink-0 items-end gap-3 border-t border-line-soft pt-4 sm:border-0 sm:pt-0">
                  <span className="text-[2.75rem] font-extrabold leading-[0.9] text-ink-900 fa-num sm:text-[3.5rem]">
                    {num(results.length)}
                  </span>
                  <span className="pb-1 text-[0.75rem] leading-[1.6] text-ink-400">
                    محصول
                    <br />
                    در {num(categories.length)} دسته
                  </span>
                </div>
              </div>

              {/* categories (with thumbnails) + curated collections */}
              <div className="mt-7 space-y-3">
                <CategoryChipRail
                  items={[
                    { key: 'all', href: '/shop', label: 'همه', icon: 'all', count: catalogueCount, active: !tag },
                    ...categories.map((c) => ({
                      key: c.slug,
                      href: `/shop/${c.slug}`,
                      label: c.name,
                      image: c.image,
                      imageBlur: c.imageBlur,
                      count: c.productCount,
                    })),
                  ]}
                />
                <TagChipRail
                  tags={TAGS.map((t) => ({
                    key: t,
                    label: TAG_LABELS[t],
                    href: tag === t ? '/shop' : `/shop?tag=${t}`,
                    active: tag === t,
                  }))}
                />
              </div>
            </header>

            <ShopToolbar query={query} base="/shop" resultCount={results.length} activeCount={activeCount} />
            <ActiveFilterChips query={query} base="/shop" />

            <div className="grid gap-8 lg:grid-cols-[232px_1fr] lg:gap-10 xl:gap-12">
              <aside className="hidden lg:block">
                <div className="no-scrollbar sticky top-36 max-h-[calc(100dvh-10rem)] overflow-y-auto pb-6">
                  <FilterPanel query={query} base="/shop" resultCount={results.length} />
                </div>
              </aside>

              <div className="min-w-0">
                {products.length ? (
                  <>
                    <ProductGrid products={products} priorityCount={4} />
                    <ListEnd
                      count={products.length}
                      note="اگر سایز یا رنگ مورد نظرتان نبود، به‌زودی شارژ می‌شود. از دسته‌های دیگر هم الهام بگیرید."
                    />
                  </>
                ) : (
                  <ShopEmpty
                    title="چیزی با این فیلترها پیدا نشد"
                    description="فیلترها را کمی بازتر کنید یا از دسته‌های دیگر شروع کنید — محصولات تازه هر هفته اضافه می‌شود."
                    primary={{ href: '/shop', label: 'پاک کردن فیلترها' }}
                    secondary={{ href: '/shop?sort=newest', label: 'دیدن تازه‌ها' }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </ShopViewProvider>
    </ShopFacetsProvider>
  );
}
