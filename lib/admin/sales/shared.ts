import 'server-only';
import type { Prisma } from '@prisma/client';
import { date, dateTime } from '@/lib/format';
import { fromTehranWall } from '@/lib/jalali';

/** orders that count as a sale: paid online, or COD accepted into fulfilment */
export const SALE_WHERE: Prisma.OrderWhereInput = {
  OR: [
    { paymentStatus: 'paid', status: { notIn: ['cancelled', 'returned'] } },
    { paymentMethod: 'cod', status: { in: ['processing', 'shipped', 'delivered'] } },
  ],
};

export const fDate = (d: Date | null | undefined) => (d ? date(d.toISOString()) : '—');
export const fDateTime = (d: Date | null | undefined) => (d ? dateTime(d.toISOString()) : '—');

export type SP = Record<string, string | string[] | undefined>;
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

/** «YYYY-MM-DD» (Gregorian, as the Jalali date picker submits) → start of that day in Iran */
export function dayStart(v: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return null;
  const d = fromTehranWall(+m[1], +m[2], +m[3]);
  return Number.isNaN(d.getTime()) ? null : d;
}
/** last millisecond of that day in Iran */
export function dayEnd(v: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return null;
  const next = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + 1));
  const d = fromTehranWall(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate());
  return Number.isNaN(d.getTime()) ? null : new Date(d.getTime() - 1);
}
