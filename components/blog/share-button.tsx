'use client';

import * as React from 'react';
import { Check, Link2, Share2 } from 'lucide-react';

/** native share sheet on mobile, copy-link fallback on desktop */
export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = React.useState(false);
  const [canShare, setCanShare] = React.useState(false);
  React.useEffect(() => setCanShare(typeof navigator !== 'undefined' && 'share' in navigator), []);

  const onClick = async () => {
    const url = window.location.href;
    if (canShare) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* cancelled — fall back to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };

  const Icon = copied ? Check : canShare ? Share2 : Link2;
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.75rem] text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-900"
    >
      <Icon className="size-3.5" strokeWidth={1.8} />
      {copied ? 'نشانی کپی شد' : canShare ? 'اشتراک‌گذاری' : 'کپی نشانی'}
    </button>
  );
}
