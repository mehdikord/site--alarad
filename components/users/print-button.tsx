'use client';

import { Printer } from 'lucide-react';

export function PrintButton({ label = 'چاپ یا ذخیرهٔ PDF' }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink-900 px-4 text-[0.8125rem] font-medium text-cream-50 transition-colors hover:bg-ink-800"
    >
      <Printer className="size-4" strokeWidth={1.7} />
      {label}
    </button>
  );
}
