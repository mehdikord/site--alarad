import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, ArrowLeft, Quote } from 'lucide-react';
import { getSiteContent } from '@/lib/site-content';
import { blurOf } from '@/lib/images';
import { cn } from '@/lib/utils';
import { ButtonLink } from '@/components/ui/button';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal';
import { CountUp, LiftCard, RevealImage, Rise, ScrollLitText, WordsReveal } from '@/components/marketing/motion-kit';

export async function generateMetadata(): Promise<Metadata> {
  const { about } = await getSiteContent();
  return {
    title: 'دربارهٔ الارادشاپ',
    description: about.intro.slice(0, 180) || 'داستان الارادشاپ؛ الیاف طبیعی، رنگ‌های آرام و دوخت تمیز.',
  };
}

const STAT_COLS: Record<number, string> = { 1: 'lg:grid-cols-1', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4' };
const latinIndex = (i: number) => String(i + 1).padStart(2, '0');

export default async function AboutPage() {
  const { about } = await getSiteContent();
  const heroBlur = about.image === '/images/editorial-tights.webp' ? blurOf('editorial-tights') : undefined;
  const badge = about.stats[1] ?? about.stats[0];

  return (
    <div className="overflow-x-clip">
      {/* ───────────── hero ───────────── */}
      <section className="relative">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden">
          <span className="absolute -start-32 -top-24 size-[30rem] rounded-full bg-sage-100/70 blur-[100px]" />
          <span className="absolute -end-24 top-24 size-[22rem] rounded-full bg-blush-100/80 blur-[90px]" />
        </div>

        <div className="container-x relative pt-6 sm:pt-10">
          <div className="flex items-center justify-between gap-4">
            <nav aria-label="مسیر" className="flex items-center gap-1.5 text-[0.6875rem] text-ink-300">
              <Link href="/" className="transition-colors hover:text-ink-700">
                خانه
              </Link>
              <span aria-hidden>/</span>
              <span className="text-ink-500">دربارهٔ ما</span>
            </nav>
            <span dir="ltr" aria-hidden className="hidden text-[0.625rem] font-medium tracking-[0.45em] text-ink-300 sm:block">
              ELARAD — OUR STORY
            </span>
          </div>

          <div className="mt-10 grid gap-8 sm:mt-14 lg:grid-cols-12 lg:items-end lg:gap-10">
            <div className="lg:col-span-8">
              {about.eyebrow && (
                <Rise>
                  <p className="kicker mb-5">{about.eyebrow}</p>
                </Rise>
              )}
              <WordsReveal text={about.title} className="display-lg max-w-[18ch] text-balance text-ink-900" delay={0.1} />
            </div>
            <div className="lg:col-span-4 lg:pb-3">
              <Rise delay={0.45} as="p" className="max-w-[46ch] text-[0.9375rem] leading-[2.05] text-ink-500">
                {about.intro}
              </Rise>
              <Rise delay={0.55} className="mt-6 flex flex-wrap items-center gap-2.5">
                <ButtonLink href="/shop" size="lg" className="group">
                  دیدن کالکشن
                  <ArrowLeft className="size-4 transition-transform duration-400 ease-silk group-hover:-translate-x-1" strokeWidth={1.8} />
                </ButtonLink>
                <a
                  href="#story"
                  className="group inline-flex h-[52px] items-center gap-2 rounded-2xl px-4 text-[0.875rem] text-ink-700 transition-colors hover:bg-cream-200/70 hover:text-ink-900"
                >
                  داستان ما
                  <ArrowDown className="size-4 transition-transform duration-400 ease-silk group-hover:translate-y-0.5" strokeWidth={1.8} />
                </a>
              </Rise>
            </div>
          </div>

          <RevealImage
            src={about.image}
            alt={about.title}
            priority
            sizes="(max-width: 1280px) 100vw, 1216px"
            blurDataURL={heroBlur}
            className="mt-10 aspect-[4/5] rounded-[28px] bg-cream-200 shadow-float sm:mt-14 sm:aspect-[16/9] sm:rounded-[36px] lg:aspect-[21/9]"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-900/25 via-transparent to-transparent" />
            {badge && (
              <div className="glass absolute bottom-4 start-4 flex items-center gap-3 rounded-2xl px-4 py-3 shadow-float sm:bottom-6 sm:start-6 sm:px-5 sm:py-4">
                <CountUp value={badge.value} className="text-[1.375rem] font-extrabold leading-none text-ink-900 sm:text-[1.625rem]" />
                <span className="h-8 w-px bg-ink-900/15" aria-hidden />
                <span className="text-[0.75rem] leading-5 text-ink-500">{badge.label}</span>
              </div>
            )}
            <span dir="ltr" aria-hidden className="absolute end-5 top-5 hidden text-[0.625rem] font-medium tracking-[0.5em] text-cream-50/85 sm:block">
              A L A R A D
            </span>
          </RevealImage>
        </div>
      </section>

      {/* ───────────── stats ───────────── */}
      {about.stats.length > 0 && (
        <section className="container-x mt-4 sm:mt-6" aria-label="الارادشاپ در یک نگاه">
          <div className="grain relative overflow-hidden rounded-[28px] bg-night-900 px-5 py-8 text-cream-50 sm:rounded-[36px] sm:px-10 sm:py-12">
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <span className="absolute -end-20 -top-24 size-80 rounded-full bg-sage-500/20 blur-[90px]" />
              <span className="absolute -bottom-32 start-1/3 size-80 rounded-full bg-blush-500/15 blur-[100px]" />
            </div>
            <Stagger className={cn('relative grid grid-cols-2 gap-x-4 gap-y-8', STAT_COLS[Math.min(4, about.stats.length)])}>
              {about.stats.map((s, i) => (
                <StaggerItem key={`${s.label}-${i}`} className={cn('relative', i > 0 && 'lg:border-s lg:border-cream-50/10 lg:ps-8')}>
                  <span dir="ltr" aria-hidden className="block text-[0.625rem] font-medium tracking-[0.3em] text-sage-300/80">
                    {latinIndex(i)}
                  </span>
                  <CountUp value={s.value} className="mt-3 block text-[1.875rem] font-extrabold leading-tight sm:text-[2.75rem]" />
                  <p className="mt-1.5 text-[0.75rem] leading-6 text-cream-50/60 sm:text-[0.8125rem]">{s.label}</p>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>
      )}

      {/* ───────────── story ───────────── */}
      {about.body && (
        <section id="story" className="container-x scroll-mt-24 py-16 sm:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <aside className="lg:col-span-4">
              <div className="lg:sticky lg:top-28">
                <Reveal>
                  <span dir="ltr" aria-hidden className="block text-[0.625rem] font-medium tracking-[0.4em] text-ink-300">
                    01 — STORY
                  </span>
                  <p className="kicker mt-4">داستان ما</p>
                  <h2 className="display-md mt-3 max-w-[14ch] text-ink-900">چطور الارادشاپ شکل گرفت</h2>
                </Reveal>
                <RevealImage
                  src="/images/cat-tights.webp"
                  alt="جوراب‌شلواری الارادشاپ"
                  sizes="360px"
                  blurDataURL={blurOf('cat-tights')}
                  drift={6}
                  className="mt-8 hidden aspect-[4/5] max-w-[320px] rounded-[28px] bg-cream-200 shadow-lift lg:block"
                />
              </div>
            </aside>
            <Reveal className="lg:col-span-7 lg:col-start-6">
              <div
                className="rich-content text-[0.9688rem] sm:text-[1.0313rem] [&_blockquote]:text-[1.0625rem] [&_h2]:text-[1.375rem] sm:[&_h2]:text-[1.5rem]"
                dir="rtl"
                dangerouslySetInnerHTML={{ __html: about.body }}
              />
            </Reveal>
          </div>
        </section>
      )}

      {/* ───────────── values ───────────── */}
      {about.values.length > 0 && (
        <section className="relative bg-cream-100 py-16 sm:py-24">
          <div className="container-x">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <Reveal>
                <span dir="ltr" aria-hidden className="block text-[0.625rem] font-medium tracking-[0.4em] text-ink-300">
                  02 — VALUES
                </span>
                <p className="kicker mt-4">ارزش‌های ما</p>
                <h2 className="display-md mt-3 max-w-[18ch] text-ink-900">چیزهایی که رویشان کوتاه نمی‌آییم</h2>
              </Reveal>
              <Reveal delay={0.1}>
                <p className="max-w-[38ch] text-[0.8125rem] leading-7 text-ink-500">
                  هر محصول پیش از رسیدن به دست شما، از همین چند صافی می‌گذرد.
                </p>
              </Reveal>
            </div>

            <Stagger className={cn('mt-10 grid gap-3 sm:mt-14 sm:grid-cols-2 sm:gap-4', about.values.length >= 4 && 'lg:grid-cols-4', about.values.length === 3 && 'lg:grid-cols-3')}>
              {about.values.map((v, i) => (
                <StaggerItem key={`${v.title}-${i}`} className={cn(i % 2 === 1 && 'lg:mt-12')}>
                  <LiftCard className="group relative flex h-full min-h-[220px] flex-col justify-between overflow-hidden rounded-[24px] border border-line-soft bg-cream-50 p-6 shadow-soft transition-shadow duration-500 hover:shadow-lift sm:min-h-[260px] sm:p-7">
                    <span className="sheen" aria-hidden />
                    <span dir="ltr" aria-hidden className="text-outline-2 block text-[3.25rem] font-extrabold leading-none text-sage-400 transition-colors duration-500 group-hover:text-sage-600 sm:text-[4rem]">
                      {latinIndex(i)}
                    </span>
                    <div className="mt-8">
                      <h3 className="text-[1rem] font-bold leading-7 text-ink-900 sm:text-[1.0625rem]">{v.title}</h3>
                      {v.body && <p className="mt-2 text-[0.8125rem] leading-7 text-ink-500">{v.body}</p>}
                    </div>
                  </LiftCard>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>
      )}

      {/* ───────────── pull quote ───────────── */}
      {about.quote && (
        <section className="container-x py-20 sm:py-32">
          <figure className="mx-auto max-w-5xl">
            <Reveal>
              <Quote className="size-10 -scale-x-100 text-blush-500/60 sm:size-14" strokeWidth={1.2} aria-hidden />
            </Reveal>
            <blockquote className="mt-6">
              <ScrollLitText text={about.quote} className="display-lg text-balance text-ink-900" />
            </blockquote>
            <figcaption className="mt-8 flex items-center gap-4 text-[0.75rem] text-ink-400">
              <span className="h-px w-12 bg-ink-200" aria-hidden />
              <span>الارادشاپ</span>
              <span dir="ltr" aria-hidden className="text-[0.625rem] tracking-[0.4em] text-ink-300">
                ELARAD
              </span>
            </figcaption>
          </figure>
        </section>
      )}

      {/* ───────────── closing CTA ───────────── */}
      <section className="container-x pb-16 sm:pb-24">
        <Reveal>
          <div className="relative grid overflow-hidden rounded-[28px] bg-sage-100 sm:rounded-[36px] lg:grid-cols-[1.1fr_1fr]">
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <span className="absolute -start-20 -top-20 size-72 rounded-full bg-cream-50/70 blur-[80px]" />
            </div>
            <div className="relative order-2 flex flex-col justify-center p-7 sm:p-12 lg:order-1 lg:p-16">
              <span dir="ltr" aria-hidden className="block text-[0.625rem] font-medium tracking-[0.4em] text-sage-600/80">
                03 — VISIT
              </span>
              <h2 className="display-md mt-4 max-w-[16ch] text-ink-900">لطافت را باید لمس کرد، نه فقط دید.</h2>
              <p className="mt-4 max-w-[44ch] text-[0.875rem] leading-[2] text-ink-500">
                کالکشن را ببینید و اگر دربارهٔ سایز، جنس یا سفارش عمده سؤالی دارید، آدم‌های واقعی آماده‌اند تا راهنمایی‌تان کنند.
              </p>
              <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
                <ButtonLink href="/shop" size="lg" className="group">
                  خرید از کالکشن
                  <ArrowLeft className="size-4 transition-transform duration-400 ease-silk group-hover:-translate-x-1" strokeWidth={1.8} />
                </ButtonLink>
                <ButtonLink href="/contact" variant="outline" size="lg" className="bg-cream-50/60">
                  تماس با ما
                </ButtonLink>
              </div>
            </div>
            <RevealImage
              src="/images/editorial-hair.webp"
              alt="اکسسوری موی الارادشاپ"
              sizes="(max-width: 1024px) 100vw, 600px"
              blurDataURL={blurOf('editorial-hair')}
              drift={6}
              className="order-1 aspect-[16/10] lg:order-2 lg:aspect-auto lg:min-h-[440px]"
            />
          </div>
        </Reveal>
      </section>
    </div>
  );
}
