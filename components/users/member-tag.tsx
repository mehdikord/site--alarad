'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { formatJalaliInstant } from '@/lib/jalali';
import { cn } from '@/lib/utils';

function initialsOf(name: string) {
  const parts = name.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!parts.length) return 'ا';
  if (parts.length === 1) return parts[0].slice(0, 1);
  return `${parts[0].slice(0, 1)}‌${parts[parts.length - 1].slice(0, 1)}`;
}

/**
 * The member card — drawn as a woven garment hang-tag (stitched edge, punched eyelet, string),
 * the shop's own vernacular. It swings in once and settles.
 */
export function MemberTag({
  name,
  phone,
  memberSince,
  className,
  size = 'md',
}: {
  name: string;
  phone: string;
  memberSince?: string;
  className?: string;
  size?: 'md' | 'lg';
}) {
  const reduce = useReducedMotion();
  const lg = size === 'lg';
  const since = memberSince ? formatJalaliInstant(memberSince).split(' ').slice(1).join(' ') : null;

  return (
    <div className={cn('relative', lg ? 'pt-7' : 'pt-6', className)}>
      {/* string */}
      <svg className="pointer-events-none absolute left-1/2 top-0 h-8 w-16 -translate-x-1/2 overflow-visible text-ink-300" viewBox="0 0 64 32" fill="none" aria-hidden>
        <path d="M32 0c-6 9-2 18 0 29" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
      <motion.div
        // same `initial` on server and client (useReducedMotion is null during SSR) — reduced motion only skips the swing
        initial={{ rotate: -7, y: -6 }}
        animate={{ rotate: 0, y: 0 }}
        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 90, damping: 7, mass: 0.8, delay: 0.1 }}
        style={{ transformOrigin: '50% 0%' }}
        className={cn(
          'member-tag relative overflow-hidden rounded-[22px] bg-ink-900 text-cream-50 shadow-lift',
          lg ? 'px-6 pb-6 pt-9' : 'px-5 pb-5 pt-8',
        )}
      >
        {/* eyelet */}
        <span className="absolute left-1/2 top-3 flex size-4 -translate-x-1/2 items-center justify-center rounded-full bg-cream-50 ring-[3px] ring-sage-400/60" aria-hidden>
          <span className="size-1.5 rounded-full bg-ink-300/40" />
        </span>
        {/* stitched edge */}
        <span className="pointer-events-none absolute inset-[7px] rounded-[16px] border border-dashed border-cream-50/20" aria-hidden />

        <div className="relative flex items-center gap-3.5">
          <span
            className={cn(
              'flex shrink-0 items-center justify-center rounded-full bg-sage-500 font-semibold text-white ring-4 ring-white/5',
              lg ? 'size-14 text-[1.125rem]' : 'size-12 text-base',
            )}
          >
            {initialsOf(name)}
          </span>
          <div className="min-w-0">
            <p className={cn('truncate font-semibold', lg ? 'text-[1.125rem]' : 'text-[0.9375rem]')}>{name || 'کاربر الارادشاپ'}</p>
            <p className="mt-0.5 text-[0.75rem] text-cream-300/80" dir="ltr" style={{ textAlign: 'right' }}>
              {phone.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d])}
            </p>
          </div>
        </div>

        <div className="relative mt-4 flex items-end justify-between gap-3 border-t border-cream-50/10 pt-3 text-[0.6875rem] text-cream-300/70">
          <span>{since ? `عضو الارادشاپ از ${since}` : 'عضو الارادشاپ'}</span>
          <span className="text-[0.625rem] tracking-[0.3em] text-cream-300/40" dir="ltr">
            ELARAD
          </span>
        </div>
      </motion.div>
    </div>
  );
}
