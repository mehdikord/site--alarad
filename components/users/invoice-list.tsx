import Link from 'next/link';
import { ChevronLeft, ReceiptText } from 'lucide-react';
import type { InvoiceRow } from '@/lib/services/account';
import { PAYMENT_METHOD_LABEL } from '@/lib/order-meta';
import { date, num, toman } from '@/lib/format';

export function InvoiceList({ invoices }: { invoices: InvoiceRow[] }) {
  return (
    <div className="overflow-hidden rounded-[22px] border border-line-soft bg-white">
      {/* column heads — desktop only */}
      <div className="hidden grid-cols-[minmax(0,1.3fr)_1fr_0.7fr_1fr_auto] gap-4 border-b border-line-soft bg-cream-100/60 px-5 py-2.5 text-[0.6875rem] text-ink-400 sm:grid">
        <span>شمارهٔ فاکتور</span>
        <span>تاریخ پرداخت</span>
        <span>تعداد کالا</span>
        <span>مبلغ کل</span>
        <span className="w-16" />
      </div>
      <ul className="divide-y divide-line-soft">
        {invoices.map((inv) => (
          <li key={inv.code}>
            <Link
              href={`/users/invoices/${encodeURIComponent(inv.code)}`}
              className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 px-4 py-4 transition-colors hover:bg-cream-100/60 sm:grid-cols-[minmax(0,1.3fr)_1fr_0.7fr_1fr_auto] sm:gap-4 sm:px-5"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-sage-50 text-sage-700 sm:hidden" aria-hidden>
                <ReceiptText className="size-4" strokeWidth={1.7} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[0.875rem] font-medium text-ink-900" dir="ltr" style={{ textAlign: 'right' }}>
                  {inv.code}
                </span>
                <span className="block text-[0.6875rem] text-ink-400 sm:hidden">
                  {date(inv.paidAt)}، {num(inv.itemCount)} کالا
                </span>
                <span className="hidden text-[0.6875rem] text-ink-400 sm:block">
                  {PAYMENT_METHOD_LABEL[inv.paymentMethod]}
                  {inv.paymentStatus === 'refunded' && '، بازپرداخت‌شده'}
                </span>
              </span>
              <span className="hidden text-[0.8125rem] text-ink-600 sm:block">{date(inv.paidAt)}</span>
              <span className="hidden text-[0.8125rem] text-ink-600 sm:block fa-num">{num(inv.itemCount)}</span>
              <span className="text-end text-[0.875rem] font-semibold text-ink-900 sm:text-start fa-num">{toman(inv.total)}</span>
              <span className="hidden w-16 items-center justify-end gap-1 text-[0.75rem] text-sage-700 sm:flex">
                مشاهده
                <ChevronLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" strokeWidth={1.8} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
