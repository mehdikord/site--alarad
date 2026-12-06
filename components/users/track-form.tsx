'use client';

import * as React from 'react';
import { PackageSearch } from 'lucide-react';
import { api } from '@/lib/store';
import { ORDER_STATUS, type OrderStatusKey } from '@/lib/order-meta';
import { toLatinDigits } from '@/lib/format';
import { Button } from '@/components/ui/button';

interface Tracking {
  code: string;
  status: OrderStatusKey;
  trackingCode: string | null;
  trackingUrl: string | null;
  carrier: string | null;
}

/** public parcel tracking by order number — no sign-in needed */
export function TrackForm() {
  const [code, setCode] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<Tracking | null>(null);
  const [error, setError] = React.useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    const r = await api<{ tracking: Tracking }>(`/api/track?code=${encodeURIComponent(toLatinDigits(code.trim()))}`);
    setBusy(false);
    if (r.ok) setResult(r.tracking);
    else setError(r.message ?? 'سفارشی با این شماره پیدا نشد.');
  };

  return (
    <div>
      <p className="flex items-center gap-2 text-[0.875rem] font-medium text-ink-900">
        <PackageSearch className="size-4 text-sage-600" strokeWidth={1.7} />
        پیگیری سفارش بدون ورود
      </p>
      <form onSubmit={submit} className="mt-3 flex gap-2">
        <label className="sr-only" htmlFor="track-code">
          شمارهٔ سفارش
        </label>
        <input
          id="track-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="شمارهٔ سفارش، مثل AL-1405-482193"
          className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3.5 text-[0.8125rem] outline-none transition-colors placeholder:text-ink-300 focus:border-sage-400"
        />
        <Button type="submit" size="md" variant="outline" loading={busy} disabled={code.trim().length < 6}>
          پیگیری
        </Button>
      </form>
      {result && (
        <div className="mt-3 space-y-1 rounded-[14px] bg-sage-50 px-3.5 py-3 text-[0.75rem] leading-relaxed text-sage-700" role="status">
          <p>
            سفارش <span dir="ltr">{result.code}</span>: {ORDER_STATUS[result.status].label}
          </p>
          {result.trackingCode && (
            <p>
              {result.carrier ? `${result.carrier}، ` : ''}کد رهگیری مرسوله: <span dir="ltr" className="font-medium">{result.trackingCode}</span>
              {result.trackingUrl && (
                <a href={result.trackingUrl} target="_blank" rel="noopener noreferrer" className="ms-2 underline underline-offset-4">
                  رهگیری در سایت پست
                </a>
              )}
            </p>
          )}
        </div>
      )}
      {error && (
        <p className="mt-3 rounded-xl bg-blush-100 px-3.5 py-3 text-[0.75rem] text-blush-500" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
