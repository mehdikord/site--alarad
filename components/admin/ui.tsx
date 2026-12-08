'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { adminCard } from '@/components/admin/styles';

export function KpiCard({
  label,
  value,
  hint,
  trend,
  icon,
  delay = 0,
  tour,
}: {
  label: string;
  value: string;
  hint?: string;
  trend?: { value: string; up?: boolean };
  icon?: React.ReactNode;
  delay?: number;
  /** `data-tour` anchor for the guided tour */
  tour?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      // `initial` must match on server and client (reduced motion is only known in the browser)
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduce ? { duration: 0 } : { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      data-tour={tour}
      className={cn(adminCard, 'relative overflow-hidden p-4 sm:p-5')}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[0.75rem] text-ink-400">{label}</p>
        {icon && <span className="flex size-9 items-center justify-center rounded-xl bg-cream-100 text-sage-700">{icon}</span>}
      </div>
      <p className="mt-2 text-[1.375rem] font-semibold tabular-nums text-ink-900">{value}</p>
      <div className="mt-1 flex items-center gap-2">
        {trend && (
          <span className={cn('rounded-full px-1.5 py-0.5 text-[0.625rem] font-medium', trend.up ? 'bg-sage-100 text-sage-700' : 'bg-blush-100 text-blush-500')}>
            {trend.up ? '▲' : '▼'} {trend.value}
          </span>
        )}
        {hint && <span className="text-[0.6875rem] text-ink-300">{hint}</span>}
      </div>
    </motion.div>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
  description,
  bodyClassName,
  id,
  tour,
}: {
  title?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  description?: React.ReactNode;
  bodyClassName?: string;
  id?: string;
  /** `data-tour` anchor for the guided tour */
  tour?: string;
}) {
  return (
    <section id={id} data-tour={tour} className={cn(adminCard, 'scroll-mt-24', className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            {title && <h2 className="text-[0.8125rem] font-semibold text-ink-900">{title}</h2>}
            {description && <p className="mt-0.5 text-[0.6875rem] leading-5 text-ink-400">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={cn('p-4 sm:p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

/** Simple, dependency-free bar chart — calm sage bars with soft grid. */
export function BarChart({ data, height = 160 }: { data: { label: string; value: number }[]; height?: number }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const reduce = useReducedMotion();
  return (
    <div className="flex items-end gap-2" style={{ height }} dir="rtl">
      {data.map((d, i) => (
        <div key={d.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
          <span className="text-[0.5625rem] tabular-nums text-ink-400 opacity-0 transition-opacity group-hover:opacity-100">
            {new Intl.NumberFormat('fa-IR', { notation: 'compact' }).format(d.value)}
          </span>
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: `${Math.max(2, (d.value / max) * 100)}%` }}
            transition={reduce ? { duration: 0 } : { duration: 0.7, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
            className={cn('w-full max-w-9 rounded-t-lg transition-colors', i === data.length - 1 ? 'bg-sage-500' : 'bg-sage-200 group-hover:bg-sage-400')}
          />
          <span className="text-[0.5625rem] text-ink-400">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Sparkline({ points }: { points: number[] }) {
  const max = Math.max(...points);
  const min = Math.min(...points);
  const id = React.useId();
  const d = points
    .map((p, i) => {
      const x = (i / Math.max(1, points.length - 1)) * 100;
      const y = 30 - ((p - min) / (max - min || 1)) * 26;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
  return (
    <svg viewBox="0 0 100 32" className="h-8 w-full" preserveAspectRatio="none" aria-hidden>
      <path d={`${d} L100,32 L0,32 Z`} fill={`url(#${id})`} opacity="0.2" />
      <path d={d} fill="none" stroke="#8FA08C" strokeWidth="1.6" strokeLinecap="round" />
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8FA08C" />
          <stop offset="100%" stopColor="#8FA08C" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function StockPill({ stock, low = 5 }: { stock: number; low?: number }) {
  const tone = stock <= 0 ? 'bg-cream-300 text-ink-500' : stock <= low ? 'bg-blush-100 text-blush-500' : 'bg-sage-100 text-sage-700';
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.625rem] font-medium tabular-nums', tone)}>
      <span className={cn('size-1.5 rounded-full', stock <= 0 ? 'bg-ink-300' : stock <= low ? 'bg-blush-500' : 'bg-sage-500')} />
      {new Intl.NumberFormat('fa-IR').format(stock)}
    </span>
  );
}

export function AdminPageHeader({
  title,
  description,
  action,
  eyebrow,
  tour,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  eyebrow?: React.ReactNode;
  /** `data-tour` anchor (on the title block) for the guided tour */
  tour?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0" data-tour={tour}>
        {eyebrow && <p className="mb-1 text-[0.6875rem] font-medium text-sage-600">{eyebrow}</p>}
        <h1 className="text-[1.375rem] font-semibold leading-9 text-ink-900">{title}</h1>
        {description && <p className="mt-1 max-w-[70ch] text-[0.78rem] leading-6 text-ink-400">{description}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: React.ReactNode; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {icon && <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-cream-100 text-ink-300">{icon}</span>}
      <p className="text-[0.875rem] font-medium text-ink-800">{title}</p>
      {description && <p className="mt-1 max-w-[44ch] text-[0.75rem] leading-6 text-ink-400">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
