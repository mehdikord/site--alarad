import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProductBySlug, getProductMeta, relatedProducts, approvedReviews } from '@/lib/services/catalog';
import { toCardData } from '@/lib/card';
import { getSettings } from '@/lib/settings';
import { getUser } from '@/lib/auth/user';
import { db } from '@/lib/db';
import type { Product } from '@/lib/types';
import { ProductDetail, StickyBuyBarSpacer } from '@/components/product/product-detail';
import { ProductGrid } from '@/components/product/product-grid';
import { ReviewsBlock } from '@/components/product/reviews-block';
import { ProductStory } from '@/components/product/product-story';
import { Crumbs } from '@/components/shop/listing-parts';
import { ArrowLeft } from 'lucide-react';
import { mediaUrl } from '@/lib/media/types';

/** colour → size → stock */
function stockMatrixOf(product: Product) {
  const matrix: Record<string, Record<string, number>> = {};
  for (const c of product.colors) {
    matrix[c] = {};
    for (const s of product.sizes) matrix[c][s] = product.variants.find((v) => v.color === c && v.size === s)?.stock ?? 0;
  }
  return matrix;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const meta = await getProductMeta(decodeURIComponent(slug));
  if (!meta) return { title: 'محصول یافت نشد' };
  return {
    title: meta.metaTitle || meta.name,
    description: meta.metaDescription || meta.subtitle || meta.name,
    openGraph: {
      title: meta.name,
      description: meta.subtitle ?? undefined,
      images: meta.images[0] ? [mediaUrl(meta.images[0].media.path)] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(decodeURIComponent(slug));
  if (!product) notFound();

  const [reviews, relatedRaw, settings, user] = await Promise.all([
    approvedReviews(product.id),
    relatedProducts(product, 4),
    getSettings(),
    getUser(),
  ]);
  const matrix = stockMatrixOf(product);
  const related = relatedRaw.map(toCardData);
  const wishlisted = user
    ? !!(await db.wishlist.findUnique({ where: { userId_productId: { userId: user.id, productId: BigInt(product.id) } } }))
    : false;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description[0] ?? product.subtitle,
    image: product.images.slice(0, 4).map((i) => i.src),
    brand: { '@type': 'Brand', name: 'الارادشاپ' },
    aggregateRating: { '@type': 'AggregateRating', ratingValue: product.rating, reviewCount: product.reviewCount },
    ...(product.specs.length
      ? { additionalProperty: product.specs.map((s) => ({ '@type': 'PropertyValue', name: s.title, value: s.display })) }
      : {}),
    offers: {
      '@type': 'Offer',
      price: product.price * 10, // prices are stored in Toman
      priceCurrency: 'IRR',
      availability: Object.values(matrix).some((s) => Object.values(s).some((n) => n > 0))
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <div className="pt-3 sm:pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <div className="container-x">
        <Crumbs
          className="mb-3 sm:mb-5"
          items={[
            { href: '/', label: 'خانه' },
            { href: '/shop', label: 'فروشگاه' },
            ...product.categoryPath.map((c) => ({ href: `/shop/${c.slug}`, label: c.name })),
            { label: product.name },
          ]}
        />

        <ProductDetail
          product={product}
          stockMatrix={matrix}
          categoryName={product.categoryName}
          freeShippingThreshold={settings.freeShippingThreshold}
          wishlisted={wishlisted}
        />

        <ProductStory html={product.descriptionHtml} video={product.video} name={product.name} />

        <div className="mt-16 sm:mt-24">
          <ReviewsBlock reviews={reviews} rating={product.rating} reviewCount={product.reviewCount} productId={product.id} />
        </div>

        {related.length > 0 && (
          <section aria-labelledby="related-title" className="mt-16 border-t border-line-soft pb-6 pt-12 sm:mt-24 sm:pt-16">
            <div className="mb-7 flex items-end justify-between gap-4 sm:mb-10">
              <div>
                <p className="kicker">شاید بپسندید</p>
                <h2 id="related-title" className="display-md mt-3 text-ink-900">
                  محصولات مرتبط
                </h2>
                <p className="mt-2 text-[0.8125rem] leading-[1.9] text-ink-500">انتخاب‌هایی با همان زبان رنگ و بافت.</p>
              </div>
              <Link
                href={`/shop/${product.category}`}
                className="group inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[0.8125rem] font-medium text-ink-800 shadow-[inset_0_0_0_1px_var(--color-line)] transition-shadow hover:shadow-[inset_0_0_0_1px_var(--color-sage-400)] max-sm:px-3"
              >
                <span className="max-sm:hidden">همهٔ {product.categoryName}</span>
                <span className="sm:hidden">همه</span>
                <ArrowLeft className="size-4 transition-transform duration-300 ease-silk group-hover:-translate-x-1" strokeWidth={1.8} />
              </Link>
            </div>
            <ProductGrid products={related} columns={4} />
          </section>
        )}
        <StickyBuyBarSpacer />
      </div>
    </div>
  );
}
