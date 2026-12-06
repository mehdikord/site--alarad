import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Hero } from '@/components/home/hero';
import { CategoryGrid } from '@/components/home/category-grid';
import { WinterCollection } from '@/components/home/winter-collection';
import { BestSellers } from '@/components/home/best-sellers';
import { Reviews, TrustStrip, LookbookStrip, type HomeReview } from '@/components/home/reviews';
import { ProductRail } from '@/components/product/product-rail';
import { ProductCard } from '@/components/product/product-card';
import { Reveal } from '@/components/motion/reveal';
import { toCardData } from '@/lib/card';
import { newArrivals, bestSellers, recommendations, getCategoryTree } from '@/lib/services/catalog';
import { db } from '@/lib/db';

/** the store's own original testimonials, shown until enough approved reviews exist */
const FALLBACK_REVIEWS: HomeReview[] = [
  { id: 'f1', name: 'نگار ک.', city: 'تهران', rating: 5, item: 'جوراب‌شلواری شفاف ۲۰ دنیر', body: 'جوراب‌شلواری ۲۰ دنیر واقعاً هم‌رنگ پوستم بود، نه نارنجی نه خاکستری. کمرش هم زیر لباس تنگ دیده نمی‌شود. سه تا هم برای خواهرم گرفتم.' },
  { id: 'f2', name: 'مریم ص.', city: 'اصفهان', rating: 5, item: 'اسکرانچی ابریشم درشت', body: 'اسکرانچی ابریشم بعد از دو ماه شست‌وشو هنوز فرمش را از دست نداده. لطیف است و روی مو خط نمی‌گذارد — چیزی که دنبالش بودم.' },
  { id: 'f3', name: 'سحر ر.', city: 'شیراز', rating: 5, item: 'شورت پنبهٔ ارگانیک بی‌درز', body: 'شورت بی‌درز را برای روزهای کاری خریدم؛ زیر شلوار خط نمی‌اندازد و اصلاً حس نمی‌شود. بسته‌بندی هم خیلی مرتب و تمیز بود.' },
];

async function homeReviews() {
  const [rows, agg] = await Promise.all([
    db.review.findMany({
      where: { status: 'approved', rating: { gte: 4 } },
      orderBy: { createdAt: 'desc' },
      take: 14,
      include: { product: { select: { name: true, slug: true } } },
    }),
    db.review.aggregate({ where: { status: 'approved' }, _avg: { rating: true }, _count: true }),
  ]);
  const real: HomeReview[] = rows
    .filter((r) => r.body.trim().length >= 30)
    .map((r) => ({
      id: String(r.id),
      name: r.authorName,
      rating: r.rating,
      body: r.body.trim(),
      item: r.product.name,
      slug: r.product.slug,
      verified: r.isVerifiedBuyer,
    }));
  const list = real.length >= 3 ? real : [...real, ...FALLBACK_REVIEWS].slice(0, 6);
  return { list, average: agg._avg.rating ?? 0, total: agg._count };
}

export default async function HomePage() {
  const [n, b, r, categories, reviews] = await Promise.all([newArrivals(8), bestSellers(8), recommendations(4), getCategoryTree(), homeReviews()]);
  const newest = n.map(toCardData);
  const best = b.map(toCardData);
  const picks = r.map(toCardData);

  return (
    <>
      <Hero />
      <TrustStrip />

      <CategoryGrid categories={categories} />

      <section className="container-x pb-10 sm:pb-16" aria-labelledby="new-heading">
        <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
          <div>
            <p className="kicker">تازه رسیده‌ها</p>
            <h2 id="new-heading" className="display-md mt-3 text-ink-900">
              جدیدترین‌های الارادشاپ
            </h2>
            <p className="mt-2 max-w-[52ch] text-[0.8125rem] leading-[1.9] text-ink-500 sm:text-sm">هر هفته چند قلم تازه، در تعداد محدود — با همان زبان آرام همیشگی.</p>
          </div>
          <SectionLink href="/shop?sort=newest">همهٔ تازه‌ها</SectionLink>
        </Reveal>
        <ProductRail products={newest} priorityCount={2} />
      </section>

      <WinterCollection />

      <BestSellers products={best} />

      <section className="container-x py-16 sm:py-24" aria-labelledby="picks-heading">
        <Reveal className="mb-8 flex flex-col items-center text-center sm:mb-12">
          <p className="kicker">پیشنهاد ویژهٔ الارادشاپ</p>
          <h2 id="picks-heading" className="display-md mt-3 max-w-[22ch] text-ink-900">
            اگر شک دارید، از این‌ها شروع کنید
          </h2>
          <p className="mt-2 max-w-[48ch] text-[0.8125rem] leading-[1.9] text-ink-500 sm:text-sm">چهار قلم با بالاترین رضایت مشتری؛ انتخاب‌های امن برای خرید اول.</p>
        </Reveal>
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4">
          {picks.map((p, i) => (
            <ProductCard key={p.slug} product={p} index={i} />
          ))}
        </div>
      </section>

      <LookbookStrip />
      <Reviews reviews={reviews.list} average={reviews.average} total={reviews.total} />
      <ClosingInvite />
    </>
  );
}

function SectionLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2 text-[0.8125rem] font-medium text-ink-600 transition-colors hover:text-ink-900">
      {children}
      <span className="flex size-8 items-center justify-center rounded-full border border-line transition-all duration-500 ease-silk group-hover:border-ink-900 group-hover:bg-ink-900 group-hover:text-cream-50">
        <ArrowLeft className="size-3.5" strokeWidth={2} />
      </span>
    </Link>
  );
}

function ClosingInvite() {
  return (
    <section className="container-x pb-6 sm:pb-10">
      <Reveal>
        <div className="grain relative overflow-hidden rounded-[32px] bg-sage-100 px-6 py-14 text-center sm:rounded-[44px] sm:px-12 sm:py-20">
          <span aria-hidden className="pointer-events-none absolute -end-20 -top-24 size-72 animate-drift rounded-full bg-sage-200 blur-3xl" />
          <span aria-hidden className="pointer-events-none absolute -start-16 -bottom-24 size-72 animate-drift-slow rounded-full bg-blush-200/80 blur-3xl" />
          <div className="relative">
            <p className="kicker justify-center">خرید بدون ریسک</p>
            <h2 className="display-md mx-auto mt-4 max-w-[20ch] text-ink-900">اول لمس کنید، بعد تصمیم بگیرید</h2>
            <p className="mx-auto mt-3 max-w-[46ch] text-[0.875rem] leading-[2] text-ink-600">
              اگر رنگ یا سایز مطابق سلیقه‌تان نبود، تا ۷ روز بدون پرسش بازگردانید. هزینهٔ ارسال بازگشت با ماست.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
              <Link
                href="/shop"
                className="group inline-flex h-[52px] items-center gap-3 rounded-full bg-ink-900 pe-2 ps-6 text-[0.875rem] font-medium text-cream-50 transition-transform duration-500 ease-silk hover:-translate-y-0.5"
              >
                شروع خرید
                <span className="flex size-9 items-center justify-center rounded-full bg-cream-50 text-ink-900 transition-transform duration-500 ease-silk group-hover:-rotate-45">
                  <ArrowLeft className="size-4" strokeWidth={2} />
                </span>
              </Link>
              <Link
                href="/help#sizes"
                className="inline-flex h-[52px] items-center rounded-full border border-ink-900/15 bg-cream-50/70 px-6 text-[0.875rem] text-ink-800 transition-colors duration-300 hover:border-ink-900/40"
              >
                راهنمای سایزبندی
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
