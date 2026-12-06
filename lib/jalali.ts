/**
 * Jalali (Solar Hijri) calendar — conversion, Tehran wall-clock and formatting.
 *
 * Dates are always stored as UTC instants (MySQL TIMESTAMP, Gregorian). This
 * module only translates them for people: every calendar day / time shown or
 * picked in the admin is a day / time in Iran (Asia/Tehran), independent of
 * the server's or the browser's timezone.
 *
 * Conversion: the 2820-year-free arithmetic of jalaali-js (Borkowski's
 * algorithm, valid 1-3177 AP), checked against ICU's persian calendar.
 */

export const TEHRAN_TZ = 'Asia/Tehran';

export const JALALI_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'] as const;
/** Saturday-first week (Iran) */
export const JALALI_WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'] as const;
export const JALALI_WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] as const;

export interface JDate {
  jy: number;
  jm: number; // 1-12
  jd: number; // 1-31
}

/* ───────────────────────── arithmetic ───────────────────────── */

const div = (a: number, b: number) => ~~(a / b);
const mod = (a: number, b: number) => a - ~~(a / b) * b;

const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];

function jalCal(jy: number) {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jump = 0;
  if (jy < jp || jy >= BREAKS[bl - 1]) throw new RangeError(`Invalid Jalali year ${jy}`);
  for (let i = 1; i < bl; i += 1) {
    const jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number): JDate {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
}

export const toJalali = (gy: number, gm: number, gd: number): JDate => d2j(g2d(gy, gm, gd));
export const toGregorian = (jy: number, jm: number, jd: number) => d2g(j2d(jy, jm, jd));
export const isLeapJalaliYear = (jy: number) => jalCal(jy).leap === 0;
export const jalaliMonthLength = (jy: number, jm: number) => (jm <= 6 ? 31 : jm <= 11 ? 30 : isLeapJalaliYear(jy) ? 30 : 29);
export const isValidJalali = (jy: number, jm: number, jd: number) =>
  jy >= -61 && jy <= 3177 && jm >= 1 && jm <= 12 && jd >= 1 && jd <= jalaliMonthLength(jy, jm);

/** 0 = Saturday … 6 = Friday */
export function jalaliWeekday(jy: number, jm: number, jd: number) {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  return (new Date(Date.UTC(gy, gm - 1, gd)).getUTCDay() + 1) % 7;
}

/** add months, clamping the day to the target month's length */
export function addJalaliMonths(d: JDate, n: number): JDate {
  const idx = d.jy * 12 + (d.jm - 1) + n;
  const jy = Math.floor(idx / 12);
  const jm = (idx % 12) + 1 + (idx % 12 < 0 ? 12 : 0);
  return { jy, jm, jd: Math.min(d.jd, jalaliMonthLength(jy, jm)) };
}

/** add days (via the Gregorian calendar, timezone-free) */
export function addJalaliDays(d: JDate, n: number): JDate {
  const { gy, gm, gd } = toGregorian(d.jy, d.jm, d.jd);
  const t = new Date(Date.UTC(gy, gm - 1, gd + n));
  return toJalali(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export const compareJ = (a: JDate, b: JDate) => a.jy - b.jy || a.jm - b.jm || a.jd - b.jd;
export const sameJ = (a: JDate | null | undefined, b: JDate | null | undefined) => !!a && !!b && compareJ(a, b) === 0;

/* ───────────────────────── Tehran wall clock ───────────────────────── */

let partsFmt: Intl.DateTimeFormat | null = null;

/** Gregorian Y-M-D h:m of an instant, as a clock in Tehran shows it */
export function tehranParts(date: Date) {
  partsFmt ??= new Intl.DateTimeFormat('en-US', {
    timeZone: TEHRAN_TZ,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  });
  const p = Object.fromEntries(partsFmt.formatToParts(date).map((x) => [x.type, x.value]));
  return { gy: +p.year, gm: +p.month, gd: +p.day, h: +p.hour % 24, mi: +p.minute };
}

/** the UTC instant at which a Tehran clock shows the given Gregorian wall time */
export function fromTehranWall(gy: number, gm: number, gd: number, h = 0, mi = 0) {
  const wall = Date.UTC(gy, gm - 1, gd, h, mi);
  let t = wall - 3.5 * 3_600_000; // Iran Standard Time; DST (≤ 2022) is corrected below
  for (let i = 0; i < 2; i++) {
    const p = tehranParts(new Date(t));
    const shown = Date.UTC(p.gy, p.gm - 1, p.gd, p.h, p.mi);
    if (shown === wall) break;
    t += wall - shown;
  }
  return new Date(t);
}

/** Jalali day + Tehran time of an instant */
export function jalaliOf(date: Date) {
  const p = tehranParts(date);
  return { ...toJalali(p.gy, p.gm, p.gd), h: p.h, mi: p.mi };
}

/** instant of a Jalali day + Tehran time */
export function fromJalali(jy: number, jm: number, jd: number, h = 0, mi = 0) {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  return fromTehranWall(gy, gm, gd, h, mi);
}

export const todayJalali = (): JDate => {
  const { jy, jm, jd } = jalaliOf(new Date());
  return { jy, jm, jd };
};

/* ───────────────────────── strings ───────────────────────── */

const pad2 = (n: number) => String(n).padStart(2, '0');
export const faDigits = (s: string | number) => String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);
export const latinDigits = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

/** «YYYY-MM-DD» (Gregorian) of a Jalali day — the value date-only fields submit */
export function jalaliToIsoDay(d: JDate) {
  const { gy, gm, gd } = toGregorian(d.jy, d.jm, d.jd);
  return `${gy}-${pad2(gm)}-${pad2(gd)}`;
}

/** «YYYY-MM-DD» (Gregorian) → Jalali day */
export function isoDayToJalali(v: string): JDate | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return null;
  const [gy, gm, gd] = [+m[1], +m[2], +m[3]];
  const t = new Date(Date.UTC(gy, gm - 1, gd));
  if (t.getUTCFullYear() !== gy || t.getUTCMonth() !== gm - 1 || t.getUTCDate() !== gd) return null;
  return toJalali(gy, gm, gd);
}

/**
 * parse typed Jalali text: «1405/09/14»، «۱۴۰۵-۹-۱۴»، optionally « 13:45».
 * Two-digit years mean 14xx.
 */
export function parseJalaliInput(raw: string): (JDate & { h: number | null; mi: number | null }) | null {
  const m = /^\s*(\d{2,4})\s*[/\-.]\s*(\d{1,2})\s*[/\-.]\s*(\d{1,2})(?:\s+(\d{1,2})\s*:\s*(\d{1,2}))?\s*$/.exec(latinDigits(raw));
  if (!m) return null;
  let jy = +m[1];
  if (jy < 100) jy += 1400;
  const jm = +m[2];
  const jd = +m[3];
  if (!isValidJalali(jy, jm, jd)) return null;
  const h = m[4] === undefined ? null : +m[4];
  const mi = m[5] === undefined ? null : +m[5];
  if (h !== null && (h > 23 || mi! > 59)) return null;
  return { jy, jm, jd, h, mi };
}

/** «۱۴۰۵/۰۹/۱۴» */
export const formatJalaliNumeric = (d: JDate) => faDigits(`${d.jy}/${pad2(d.jm)}/${pad2(d.jd)}`);

/** «۱۴ آذر ۱۴۰۵» (with weekday: «جمعه ۱۴ آذر ۱۴۰۵») */
export function formatJalaliLong(d: JDate, opts: { weekday?: boolean } = {}) {
  const day = `${faDigits(d.jd)} ${JALALI_MONTHS[d.jm - 1]} ${faDigits(d.jy)}`;
  return opts.weekday ? `${JALALI_WEEKDAYS[jalaliWeekday(d.jy, d.jm, d.jd)]} ${day}` : day;
}

export const formatTime = (h: number, mi: number) => faDigits(`${pad2(h)}:${pad2(mi)}`);

/** instant → «۱۴ آذر ۱۴۰۵» / «۱۴ آذر ۱۴۰۵، ساعت ۱۳:۴۵» in Tehran time */
export function formatJalaliInstant(date: Date | string, opts: { time?: boolean; weekday?: boolean; numeric?: boolean } = {}) {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '';
  const j = jalaliOf(d);
  const day = opts.numeric ? formatJalaliNumeric(j) : formatJalaliLong(j, { weekday: opts.weekday });
  return opts.time ? `${day}${opts.numeric ? ' ' : '، ساعت '}${formatTime(j.h, j.mi)}` : day;
}
