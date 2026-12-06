'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import type { OrderView } from '@/lib/types';
import { num, toLatinDigits } from '@/lib/format';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/ui/misc';
import { OrderRow } from '@/components/users/order-bits';

type Filter = 'all' | 'current' | 'delivered' | 'closed';

const FILTERS: { id: Filter; label: string; test: (o: OrderView) => boolean }[] = [
  { id: 'all', label: 'همه', test: () => true },
  { id: 'current', label: 'جاری', test: (o) => o.status === 'pending' || o.status === 'processing' || o.status === 'shipped' },
  { id: 'delivered', label: 'تحویل‌شده', test: (o) => o.status === 'delivered' },
  { id: 'closed', label: 'لغو و مرجوعی', test: (o) => o.status === 'cancelled' || o.status === 'returned' },
];

export function OrdersView({ orders }: { orders: OrderView[] }) {
  const [filter, setFilter] = React.useState<Filter>('all');
  const [q, setQ] = React.useState('');

  if (!orders.length) {
    return (
      <div className="rounded-[22px] border border-line-soft bg-white">
        <EmptyState
          variant="box"
          compact
          title="هنوز سفارشی ثبت نکرده‌اید"
          description="بعد از اولین خرید، وضعیت سفارش و کد رهگیری مرسوله اینجا نمایش داده می‌شود."
          action={
            <Link href="/shop" className="inline-flex h-11 items-center rounded-xl bg-ink-900 px-5 text-[0.8125rem] font-medium text-cream-50 hover:bg-ink-800">
              رفتن به فروشگاه
            </Link>
          }
        />
      </div>
    );
  }

  const needle = toLatinDigits(q.trim()).toLowerCase();
  const byFilter = FILTERS.find((f) => f.id === filter)!.test;
  const list = orders.filter(
    (o) => byFilter(o) && (!needle || o.code.toLowerCase().includes(needle) || o.items.some((i) => i.name.toLowerCase().includes(needle))),
  );

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label="فیلتر سفارش‌ها">
          {FILTERS.map((f) => {
            const count = orders.filter(f.test).length;
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.id)}
                className={cn(
                  'relative flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[0.8125rem] transition-colors',
                  active ? 'text-cream-50' : 'bg-white text-ink-600 ring-1 ring-line-soft hover:text-ink-900',
                )}
              >
                {active && <motion.span layoutId="orders-filter" className="absolute inset-0 rounded-full bg-ink-900" transition={{ type: 'spring', stiffness: 460, damping: 36 }} />}
                <span className="relative">{f.label}</span>
                <span className={cn('relative text-[0.6875rem] fa-num', active ? 'text-cream-300' : 'text-ink-300')}>{num(count)}</span>
              </button>
            );
          })}
        </div>
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-300" strokeWidth={1.7} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="شمارهٔ سفارش یا نام کالا"
            aria-label="جست‌وجو در سفارش‌ها"
            className="h-10 w-full rounded-full border border-line bg-white pe-9 ps-10 text-[0.8125rem] outline-none transition-colors placeholder:text-ink-300 focus:border-sage-400"
          />
          {q && (
            <button onClick={() => setQ('')} aria-label="پاک کردن جست‌وجو" className="absolute end-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-400 hover:bg-cream-200">
              <X className="size-3.5" strokeWidth={2} />
            </button>
          )}
        </div>
      </div>

      {list.length ? (
        <div className="overflow-hidden rounded-[22px] border border-line-soft bg-white">
          <ul className="divide-y divide-line-soft">
            {list.map((o) => (
              <li key={o.code}>
                <OrderRow order={o} />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="rounded-[22px] border border-dashed border-line bg-white px-4 py-12 text-center text-[0.8125rem] text-ink-400">
          {needle ? 'سفارشی با این مشخصات پیدا نشد.' : 'سفارشی در این دسته نیست.'}
        </p>
      )}
    </div>
  );
}
