import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, CalendarClock, Clock3, Layers } from 'lucide-react';
import { getSiteContent } from '@/lib/site-content';
import { readingTime } from '@/lib/content/sanitize';
import { date, num } from '@/lib/format';
import { Reveal } from '@/components/motion/reveal';
import { Rise, WordsReveal } from '@/components/marketing/motion-kit';
import { TocDesktop, TocMobile, type TocItem } from '@/components/marketing/terms-toc';

export async function generateMetadata(): Promise<Metadata> {
  const { terms } = await getSiteContent();
  return {
    title: 'قوانین و مقررات',
    description: terms.intro.slice(0, 180) || 'قوانین خرید، ارسال، بازگشت کالا و حریم خصوصی الارادشاپ.',
  };
}

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m] ?? m);

/** Gives every <h2> of the (already sanitised) body an id and returns the table of contents. */
function withAnchors(html: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const used = new Set<string>();
  let n = 0;
  const out = html.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi, (match, attrs: string, inner: string) => {
    const text = decode(inner.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
    if (!text) return match;
    const existing = attrs.match(/\sid="([^"]+)"/)?.[1];
    // stable anchors for sections other pages link to (e.g. the footer's /terms#privacy)
    const known = /حریم\s*خصوصی/.test(text) ? 'privacy' : /بازگشت|مرجوع/.test(text) ? 'returns' : null;
    let id = existing ?? (known && !used.has(known) ? known : `section-${++n}`);
    while (!existing && used.has(id)) id = `section-${++n}`;
    used.add(id);
    const m = text.match(/^([۰-۹0-9]{1,3})\s*[.)\-–:]\s*(.+)$/);
    toc.push({ id, num: m ? m[1] : null, text: m ? m[2] : text });
    return existing ? match : `<h2${attrs} id="${id}">${inner}</h2>`;
  });
  return { html: out, toc };
}

export default async function TermsPage() {
  const { terms } = await getSiteContent();
  const { html, toc } = withAnchors(terms.body);
  const minutes = readingTime(terms.body);

  return (
    <div className="overflow-x-clip">
      {/* ───────────── hero ───────────── */}
      <section className="relative border-b border-line-soft bg-cream-100/70">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className="absolute -end-24 -top-32 size-[26rem] rounded-full bg-sage-100/80 blur-[100px]" />
        </div>
        <div className="container-x relative pb-12 pt-6 sm:pb-16 sm:pt-10">
          <div className="flex items-center justify-between gap-4">
            <nav aria-label="مسیر" className="flex items-center gap-1.5 text-[0.6875rem] text-ink-300">
              <Link href="/" className="transition-colors hover:text-ink-700">
                خانه
              </Link>
              <span aria-hidden>/</span>
              <span className="text-ink-500">قوانین و مقررات</span>
            </nav>
            <span dir="ltr" aria-hidden className="hidden text-[0.625rem] font-medium tracking-[0.45em] text-ink-300 sm:block">
              TERMS — ELARAD
            </span>
          </div>

          <div className="mt-10 max-w-3xl sm:mt-14">
            <Rise>
              <p className="kicker mb-5">شرایط استفاده</p>
            </Rise>
            <WordsReveal text="قوانین و مقررات" className="display-lg text-ink-900" delay={0.1} />
            {terms.intro && (
              <Rise delay={0.3} as="p" className="mt-5 max-w-[60ch] text-[0.9375rem] leading-[2.05] text-ink-500">
                {terms.intro}
              </Rise>
            )}
            <Rise delay={0.4} className="mt-7 flex flex-wrap gap-2">
              {terms.updatedAt && (
                <span className="inline-flex items-center gap-2 rounded-full border border-line bg-cream-50 px-3.5 py-2 text-[0.75rem] text-ink-600">
                  <CalendarClock className="size-3.5 text-sage-600" strokeWidth={1.8} />
                  آخرین به‌روزرسانی:
                  <time dateTime={terms.updatedAt} className="font-semibold text-ink-900">
                    {date(terms.updatedAt)}
                  </time>
                </span>
              )}
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-cream-50 px-3.5 py-2 text-[0.75rem] text-ink-600">
                <Clock3 className="size-3.5 text-sage-600" strokeWidth={1.8} />
                زمان مطالعه: {num(minutes)} دقیقه
              </span>
              {toc.length > 0 && (
                <span className="inline-flex items-center gap-2 rounded-full border border-line bg-cream-50 px-3.5 py-2 text-[0.75rem] text-ink-600">
                  <Layers className="size-3.5 text-sage-600" strokeWidth={1.8} />
                  {num(toc.length)} بخش
                </span>
              )}
            </Rise>
          </div>
        </div>
      </section>

      {/* ───────────── body ───────────── */}
      <section className="container-x pb-16 pt-10 sm:pb-24 sm:pt-16">
        <div className="grid gap-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-16 xl:grid-cols-[280px_minmax(0,1fr)]">
          {toc.length > 1 && (
            <aside className="hidden lg:block">
              <TocDesktop items={toc} articleId="terms-body" />
            </aside>
          )}

          <div className={toc.length > 1 ? undefined : 'lg:col-span-2 lg:mx-auto lg:w-full lg:max-w-3xl'}>
            {toc.length > 1 && <TocMobile items={toc} articleId="terms-body" />}
            <Reveal>
              <article
                id="terms-body"
                dir="rtl"
                className="rich-content max-w-[72ch] text-[0.9375rem] sm:text-[1rem] [&_h2]:mt-14 [&_h2]:border-t [&_h2]:border-line-soft [&_h2]:pt-10 [&_h2]:text-[1.25rem] [&_h2]:font-bold sm:[&_h2]:text-[1.375rem] [&_h2:first-child]:mt-0 [&_h2:first-child]:border-0 [&_h2:first-child]:pt-0 [&_h2]:scroll-mt-36 lg:[&_h2]:scroll-mt-28"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </Reveal>

            <Reveal className="mt-16 max-w-[72ch]">
              <div className="grain relative overflow-hidden rounded-[28px] bg-night-900 p-6 text-cream-50 sm:p-8">
                <span aria-hidden className="pointer-events-none absolute -end-16 -top-20 size-60 rounded-full bg-sage-500/25 blur-[70px]" />
                <p className="relative text-[1.125rem] font-bold sm:text-[1.25rem]">سؤالی باقی ماند؟</p>
                <p className="relative mt-2 max-w-[48ch] text-[0.8125rem] leading-7 text-cream-50/60">
                  اگر بخشی از این قوانین برایتان روشن نیست، پیش از خرید با ما در میان بگذارید؛ با کمال میل توضیح می‌دهیم.
                </p>
                <div className="relative mt-6 flex flex-wrap gap-2.5">
                  <Link
                    href="/contact"
                    className="group inline-flex h-11 items-center gap-2 rounded-full bg-cream-50 px-5 text-[0.8125rem] font-medium text-ink-900 transition-colors hover:bg-cream-200"
                  >
                    تماس با پشتیبانی
                    <ArrowLeft className="size-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
                  </Link>
                  <Link
                    href="/help"
                    className="inline-flex h-11 items-center rounded-full border border-cream-50/15 px-5 text-[0.8125rem] text-cream-50 transition-colors hover:bg-cream-50/10"
                  >
                    راهنمای خرید
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  );
}
