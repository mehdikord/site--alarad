import { formatJalaliInstant } from '@/lib/jalali';

const faNum = new Intl.NumberFormat('fa-IR');

/** ۱۲۳٬۴۵۶ */
export const num = (n: number) => faNum.format(n);

/** ۱۲۳٬۴۵۶ تومان */
export const toman = (n: number) => `${faNum.format(Math.round(n))} تومان`;

/** ۱۲۳٬۴۵۶ (short, for cards where «تومان» sits in the label) */
export const money = (n: number) => faNum.format(Math.round(n));

/** «۱۴ آذر ۱۴۰۵» — Jalali, Iran time (same output on server and browser) */
export const date = (iso: string) => formatJalaliInstant(iso);
/** «۱۴ آذر ۱۴۰۵، ساعت ۱۳:۴۵» */
export const dateTime = (iso: string) => formatJalaliInstant(iso, { time: true });

/** «۲ روز پیش» — used in reviews */
export function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days <= 0) return 'امروز';
  if (days === 1) return 'دیروز';
  if (days < 7) return `${num(days)} روز پیش`;
  if (days < 31) return `${num(Math.floor(days / 7))} هفته پیش`;
  if (days < 365) return `${num(Math.floor(days / 30))} ماه پیش`;
  return `${num(Math.floor(days / 365))} سال پیش`;
}

/** Persian-safe percent */
export const percent = (n: number) => `${num(Math.round(n))}٪`;

/** Convert Persian/Arabic digits typed by users into latin digits */
export function toLatinDigits(input: string) {
  const fa = '۰۱۲۳۴۵۶۷۸۹';
  const ar = '٠١٢٣٤٥٦٧٨٩';
  return input.replace(/[۰-۹٠-٩]/g, (d) => {
    const i = fa.indexOf(d);
    return i >= 0 ? String(i) : String(ar.indexOf(d));
  });
}

export function normalizePhone(input: string) {
  const d = toLatinDigits(input).replace(/\D/g, '');
  if (d.startsWith('98')) return '0' + d.slice(2);
  if (d.startsWith('9') && d.length === 10) return '0' + d;
  return d;
}

export const isValidIranPhone = (input: string) => /^09\d{9}$/.test(normalizePhone(input));
export const isValidPostal = (input: string) => /^\d{10}$/.test(toLatinDigits(input).replace(/\D/g, ''));

/** Iranian national code (کد ملی) — 10 digits with a mod-11 check digit */
export function isValidNationalCode(input: string) {
  const d = toLatinDigits(input).replace(/\D/g, '');
  if (!/^\d{10}$/.test(d) || /^(\d)\1{9}$/.test(d)) return false;
  const check = Number(d[9]);
  const sum = d
    .slice(0, 9)
    .split('')
    .reduce((s, c, i) => s + Number(c) * (10 - i), 0);
  const r = sum % 11;
  return r < 2 ? check === r : check === 11 - r;
}
