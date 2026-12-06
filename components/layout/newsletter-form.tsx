'use client';

import * as React from 'react';
import { Check, ArrowLeft, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, useUi } from '@/lib/store';
import { cn } from '@/lib/utils';

export function NewsletterForm({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const [email, setEmail] = React.useState('');
  const [done, setDone] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const notify = useUi((s) => s.notify);
  const dark = tone === 'dark';

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!email.trim() || busy) return;
        setBusy(true);
        const res = await api('/api/newsletter', { contact: email.trim() });
        setBusy(false);
        if (res.ok) {
          setDone(true);
          setEmail('');
        } else notify(res.message ?? 'ثبت نشد؛ دوباره تلاش کنید.', 'error');
      }}
      className="relative"
    >
      <div
        className={cn(
          'flex items-center gap-2 rounded-full border p-1.5 transition-all duration-300',
          dark
            ? 'border-white/12 bg-white/[0.06] focus-within:border-sage-300/60 focus-within:bg-white/[0.09]'
            : 'border-line bg-white focus-within:border-sage-400',
        )}
      >
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="text"
          required
          placeholder="ایمیل یا شمارهٔ همراه"
          aria-label="ایمیل یا شمارهٔ همراه برای خبرنامه"
          className={cn(
            'h-10 min-w-0 flex-1 bg-transparent ps-3.5 text-[0.8125rem] outline-none',
            dark ? 'text-cream-50 placeholder:text-cream-200/40' : 'placeholder:text-ink-300',
          )}
        />
        <button
          type="submit"
          aria-label="عضویت در خبرنامه"
          className={cn(
            'flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[0.75rem] font-medium transition-all duration-300 hover:gap-2.5 active:scale-95',
            dark ? 'bg-cream-50 text-ink-900 hover:bg-white' : 'bg-ink-900 text-cream-50',
          )}
        >
          {busy ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} /> : 'عضویت'}
          {!busy && <ArrowLeft className="size-3.5" strokeWidth={2} />}
        </button>
      </div>
      <AnimatePresence>
        {done && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={cn('mt-2.5 flex items-center gap-1.5 text-[0.75rem]', dark ? 'text-sage-300' : 'text-sage-700')}
          >
            <Check className="size-3.5" strokeWidth={2.5} />
            ثبت شد؛ از تخفیف‌ها و کالکشن‌های تازه باخبر می‌شوید.
          </motion.p>
        )}
      </AnimatePresence>
    </form>
  );
}
