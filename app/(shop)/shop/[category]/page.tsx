import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findCategory, getCategoryTree } from '@/lib/services/catalog';
import { loadShop } from '@/lib/services/shop-page';
import { ShopFacetsProvider } from '@/components/shop/facets';
import { ShopViewProvider } from '@/components/shop/view-context';
import { ShopToolbar, ActiveFilterChips } from '@/components/shop/shop-toolbar';
import { FilterPanel } from '@/components/shop/filter-panel';
import { CategoryHero } from '@/components/shop/category-hero';
import { CategoryChipRail } from '@/components/shop/collection-nav';
import { Crumbs, ListEnd, ShopEmpty, SizeGuideBand } from '@/components/shop/listing-parts';
import { ProductGrid } from '@/components/product/product-grid';
import { PLACEHOLDER_BLUR } from '@/lib/images';
import { num } from '@/lib/format';

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  const found = await findCategory(decodeURIComponent(category));
  if (!found) return { title: 'دسته یافت نشد' };
  const cat = found.category;
  return {
    title: cat.metaTitle || cat.name,
    description: (cat.metaDescription || cat.description || cat.tagline).slice(0, 155),
    openGraph: { title: `${cat.name} — الارادشاپ`, images: cat.image ? [cat.image] : undefined },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { category } = await params;
  const found = await findCategory(decodeURIComponent(category));
  if (!found) notFound();
  const { category: cat, node, path, descendantIds } = found;

  const sp = await searchParams;
  const base = `/shop/${cat.slug}`;
  const [{ query, results, products, facets, activeCount }, tree] = await Promise.all([
    loadShop(sp, { slug: cat.slug, ids: descendantIds }),
    getCategoryTree(),
  ]);
  // sub-categories of this node; leaves show their siblings instead
  const parent = path.length > 1 ? path[path.length - 2] : null;
  const findChildren = (id: number | null) => {
    if (id === null) return tree;
    const stack = [...tree];
    while (stack.length) {
      const n = stack.shift()!;
      if (n.id === id) return n.children;
      stack.push(...n.children);
    }
    return [];
  };
  const children = node.children;
  const siblings = findChildren(parent ? parent.id : null).filter((c) => c.id !== cat.id);
  const heroImage = cat.image ?? path.find((p) => p.image)?.image ?? null;
  const heroBlur = cat.imageBlur ?? path.find((p) => p.imageBlur)?.imageBlur ?? PLACEHOLDER_BLUR;
  const description = cat.description || path.slice().reverse().find((p) => p.description)?.description || '';

  return (
    <ShopFacetsProvider value={facets}>
      <ShopViewProvider>
        <div className="pt-4 sm:pt-6">
          <div className="container-x">
            {/* ─── cinematic hero ─── */}
            <Crumbs
              className="mb-4"
              items={[
                { href: '/', label: 'خانه' },
                { href: '/shop', label: 'فروشگاه' },
                ...path.slice(0, -1).map((p) => ({ href: `/shop/${p.slug}`, label: p.name })),
                { label: cat.name },
              ]}
            />

            <CategoryHero image={heroImage ?? '/images/hero.webp'} blur={heroBlur} alt={`دستهٔ ${cat.name}`}>
              <div className="flex items-end justify-between gap-6 text-cream-50">
                <div className="min-w-0 max-w-2xl">
                  {cat.tagline && (
                    <p className="mb-2 inline-flex items-center gap-2 text-[0.75rem] font-medium text-sage-300">
                      <span className="h-px w-6 bg-sage-300/70" aria-hidden />
                      {cat.tagline}
                    </p>
                  )}
                  <h1 className="display-lg">{cat.name}</h1>
                  {description && (
                    <p className="mt-3 line-clamp-3 max-w-[48ch] text-[0.8125rem] leading-[2] text-cream-50/75 max-sm:hidden sm:text-sm">
                      {description}
                    </p>
                  )}
                </div>
                <div className="hidden shrink-0 text-end sm:block">
                  <p className="text-[3rem] font-extrabold leading-none fa-num">{num(results.length)}</p>
                  <p className="mt-1 text-[0.75rem] text-cream-50/60">محصول در این دسته</p>
                </div>
              </div>
            </CategoryHero>

            {/* description on phones + sub-categories */}
            <div className="pb-6 pt-5 sm:pb-8 sm:pt-7">
              {description && (
                <p className="mb-5 text-[0.8125rem] leading-[2] text-ink-500 sm:hidden">
                  {description}
                  <span className="ms-2 text-ink-300">
                    — <span className="fa-num">{num(results.length)}</span> محصول
                  </span>
                </p>
              )}

              {children.length > 0 && (
                <div>
                  <p className="mb-3 text-[0.6875rem] font-semibold text-ink-400">زیردسته‌ها</p>
                  <CategoryChipRail
                    layoutId="cat-sub-active"
                    items={[
                      { key: 'self', href: base, label: `همهٔ ${cat.name}`, icon: 'all', count: node.productCount, active: true },
                      ...children.map((c) => ({
                        key: c.slug,
                        href: `/shop/${c.slug}`,
                        label: c.name,
                        image: c.image,
                        imageBlur: c.imageBlur,
                        count: c.productCount,
                      })),
                    ]}
                  />
                </div>
              )}

              {siblings.length > 0 && (
                <div className={children.length > 0 ? 'mt-5' : ''}>
                  <p className="mb-3 text-[0.6875rem] font-semibold text-ink-400">{parent ? `دیگر دسته‌های ${parent.name}` : 'دسته‌های دیگر'}</p>
                  <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
                    {parent && (
                      <Link
                        href={`/shop/${parent.slug}`}
                        className="flex h-11 shrink-0 items-center rounded-full bg-cream-200/80 px-4 text-[0.75rem] font-medium text-ink-700 transition-colors hover:bg-cream-300"
                      >
                        همهٔ {parent.name}
                      </Link>
                    )}
                    {siblings.map((s) => (
                      <Link
                        key={s.slug}
                        href={`/shop/${s.slug}`}
                        className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-[0.75rem] text-ink-600 shadow-[inset_0_0_0_1px_var(--color-line)] transition-shadow hover:shadow-[inset_0_0_0_1px_var(--color-sage-400)]"
                      >
                        {s.name}
                        <span className="text-[0.625rem] text-ink-300 fa-num">{num(s.productCount)}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <ShopToolbar query={query} base={base} resultCount={results.length} activeCount={activeCount} />
            <ActiveFilterChips query={query} base={base} />

            <div className="grid gap-8 lg:grid-cols-[232px_1fr] lg:gap-10 xl:gap-12">
              <aside className="hidden lg:block">
                <div className="no-scrollbar sticky top-36 max-h-[calc(100dvh-10rem)] overflow-y-auto pb-6">
                  <FilterPanel query={query} base={base} resultCount={results.length} />
                </div>
              </aside>

              <div className="min-w-0">
                {products.length ? (
                  <>
                    <ProductGrid products={products} priorityCount={4} />
                    <ListEnd count={products.length} />
                  </>
                ) : (
                  <ShopEmpty
                    title="در این دسته با فیلترهای فعلی چیزی نیست"
                    description="فیلتر رنگ یا سایز را بردارید، یا نگاهی به بقیهٔ دسته‌ها بیندازید."
                    primary={{ href: base, label: 'پاک کردن فیلترها' }}
                    secondary={{ href: '/shop', label: 'همهٔ محصولات' }}
                  />
                )}

                <SizeGuideBand />
              </div>
            </div>
          </div>
        </div>
      </ShopViewProvider>
    </ShopFacetsProvider>
  );
}
