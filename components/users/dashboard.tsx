import Link from 'next/link';
import { ArrowLeft, ChevronLeft, Heart, Star, Truck } from 'lucide-react';
import type { AccountCounts, ReviewablePurchase, WishlistItem } from '@/lib/services/account';
import type { OrderView, User } from '@/lib/types';
import { ORDER_STATUS } from '@/lib/order-meta';
import { date, num, toman } from '@/lib/format';
import { cn } from '@/lib/utils';
import { USER_NAV } from '@/components/users/nav';
import { OrderProgress, OrderRow, StatusPill, Thumbs, orderHref } from '@/components/users/order-bits';

/* ───────────────────────────── stats ───────────────────────────── */

export function StatsStrip({ stats }: { stats: { orders: number; delivered: number; spent: number; saved: number } }) {
  const cells = [
    { label: 'سفارش', value: num(stats.orders) },
    { label: 'تحویل‌شده', value: num(stats.delivered) },
    { label: 'مجموع خرید (تومان)', value: num(stats.spent) },
    { label: 'سود شما از تخفیف‌ها (تومان)', value: num(stats.saved) },
  ];
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-[22px] border border-line-soft bg-white sm:grid-cols-4">
      {cells.map((c, i) => (
        <div
          key={c.label}
          className={cn(
            'px-4 py-4 sm:px-5 sm:py-5',
            i % 2 === 1 && 'border-s border-line-soft',
            i >= 2 && 'border-t border-line-soft sm:border-t-0',
            i === 2 && 'sm:border-s',
          )}
        >
          <dt className="text-[0.6875rem] leading-snug text-ink-400">{c.label}</dt>
          <dd className="mt-1.5 text-[1.375rem] font-semibold leading-none text-ink-900 fa-num sm:text-[1.625rem]">{c.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ───────────────────────────── active order ───────────────────────────── */

export function ActiveOrder({ order }: { order: OrderView }) {
  const shipment = order.shipments.find((s) => s.trackingCode);
  const unpaid = order.canPay;
  return (
    <section aria-label="سفارش در جریان" className="overflow-hidden rounded-[22px] border border-line-soft bg-white">
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-6">
        <div className="min-w-0">
          <p className="text-[0.75rem] text-ink-400">{unpaid ? 'منتظر پرداخت شماست' : 'سفارش در راه'}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-[1rem] font-semibold text-ink-900" dir="ltr">
              {order.code}
            </span>
            <StatusPill status={order.status} />
          </p>
          <p className="mt-1 text-[0.75rem] text-ink-400">
            ثبت در {date(order.createdAt)}، {num(order.totals.itemCount)} کالا، {toman(order.totals.total)}
          </p>
        </div>
        <Thumbs items={order.items} size="lg" />
      </div>

      <div className="px-4 py-5 sm:px-10">
        <OrderProgress status={order.status} />
      </div>

      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3.5 sm:px-6',
          unpaid ? 'border-blush-200 bg-blush-100/60' : 'border-line-soft bg-cream-100/60',
        )}
      >
        <p className="flex min-w-0 items-center gap-2 text-[0.75rem] text-ink-600">
          <Truck className="size-4 shrink-0 text-sage-600" strokeWidth={1.7} />
          {unpaid ? (
            'سفارش‌های پرداخت‌نشده پس از مدتی خودکار لغو می‌شوند.'
          ) : shipment ? (
            <span className="truncate">
              کد رهگیری مرسوله: <span dir="ltr" className="font-medium text-ink-900">{shipment.trackingCode}</span>
            </span>
          ) : (
            <span className="truncate">{order.shipping.title ? `${order.shipping.title}، ${order.shipping.eta}` : ORDER_STATUS[order.status].label}</span>
          )}
        </p>
        <Link
          href={orderHref(order.code)}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[0.75rem] font-medium transition-colors',
            unpaid ? 'bg-ink-900 text-cream-50 hover:bg-ink-800' : 'bg-white text-ink-800 ring-1 ring-line hover:ring-sage-400',
          )}
        >
          {unpaid ? 'تکمیل پرداخت' : 'جزئیات و پیگیری'}
          <ArrowLeft className="size-3.5" strokeWidth={1.8} />
        </Link>
      </div>
    </section>
  );
}

export function FirstOrderPrompt() {
  return (
    <section className="relative overflow-hidden rounded-[22px] border border-dashed border-sage-300 bg-sage-50/60 px-5 py-7 sm:px-8">
      <p className="text-[1.0625rem] font-semibold text-ink-900">هنوز سفارشی ثبت نکرده‌اید</p>
      <p className="mt-1.5 max-w-[46ch] text-[0.8125rem] leading-[1.9] text-ink-500">
        سفارش‌ها، کد رهگیری مرسوله و فاکتورهایتان از همین‌جا پیگیری می‌شوند. از تازه‌ترین‌های فروشگاه شروع کنید.
      </p>
      <Link
        href="/shop?sort=newest"
        className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-ink-900 px-5 text-[0.8125rem] font-medium text-cream-50 transition-colors hover:bg-ink-800"
      >
        دیدن تازه‌ترین محصولات
        <ArrowLeft className="size-4" strokeWidth={1.8} />
      </Link>
    </section>
  );
}

/* ───────────────────────────── mobile hub ───────────────────────────── */

export function MobileHub({ counts }: { counts: AccountCounts }) {
  return (
    <nav aria-label="بخش‌های حساب" className="overflow-hidden rounded-[22px] border border-line-soft bg-white lg:hidden">
      <ul className="divide-y divide-line-soft">
        {USER_NAV.filter((i) => i.href !== '/users').map((item) => {
          const Icon = item.icon;
          const count = item.count ? counts[item.count] : 0;
          return (
            <li key={item.href}>
              <Link href={item.href} className="flex items-center gap-3.5 px-4 py-3.5 active:bg-cream-100">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-cream-100 text-sage-700">
                  <Icon className="size-[1.1rem]" strokeWidth={1.6} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.875rem] font-medium text-ink-900">{item.label}</span>
                  <span className="block truncate text-[0.6875rem] text-ink-400">{item.hint}</span>
                </span>
                {count > 0 && (
                  <span className={cn('rounded-full px-2 py-0.5 text-[0.6875rem] fa-num', item.alert ? 'bg-blush-200 text-ink-800' : 'bg-cream-200 text-ink-600')}>
                    {num(count)}
                  </span>
                )}
                <ChevronLeft className="size-4 shrink-0 text-ink-300" strokeWidth={1.8} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* ───────────────────────────── section frame ───────────────────────────── */

export function Section({ title, href, linkLabel = 'مشاهدهٔ همه', children, className }: { title: string; href?: string; linkLabel?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={className}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[1rem] font-semibold text-ink-900">{title}</h2>
        {href && (
          <Link href={href} className="inline-flex items-center gap-1 text-[0.75rem] text-sage-700 transition-colors hover:text-sage-600">
            {linkLabel}
            <ChevronLeft className="size-3.5" strokeWidth={1.8} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function RecentOrders({ orders }: { orders: OrderView[] }) {
  return (
    <div className="overflow-hidden rounded-[22px] border border-line-soft bg-white">
      <ul className="divide-y divide-line-soft">
        {orders.map((o) => (
          <li key={o.code}>
            <OrderRow order={o} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────────────────────── awaiting review ───────────────────────────── */

export function AwaitingReview({ items, total }: { items: ReviewablePurchase[]; total: number }) {
  return (
    <div className="rounded-[22px] bg-blush-100/70 p-4 sm:p-5">
      <p className="flex items-center gap-2 text-[0.875rem] font-medium text-ink-900">
        <Star className="size-4 fill-blush-300 text-blush-500" strokeWidth={1.6} />
        نظرتان دربارهٔ این خریدها چیست؟
      </p>
      <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-500">
        {num(total)} کالای تحویل‌شده منتظر امتیاز شماست؛ نظر خریداران با نشان «خرید تأییدشده» نمایش داده می‌شود.
      </p>
      <ul className="mt-3.5 space-y-2">
        {items.map((p) => (
          <li key={p.productId}>
            <Link href={`/users/reviews?product=${p.productId}`} className="flex items-center gap-3 rounded-[16px] bg-white/80 p-2 pe-3 transition-colors hover:bg-white">
              <span className="size-12 shrink-0 overflow-hidden rounded-[12px] bg-cream-200">
                {p.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt="" loading="lazy" className="size-full object-cover" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.8125rem] font-medium text-ink-900">{p.name}</span>
                {p.variant && <span className="block truncate text-[0.6875rem] text-ink-400">{p.variant}</span>}
              </span>
              <span className="shrink-0 text-[0.75rem] font-medium text-sage-700">ثبت نظر</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────────────────────── profile completion ───────────────────────────── */

export function ProfileCompletion({ user, addresses }: { user: User; addresses: number }) {
  const steps = [
    { done: !!user.name, label: 'نام' },
    { done: !!user.email, label: 'ایمیل' },
    { done: !!user.nationalCode, label: 'کد ملی' },
    { done: !!user.birthDate, label: 'تاریخ تولد' },
    { done: addresses > 0, label: 'نشانی' },
  ];
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  const pct = Math.round((done / steps.length) * 100);
  const missing = steps.filter((s) => !s.done).map((s) => s.label);
  return (
    <Link
      href={addresses === 0 && done === steps.length - 1 ? '/users/addresses' : '/users/profile'}
      className="group flex items-center gap-4 rounded-[22px] border border-line-soft bg-white p-4 transition-colors hover:border-sage-300 sm:p-5"
    >
      <span className="relative size-14 shrink-0" aria-hidden>
        <svg viewBox="0 0 36 36" className="size-14 -rotate-90">
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--color-cream-200)" strokeWidth="3" />
          <circle
            cx="18"
            cy="18"
            r="15.5"
            fill="none"
            stroke="var(--color-sage-500)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={`${(pct / 100) * 97.4} 97.4`}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[0.75rem] font-semibold text-ink-900 fa-num">{num(pct)}٪</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.875rem] font-medium text-ink-900">حسابتان را کامل کنید</span>
        <span className="mt-0.5 block text-[0.75rem] leading-relaxed text-ink-500">مانده: {missing.join('، ')}</span>
      </span>
      <ChevronLeft className="size-4 shrink-0 text-ink-300 transition-transform group-hover:-translate-x-0.5" strokeWidth={1.8} />
    </Link>
  );
}

/* ───────────────────────────── wishlist rail ───────────────────────────── */

export function WishlistRail({ items }: { items: WishlistItem[] }) {
  return (
    <ul className="no-scrollbar rail -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 xl:grid-cols-6">
      {items.map((w) => (
        <li key={w.productId} className="w-[38%] shrink-0 sm:w-auto">
          <Link href={`/product/${w.slug}`} className="group block">
            <span className="relative block aspect-[4/5] overflow-hidden rounded-[16px] bg-cream-200">
              {w.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={w.image} alt={w.name} loading="lazy" className="size-full object-cover transition-transform duration-700 ease-silk group-hover:scale-[1.04]" />
              )}
              <Heart className="absolute end-2 top-2 size-4 fill-blush-300 text-blush-500" strokeWidth={1.6} aria-hidden />
              {!w.inStock && <span className="absolute inset-x-2 bottom-2 rounded-full bg-white/90 py-0.5 text-center text-[0.625rem] text-ink-500">ناموجود</span>}
            </span>
            <span className="mt-2 block truncate text-[0.75rem] text-ink-800">{w.name}</span>
            <span className="block text-[0.75rem] font-medium text-ink-900 fa-num">{toman(w.price)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
