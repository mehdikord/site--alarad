'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { BadgeCheck, MessageSquareReply, Star } from 'lucide-react';
import { api, useUi } from '@/lib/store';
import type { ReviewablePurchase, UserReview } from '@/lib/services/account';
import { date, num } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/misc';

type Tab = 'waiting' | 'mine';

const STATUS: Record<UserReview['status'], { label: string; tone: string }> = {
  pending: { label: 'در انتظار تأیید', tone: 'bg-cream-200 text-ink-600' },
  approved: { label: 'منتشر شده', tone: 'bg-sage-100 text-sage-700' },
  rejected: { label: 'منتشر نشد', tone: 'bg-blush-100 text-blush-500' },
};

const RATING_WORD = ['', 'خیلی بد', 'بد', 'معمولی', 'خوب', 'عالی'];

export function ReviewsView({ reviews, reviewable, focusProduct }: { reviews: UserReview[]; reviewable: ReviewablePurchase[]; focusProduct?: number }) {
  const [tab, setTab] = React.useState<Tab>(reviewable.length ? 'waiting' : 'mine');
  const [open, setOpen] = React.useState<number | null>(focusProduct && reviewable.some((r) => r.productId === focusProduct) ? focusProduct : null);

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: 'waiting', label: 'منتظر نظر شما', count: reviewable.length },
    { id: 'mine', label: 'نظرهای من', count: reviews.length },
  ];

  return (
    <div>
      <div className="mb-4 flex gap-1.5" role="tablist" aria-label="دیدگاه‌ها">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={cn(
                'relative flex h-9 items-center gap-1.5 rounded-full px-4 text-[0.8125rem] transition-colors',
                active ? 'text-cream-50' : 'bg-white text-ink-600 ring-1 ring-line-soft hover:text-ink-900',
              )}
            >
              {active && <motion.span layoutId="reviews-tab" className="absolute inset-0 rounded-full bg-ink-900" transition={{ type: 'spring', stiffness: 460, damping: 36 }} />}
              <span className="relative">{t.label}</span>
              <span className={cn('relative text-[0.6875rem] fa-num', active ? 'text-cream-300' : 'text-ink-300')}>{num(t.count)}</span>
            </button>
          );
        })}
      </div>

      {tab === 'waiting' ? (
        reviewable.length ? (
          <ul className="space-y-3">
            {reviewable.map((p) => (
              <li key={p.productId} className="overflow-hidden rounded-[22px] border border-line-soft bg-white">
                <div className="flex items-center gap-3.5 p-3.5 sm:p-4">
                  <Link href={`/product/${p.slug}`} className="size-16 shrink-0 overflow-hidden rounded-[12px] bg-cream-200" aria-label={p.name}>
                    {p.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image} alt="" loading="lazy" className="size-full object-cover" />
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[0.875rem] font-medium text-ink-900">{p.name}</p>
                    <p className="mt-0.5 text-[0.6875rem] text-ink-400">
                      {p.variant ? `${p.variant}، ` : ''}تحویل {date(p.deliveredAt)}
                    </p>
                  </div>
                  {open !== p.productId && (
                    <Button size="sm" variant="soft" onClick={() => setOpen(p.productId)}>
                      ثبت نظر
                    </Button>
                  )}
                </div>
                <AnimatePresence initial={false}>
                  {open === p.productId && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <ReviewForm product={p} onCancel={() => setOpen(null)} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            ))}
          </ul>
        ) : (
          <Empty
            title="خریدی منتظر نظر نیست"
            description="بعد از تحویل هر سفارش، کالاهایش اینجا می‌آیند تا امتیاز و نظرتان را ثبت کنید."
          />
        )
      ) : reviews.length ? (
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-[22px] border border-line-soft bg-white p-4 sm:p-5">
              <div className="flex items-start gap-3.5">
                <Link
                  href={r.product.active ? `/product/${r.product.slug}` : '#'}
                  className="size-14 shrink-0 overflow-hidden rounded-[12px] bg-cream-200"
                  aria-label={r.product.name}
                >
                  {r.product.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.product.image} alt="" loading="lazy" className="size-full object-cover" />
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="line-clamp-1 text-[0.875rem] font-medium text-ink-900">{r.product.name}</p>
                    <span className={cn('rounded-full px-2.5 py-0.5 text-[0.6875rem]', STATUS[r.status].tone)}>{STATUS[r.status].label}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.6875rem] text-ink-400">
                    <StarRow value={r.rating} />
                    <span>{date(r.createdAt)}</span>
                    {r.isVerifiedBuyer && (
                      <span className="flex items-center gap-1 text-sage-700">
                        <BadgeCheck className="size-3.5" strokeWidth={1.8} />
                        خرید تأییدشده
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-[0.8125rem] leading-[1.95] text-ink-700">{r.body}</p>
              {r.adminReply && (
                <div className="mt-3 rounded-[16px] bg-sage-50 p-3.5">
                  <p className="flex items-center gap-1.5 text-[0.75rem] font-medium text-sage-700">
                    <MessageSquareReply className="size-3.5" strokeWidth={1.8} />
                    پاسخ الارادشاپ
                  </p>
                  <p className="mt-1 text-[0.75rem] leading-[1.9] text-ink-600">{r.adminReply}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="هنوز نظری ننوشته‌اید" description="نظر شما به خریداران دیگر کمک می‌کند انتخاب بهتری داشته باشند." />
      )}
    </div>
  );
}

function Empty({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-[22px] border border-line-soft bg-white">
      <EmptyState variant="heart" compact title={title} description={description} />
    </div>
  );
}

function StarRow({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${num(value)} از ۵`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn('size-3.5', n <= value ? 'fill-sage-500 text-sage-500' : 'text-cream-400')} strokeWidth={1.5} />
      ))}
    </span>
  );
}

function ReviewForm({ product, onCancel }: { product: ReviewablePurchase; onCancel: () => void }) {
  const router = useRouter();
  const notify = useUi((s) => s.notify);
  const [rating, setRating] = React.useState(0);
  const [hover, setHover] = React.useState(0);
  const [body, setBody] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const shown = hover || rating;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return setError('امتیاز را با انتخاب ستاره‌ها مشخص کنید.');
    if (body.trim().length < 10) return setError('متن نظر باید دست‌کم ۱۰ حرف باشد.');
    setBusy(true);
    setError('');
    const r = await api('/api/reviews', { productId: String(product.productId), rating, body: body.trim() });
    setBusy(false);
    if (!r.ok) return setError(r.message ?? 'ثبت نظر انجام نشد.');
    notify(r.message ?? 'نظر شما ثبت شد.', 'success');
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="border-t border-line-soft bg-cream-100/50 p-4 sm:p-5">
      <fieldset>
        <legend className="text-[0.8125rem] font-medium text-ink-900">امتیاز شما</legend>
        <div className="mt-2 flex items-center gap-3">
          <div className="flex gap-1" role="radiogroup" aria-label="امتیاز" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${num(n)} ستاره، ${RATING_WORD[n]}`}
                onMouseEnter={() => setHover(n)}
                onClick={() => {
                  setRating(n);
                  setError('');
                }}
                className="rounded-md p-0.5 transition-transform active:scale-90"
              >
                <Star className={cn('size-7 transition-colors', n <= shown ? 'fill-sage-500 text-sage-500' : 'text-cream-400')} strokeWidth={1.4} />
              </button>
            ))}
          </div>
          <span className="text-[0.75rem] text-ink-500">{RATING_WORD[shown]}</span>
        </div>
      </fieldset>
      <label className="mt-4 block">
        <span className="text-[0.8125rem] font-medium text-ink-900">نظر شما</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="جنس، اندازه و رنگ چطور بود؟ با شستشو چه تغییری کرد؟"
          className="mt-2 w-full resize-none rounded-[14px] border border-line bg-white p-3.5 text-[0.8125rem] leading-[1.9] outline-none transition-colors placeholder:text-ink-300 focus:border-sage-400"
        />
      </label>
      {error && (
        <p className="mt-2 text-[0.75rem] text-blush-500" role="alert">
          {error}
        </p>
      )}
      <div className="mt-3 flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          انصراف
        </Button>
        <Button type="submit" size="sm" loading={busy}>
          ثبت نظر
        </Button>
      </div>
    </form>
  );
}
