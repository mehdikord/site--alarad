'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { BadgeCheck, PenLine, Star } from 'lucide-react';
import { Stars } from '@/components/ui/misc';
import { num, timeAgo } from '@/lib/format';
import { useAuth, useUi, api } from '@/lib/store';
import type { Review } from '@/lib/types';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;
const AVATAR_TONES = ['bg-blush-100 text-blush-500', 'bg-sage-100 text-sage-700', 'bg-cream-300 text-ink-700', 'bg-frost-100 text-frost-800'];

export function ReviewsBlock({
  reviews,
  rating,
  reviewCount,
  productId,
}: {
  reviews: Review[];
  rating: number;
  reviewCount: number;
  productId: string;
}) {
  // distribution from the loaded (approved) reviews
  const total = reviews.length || 1;
  const dist = [5, 4, 3, 2, 1].map((star) => {
    const n = reviews.filter((r) => Math.round(r.rating) === star).length;
    return { star, n, pct: n / total };
  });
  const hasRating = reviewCount > 0 && rating > 0;

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-24 border-t border-line-soft pt-12 sm:pt-16">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-16">
        {/* ─── summary ─── */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="kicker">صدای خریداران</p>
          <h2 id="reviews-title" className="display-md mt-3 text-ink-900">
            نظر خریداران
          </h2>

          <div className="mt-6 rounded-[28px] bg-cream-100 p-5 sm:p-6">
            <div className="flex items-end gap-4">
              <span className="text-[3.25rem] font-extrabold leading-[0.9] text-ink-900 fa-num">{hasRating ? num(rating) : '—'}</span>
              <div className="pb-1">
                <Stars rating={rating} size={15} />
                <p className="mt-1.5 text-[0.75rem] text-ink-400">
                  {hasRating ? (
                    <>
                      از <span className="fa-num">{num(reviewCount)}</span> نظر تأییدشده
                    </>
                  ) : (
                    'هنوز امتیازی ثبت نشده'
                  )}
                </p>
              </div>
            </div>

            {reviews.length > 0 && (
              <ul className="mt-5 space-y-2" aria-label="توزیع امتیازها">
                {dist.map(({ star, n, pct }, i) => (
                  <li key={star} className="flex items-center gap-2.5 text-[0.6875rem] text-ink-400">
                    <span className="flex w-7 items-center gap-0.5 fa-num">
                      {num(star)}
                      <Star className="size-2.5 fill-sage-500 text-sage-500" strokeWidth={0} />
                    </span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-cream-300/80">
                      <motion.span
                        className="block h-full origin-right rounded-full bg-ink-900"
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: pct }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.9, delay: i * 0.06, ease: EASE }}
                      />
                    </span>
                    <span className="w-6 text-end fa-num">{num(n)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* ─── list ─── */}
        <div className="min-w-0">
          <ReviewForm productId={productId} />

          {reviews.length === 0 ? (
            <div className="rounded-[28px] border border-dashed border-line px-6 py-12 text-center">
              <p className="text-[0.9375rem] font-semibold text-ink-800">هنوز نظری ثبت نشده</p>
              <p className="mt-1.5 text-[0.8125rem] text-ink-400">اولین نفری باشید که تجربه‌اش را می‌نویسد.</p>
            </div>
          ) : (
            <ul className="divide-y divide-line-soft">
              {reviews.map((r, i) => (
                <motion.li
                  key={r.id}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.6, delay: Math.min(i, 4) * 0.06, ease: EASE }}
                  className="py-6 first:pt-1"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'flex size-11 shrink-0 items-center justify-center rounded-full text-[0.875rem] font-bold',
                        AVATAR_TONES[i % AVATAR_TONES.length],
                      )}
                      aria-hidden
                    >
                      {r.author.slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-[0.8125rem] font-semibold text-ink-900">{r.author}</span>
                          {r.verified && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sage-50 px-2 py-0.5 text-[0.625rem] text-sage-700">
                              <BadgeCheck className="size-3" strokeWidth={2} />
                              خرید تأییدشده
                            </span>
                          )}
                        </div>
                        <span className="text-[0.6875rem] text-ink-300">{timeAgo(r.date)}</span>
                      </div>
                      <Stars rating={r.rating} size={12} className="mt-1.5" />
                      <p className="mt-2.5 text-[0.875rem] leading-[2.05] text-ink-600">{r.body}</p>
                      {r.reply && (
                        <div className="mt-3 border-s-2 border-sage-300 bg-sage-50/70 py-2.5 pe-3 ps-4 text-[0.78rem] leading-[1.95] text-ink-600">
                          <span className="font-semibold text-sage-700">پاسخ الارادشاپ: </span>
                          {r.reply}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function ReviewForm({ productId }: { productId: string }) {
  const pathname = usePathname();
  const user = useAuth((s) => s.user);
  const notify = useUi((s) => s.notify);
  const [open, setOpen] = React.useState(false);
  const [rating, setRating] = React.useState(5);
  const [body, setBody] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [done, setDone] = React.useState(false);

  if (done) {
    return (
      <p className="mb-6 rounded-[22px] bg-sage-50 px-5 py-4 text-[0.8125rem] text-sage-700 shadow-[inset_0_0_0_1px_var(--color-sage-200)]">
        ممنون از شما! نظرتان ثبت شد و پس از بررسی نمایش داده می‌شود.
      </p>
    );
  }

  if (!open) {
    return (
      <div className="mb-6 flex flex-col gap-3 rounded-[22px] bg-white p-4 shadow-[inset_0_0_0_1px_var(--color-line-soft)] sm:flex-row sm:items-center sm:justify-between sm:ps-5">
        <p className="text-[0.8125rem] leading-[1.9] text-ink-500">این محصول را خریده‌اید؟ تجربه‌تان را با دیگران به اشتراک بگذارید.</p>
        {user ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-ink-900 px-5 text-[0.8125rem] font-medium text-cream-50 transition-colors hover:bg-ink-800"
          >
            <PenLine className="size-4" strokeWidth={1.7} />
            نوشتن نظر
          </button>
        ) : (
          <a
            href={`/users/login?next=${encodeURIComponent(`${pathname}#reviews`)}`}
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-full px-5 text-[0.8125rem] text-ink-700 shadow-[inset_0_0_0_1px_var(--color-line)] transition-shadow hover:shadow-[inset_0_0_0_1px_var(--color-sage-400)]"
          >
            برای ثبت نظر وارد شوید
          </a>
        )}
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (body.trim().length < 10) {
      notify('متن نظر باید حداقل ۱۰ حرف باشد.', 'error');
      return;
    }
    setSending(true);
    const res = await api('/api/reviews', { productId, rating, body: body.trim() });
    setSending(false);
    if (res.ok) setDone(true);
    else notify(res.message ?? 'ثبت نظر ناموفق بود.', 'error');
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE }}
      onSubmit={submit}
      className="mb-6 rounded-[22px] bg-white p-4 shadow-[inset_0_0_0_1px_var(--color-line-soft)] sm:p-5"
    >
      <p className="text-[0.8125rem] font-semibold text-ink-900">امتیاز شما</p>
      <div className="mt-2 flex gap-1" role="radiogroup" aria-label="امتیاز" dir="ltr">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${num(n)} ستاره`}
            onClick={() => setRating(n)}
            className="flex size-11 items-center justify-center rounded-full transition-transform duration-200 hover:scale-110"
          >
            <Star
              className={cn('size-6 transition-colors', rating >= n ? 'fill-sage-500 text-sage-500' : 'fill-cream-300 text-cream-300')}
              strokeWidth={0}
            />
          </button>
        ))}
      </div>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={4}
        maxLength={2000}
        aria-label="متن نظر"
        placeholder="از جنس، سایز و کیفیت بنویسید…"
        className="mt-3 w-full rounded-2xl border border-line bg-cream-100/60 p-3.5 text-base leading-7 outline-none transition-colors focus:border-sage-400 focus:bg-white sm:text-[0.8125rem]"
      />
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="h-11 rounded-full px-5 text-[0.8125rem] text-ink-500 hover:bg-cream-200">
          انصراف
        </button>
        <button
          disabled={sending}
          className="h-11 rounded-full bg-ink-900 px-6 text-[0.8125rem] font-medium text-cream-50 hover:bg-ink-800 disabled:opacity-60"
        >
          {sending ? 'در حال ارسال…' : 'ثبت نظر'}
        </button>
      </div>
    </motion.form>
  );
}
