'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FieldShell, useFieldError } from '@/components/admin/form';
import {
  addJalaliDays,
  addJalaliMonths,
  compareJ,
  faDigits,
  formatJalaliLong,
  formatJalaliNumeric,
  formatTime,
  fromJalali,
  isoDayToJalali,
  jalaliMonthLength,
  jalaliOf,
  jalaliToIsoDay,
  jalaliWeekday,
  JALALI_MONTHS,
  JALALI_WEEKDAYS,
  JALALI_WEEKDAYS_SHORT,
  parseJalaliInput,
  sameJ,
  todayJalali,
  type JDate,
} from '@/lib/jalali';

/**
 * Jalali (Shamsi) date / date-time picker for the admin panel.
 *
 * What it submits is always Gregorian and timezone-safe:
 *   mode="date"     → «YYYY-MM-DD» (the Iran calendar day, Gregorian digits)
 *   mode="datetime" → ISO-8601 UTC instant («2026-12-05T10:15:00.000Z»)
 * so the server stores standard timestamps, while people only ever see and
 * pick Jalali days in Iran time.
 */

type Mode = 'date' | 'datetime';
type Time = { h: number; mi: number };

export interface JalaliDatePickerProps {
  mode?: Mode;
  /** name of the hidden input (forms) */
  name?: string;
  value?: string;
  defaultValue?: string | null;
  onChange?: (value: string) => void;
  placeholder?: string;
  clearable?: boolean;
  disabled?: boolean;
  /** earliest / latest selectable day (same format as the value) */
  min?: string;
  max?: string;
  /** time used when a day is picked for an empty datetime value */
  defaultTime?: Time | 'now';
  id?: string;
  className?: string;
  invalid?: boolean;
  'aria-label'?: string;
  'aria-describedby'?: string;
}

const POP_W = 304;

function parseValue(v: string | null | undefined, mode: Mode): { day: JDate; time: Time } | null {
  if (!v) return null;
  if (mode === 'date') {
    const day = isoDayToJalali(v.slice(0, 10));
    return day ? { day, time: { h: 0, mi: 0 } } : null;
  }
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  const j = jalaliOf(d);
  return { day: { jy: j.jy, jm: j.jm, jd: j.jd }, time: { h: j.h, mi: j.mi } };
}

function toValue(day: JDate, time: Time, mode: Mode) {
  return mode === 'date' ? jalaliToIsoDay(day) : fromJalali(day.jy, day.jm, day.jd, time.h, time.mi).toISOString();
}

const dayKey = (d: JDate) => `${d.jy}-${d.jm}-${d.jd}`;

export function JalaliDatePicker({
  mode = 'date',
  name,
  value,
  defaultValue,
  onChange,
  placeholder,
  clearable = true,
  disabled,
  min,
  max,
  defaultTime = { h: 0, mi: 0 },
  id,
  className,
  invalid,
  ...aria
}: JalaliDatePickerProps) {
  const controlled = value !== undefined;
  const [inner, setInner] = React.useState(defaultValue ?? '');
  const current = controlled ? value : inner;
  const parsed = React.useMemo(() => parseValue(current, mode), [current, mode]);
  const minDay = React.useMemo(() => parseValue(min, mode)?.day ?? null, [min, mode]);
  const maxDay = React.useMemo(() => parseValue(max, mode)?.day ?? null, [max, mode]);

  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const autoId = React.useId();
  const popId = `${autoId}-pop`;

  const commit = (next: string) => {
    if (!controlled) setInner(next);
    onChange?.(next);
  };

  const label = parsed
    ? mode === 'datetime'
      ? `${formatJalaliLong(parsed.day, { weekday: true })}، ساعت ${formatTime(parsed.time.h, parsed.time.mi)}`
      : formatJalaliLong(parsed.day, { weekday: true })
    : '';

  return (
    <div className={cn('relative', className)}>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        aria-invalid={invalid || undefined}
        aria-label={aria['aria-label'] ? `${aria['aria-label']}${label ? `: ${label}` : ''}` : undefined}
        aria-describedby={aria['aria-describedby']}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={cn(
          'flex h-10 w-full items-center gap-2 rounded-xl border border-line bg-white ps-3 text-start text-[0.8125rem] text-ink-900 outline-none transition-[border-color,box-shadow] hover:border-ink-200 focus-visible:border-sage-400 focus-visible:shadow-[0_0_0_4px_rgba(168,181,162,.2)] disabled:cursor-not-allowed disabled:bg-cream-100 disabled:text-ink-400',
          clearable && parsed ? 'pe-9' : 'pe-3',
          open && 'border-sage-400 shadow-[0_0_0_4px_rgba(168,181,162,.2)]',
          invalid && 'border-blush-500/50',
        )}
      >
        <CalendarDays className="size-4 shrink-0 text-ink-400" strokeWidth={1.7} />
        <span className={cn('min-w-0 flex-1 truncate', !parsed && 'text-ink-300')}>{label || placeholder || (mode === 'datetime' ? 'انتخاب تاریخ و ساعت' : 'انتخاب تاریخ')}</span>
      </button>
      {clearable && parsed && !disabled && (
        <button
          type="button"
          onClick={() => {
            commit('');
            triggerRef.current?.focus();
          }}
          aria-label="پاک کردن تاریخ"
          className="absolute end-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink-300 transition-colors hover:bg-cream-200 hover:text-ink-700"
        >
          <X className="size-3.5" />
        </button>
      )}
      <CalendarPopover
        open={open}
        id={popId}
        mode={mode}
        anchor={triggerRef}
        selected={parsed}
        minDay={minDay}
        maxDay={maxDay}
        defaultTime={defaultTime}
        clearable={clearable}
        onPick={(day, time, close) => {
          commit(toValue(day, time, mode));
          if (close) {
            setOpen(false);
            triggerRef.current?.focus();
          }
        }}
        onClear={() => {
          commit('');
          setOpen(false);
          triggerRef.current?.focus();
        }}
        onClose={(refocus) => {
          setOpen(false);
          if (refocus) triggerRef.current?.focus();
        }}
      />
    </div>
  );
}

/** Jalali picker + label / hint / server error (for server-action forms) */
export function DateField({
  label,
  hint,
  className,
  required,
  tour,
  ...props
}: JalaliDatePickerProps & { label?: string; hint?: React.ReactNode; required?: boolean; tour?: string }) {
  const error = useFieldError(props.name);
  const id = React.useId();
  return (
    <FieldShell label={label} hint={hint} error={error} className={className} required={required} htmlFor={props.id ?? id} tour={tour}>
      <JalaliDatePicker {...props} id={props.id ?? id} invalid={!!error || props.invalid} />
    </FieldShell>
  );
}

/* ───────────────────────────── popover ───────────────────────────── */

type View = 'days' | 'months' | 'years';

function CalendarPopover({
  open,
  id,
  mode,
  anchor,
  selected,
  minDay,
  maxDay,
  defaultTime,
  clearable,
  onPick,
  onClear,
  onClose,
}: {
  open: boolean;
  id: string;
  mode: Mode;
  anchor: React.RefObject<HTMLButtonElement | null>;
  selected: { day: JDate; time: Time } | null;
  minDay: JDate | null;
  maxDay: JDate | null;
  defaultTime: Time | 'now';
  clearable: boolean;
  onPick: (day: JDate, time: Time, close: boolean) => void;
  onClear: () => void;
  onClose: (refocus: boolean) => void;
}) {
  const reduce = useReducedMotion();
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const pop = React.useRef<HTMLDivElement>(null);
  const [pos, setPos] = React.useState<{ top: number; left: number; width: number; above: boolean } | null>(null);

  const today = React.useMemo(() => (open ? todayJalali() : { jy: 1400, jm: 1, jd: 1 }), [open]);
  const [view, setView] = React.useState<View>('days');
  const [cursor, setCursor] = React.useState<JDate>(today); // focused day; its month is shown
  const [yearPage, setYearPage] = React.useState(0);
  const [typed, setTyped] = React.useState('');
  const [typedError, setTypedError] = React.useState(false);
  const typedDirty = React.useRef(false);
  /** day to move DOM focus to once it is rendered (open / keyboard navigation) */
  const focusKey = React.useRef<string | null>(null);
  const dayRefs = React.useRef(new Map<string, HTMLButtonElement>());

  const clamp = React.useCallback(
    (d: JDate) => (minDay && compareJ(d, minDay) < 0 ? minDay : maxDay && compareJ(d, maxDay) > 0 ? maxDay : d),
    [minDay, maxDay],
  );
  const outOfRange = (d: JDate) => (!!minDay && compareJ(d, minDay) < 0) || (!!maxDay && compareJ(d, maxDay) > 0);

  // reset on open
  React.useEffect(() => {
    if (!open) return;
    const start = clamp(selected?.day ?? todayJalali());
    setCursor(start);
    setView('days');
    setYearPage(0);
    setTyped(selected ? `${formatJalaliNumeric(selected.day)}${mode === 'datetime' ? ` ${formatTime(selected.time.h, selected.time.mi)}` : ''}` : '');
    setTypedError(false);
    typedDirty.current = false;
    focusKey.current = dayKey(start); // focus the start day once rendered
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // position (fixed, next to the trigger; flips above when there is no room)
  const place = React.useCallback(() => {
    const a = anchor.current;
    if (!a) return;
    const r = a.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(POP_W, vw - 16);
    const h = pop.current?.offsetHeight ?? 400;
    let left = r.right - width; // RTL: right edges aligned
    left = Math.max(8, Math.min(left, vw - width - 8));
    const roomBelow = vh - r.bottom - 8;
    const above = roomBelow < h + 6 && r.top > roomBelow;
    const top = above ? Math.max(8, r.top - h - 6) : Math.min(r.bottom + 6, Math.max(8, vh - h - 8));
    setPos({ top, left, width, above });
  }, [anchor]);

  React.useLayoutEffect(() => {
    if (open) place();
  }, [open, view, cursor.jy, cursor.jm, place]);

  React.useEffect(() => {
    if (!open) return;
    const onMove = () => place();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (pop.current?.contains(t) || anchor.current?.contains(t)) return;
      onCloseRef.current(false);
    };
    // window-capture runs before the admin modal's document-capture handler → Esc closes only the calendar
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        onCloseRef.current(true);
      } else if (e.key === 'Tab' && pop.current?.contains(document.activeElement)) {
        e.stopPropagation();
        const items = [...pop.current.querySelectorAll<HTMLElement>('button:not([disabled]),input,select,[tabindex="0"]')].filter((n) => n.tabIndex >= 0);
        const i = items.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          items[items.length - 1]?.focus();
        } else if (!e.shiftKey && i === items.length - 1) {
          e.preventDefault();
          items[0]?.focus();
        }
      }
    };
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    document.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
      document.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open, place, anchor]);

  // move DOM focus with the keyboard cursor
  React.useEffect(() => {
    if (!open || view !== 'days' || !focusKey.current) return;
    const el = dayRefs.current.get(focusKey.current);
    if (el) {
      el.focus({ preventScroll: true });
      focusKey.current = null;
    }
  });

  const time: Time = selected?.time ?? (defaultTime === 'now' ? (() => {
    const n = jalaliOf(new Date());
    return { h: n.h, mi: n.mi };
  })() : defaultTime);

  const pick = (d: JDate) => {
    if (outOfRange(d)) return;
    setCursor(d);
    onPick(d, time, mode === 'date');
  };

  const onGridKey = (e: React.KeyboardEvent) => {
    const step: Record<string, () => JDate> = {
      // RTL: the next day is to the left
      ArrowLeft: () => addJalaliDays(cursor, 1),
      ArrowRight: () => addJalaliDays(cursor, -1),
      ArrowDown: () => addJalaliDays(cursor, 7),
      ArrowUp: () => addJalaliDays(cursor, -7),
      Home: () => addJalaliDays(cursor, -jalaliWeekday(cursor.jy, cursor.jm, cursor.jd)),
      End: () => addJalaliDays(cursor, 6 - jalaliWeekday(cursor.jy, cursor.jm, cursor.jd)),
      PageUp: () => addJalaliMonths(cursor, e.shiftKey ? -12 : -1),
      PageDown: () => addJalaliMonths(cursor, e.shiftKey ? 12 : 1),
    };
    const f = step[e.key];
    if (f) {
      e.preventDefault();
      const next = clamp(f());
      focusKey.current = dayKey(next);
      setCursor(next);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(cursor);
    }
  };

  // 6×7 grid, Saturday first
  const cells = React.useMemo(() => {
    const first: JDate = { jy: cursor.jy, jm: cursor.jm, jd: 1 };
    const lead = jalaliWeekday(first.jy, first.jm, 1);
    const start = addJalaliDays(first, -lead);
    return Array.from({ length: 42 }, (_, i) => addJalaliDays(start, i));
  }, [cursor.jy, cursor.jm]);
  const rows = cells.slice(35).every((d) => d.jm !== cursor.jm) ? 5 : 6;

  const commitTyped = () => {
    typedDirty.current = false;
    const p = parseJalaliInput(typed);
    if (!p || outOfRange(p)) {
      setTypedError(true);
      return;
    }
    setTypedError(false);
    const day = { jy: p.jy, jm: p.jm, jd: p.jd };
    setCursor(day);
    onPick(day, p.h !== null ? { h: p.h, mi: p.mi ?? 0 } : time, mode === 'date');
  };

  const navBtn = 'flex size-8 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-cream-200 hover:text-ink-900 disabled:opacity-30';
  const baseYear = cursor.jy - 4 + yearPage * 12;

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          ref={pop}
          id={id}
          role="dialog"
          aria-modal="false"
          aria-label={mode === 'datetime' ? 'انتخاب تاریخ و ساعت شمسی' : 'انتخاب تاریخ شمسی'}
          dir="rtl"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: pos?.above ? 6 : -6, scale: 0.98 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: pos?.above ? 4 : -4, scale: 0.985 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: pos?.width ?? POP_W, transformOrigin: pos?.above ? 'bottom right' : 'top right' }}
          className="fixed z-[160] select-none overflow-hidden rounded-2xl border border-line-soft bg-white shadow-[0_24px_60px_-20px_rgba(48,44,41,.4),0_2px_8px_rgba(48,44,41,.06)]"
        >
          {/* manual entry */}
          <div className="border-b border-line-soft bg-cream-50/70 px-3 py-2.5">
            <input
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value);
                setTypedError(false);
                typedDirty.current = true;
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitTyped();
                }
              }}
              onBlur={() => typedDirty.current && typed.trim() && commitTyped()}
              dir="ltr"
              inputMode="numeric"
              aria-label="ورود دستی تاریخ شمسی"
              aria-invalid={typedError || undefined}
              placeholder={mode === 'datetime' ? '۱۴۰۵/۰۹/۱۴ ۱۰:۳۰' : '۱۴۰۵/۰۹/۱۴'}
              className={cn(
                'h-8 w-full rounded-lg border bg-white px-2.5 text-center text-[0.8125rem] tabular-nums text-ink-900 outline-none transition-colors placeholder:text-ink-300 focus:border-sage-400',
                typedError ? 'border-blush-500/60' : 'border-line',
              )}
            />
            {typedError && <p className="mt-1 text-center text-[0.625rem] text-blush-500">تاریخ نامعتبر است (سال/ماه/روز)</p>}
          </div>

          {/* header */}
          <div className="flex items-center justify-between px-2 pt-2.5">
            <button
              type="button"
              className={navBtn}
              aria-label={view === 'years' ? 'سال‌های قبل' : view === 'months' ? 'سال قبل' : 'ماه قبل'}
              onClick={() => (view === 'years' ? setYearPage((p) => p - 1) : setCursor((c) => addJalaliMonths(c, view === 'months' ? -12 : -1)))}
            >
              <ChevronRight className="size-4" />
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setView((v) => (v === 'months' ? 'days' : 'months'))}
                aria-label="انتخاب ماه"
                className={cn('h-8 rounded-lg px-2.5 text-[0.8125rem] font-semibold text-ink-900 transition-colors hover:bg-cream-200', view === 'months' && 'bg-cream-200')}
              >
                {JALALI_MONTHS[cursor.jm - 1]}
              </button>
              <button
                type="button"
                onClick={() => {
                  setYearPage(0);
                  setView((v) => (v === 'years' ? 'days' : 'years'));
                }}
                aria-label="انتخاب سال"
                className={cn('h-8 rounded-lg px-2.5 text-[0.8125rem] font-semibold tabular-nums text-ink-900 transition-colors hover:bg-cream-200', view === 'years' && 'bg-cream-200')}
              >
                {faDigits(cursor.jy)}
              </button>
            </div>
            <button
              type="button"
              className={navBtn}
              aria-label={view === 'years' ? 'سال‌های بعد' : view === 'months' ? 'سال بعد' : 'ماه بعد'}
              onClick={() => (view === 'years' ? setYearPage((p) => p + 1) : setCursor((c) => addJalaliMonths(c, view === 'months' ? 12 : 1)))}
            >
              <ChevronLeft className="size-4" />
            </button>
          </div>

          <div className="px-2.5 pb-2.5 pt-1.5">
            {view === 'days' && (
              <div role="grid" aria-label={`${JALALI_MONTHS[cursor.jm - 1]} ${faDigits(cursor.jy)}`} onKeyDown={onGridKey}>
                <div role="row" className="grid grid-cols-7">
                  {JALALI_WEEKDAYS_SHORT.map((w, i) => (
                    <span key={w} role="columnheader" aria-label={JALALI_WEEKDAYS[i]} className={cn('flex h-8 items-center justify-center text-[0.6875rem] font-medium', i === 6 ? 'text-blush-500/80' : 'text-ink-400')}>
                      {w}
                    </span>
                  ))}
                </div>
                {Array.from({ length: rows }, (_, r) => (
                  <div role="row" key={r} className="grid grid-cols-7 gap-y-0.5">
                    {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
                      const inMonth = d.jm === cursor.jm;
                      const isSel = sameJ(d, selected?.day);
                      const isToday = sameJ(d, today);
                      const isCursor = sameJ(d, cursor);
                      const off = outOfRange(d);
                      return (
                        <div role="gridcell" key={dayKey(d)} aria-selected={isSel} className="flex justify-center">
                          <button
                            ref={(el) => {
                              if (el) dayRefs.current.set(dayKey(d), el);
                              else dayRefs.current.delete(dayKey(d));
                            }}
                            type="button"
                            tabIndex={isCursor ? 0 : -1}
                            disabled={off}
                            onClick={() => pick(d)}
                            aria-label={formatJalaliLong(d, { weekday: true })}
                            aria-current={isToday ? 'date' : undefined}
                            className={cn(
                              'relative flex size-9 items-center justify-center rounded-xl text-[0.8125rem] tabular-nums outline-none transition-[background-color,color,box-shadow] duration-150',
                              'focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-1',
                              isSel
                                ? 'bg-ink-900 font-semibold text-cream-50 shadow-[0_6px_14px_-8px_rgba(48,44,41,.8)]'
                                : cn(
                                    'hover:bg-cream-200',
                                    inMonth ? (i === 6 ? 'text-blush-500' : 'text-ink-800') : 'text-ink-200',
                                    isToday && 'font-semibold text-sage-700 ring-1 ring-inset ring-sage-300',
                                  ),
                              off && 'cursor-not-allowed text-ink-200 line-through decoration-ink-200 hover:bg-transparent',
                            )}
                          >
                            {faDigits(d.jd)}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}

            {view === 'months' && (
              <div className="grid grid-cols-3 gap-1.5 py-1">
                {JALALI_MONTHS.map((m, i) => {
                  const on = cursor.jm === i + 1;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        const next = clamp({ jy: cursor.jy, jm: i + 1, jd: Math.min(cursor.jd, jalaliMonthLength(cursor.jy, i + 1)) });
                        focusKey.current = dayKey(next);
                        setCursor(next);
                        setView('days');
                      }}
                      className={cn(
                        'h-11 rounded-xl text-[0.8125rem] transition-colors',
                        on ? 'bg-ink-900 font-semibold text-cream-50' : 'text-ink-700 hover:bg-cream-200',
                        today.jy === cursor.jy && today.jm === i + 1 && !on && 'text-sage-700 ring-1 ring-inset ring-sage-300',
                      )}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            )}

            {view === 'years' && (
              <div className="grid grid-cols-3 gap-1.5 py-1">
                {Array.from({ length: 12 }, (_, i) => baseYear + i).map((y) => {
                  const on = cursor.jy === y;
                  return (
                    <button
                      key={y}
                      type="button"
                      onClick={() => {
                        setCursor((c) => clamp({ jy: y, jm: c.jm, jd: Math.min(c.jd, jalaliMonthLength(y, c.jm)) }));
                        setView('months');
                      }}
                      className={cn(
                        'h-11 rounded-xl text-[0.8125rem] tabular-nums transition-colors',
                        on ? 'bg-ink-900 font-semibold text-cream-50' : 'text-ink-700 hover:bg-cream-200',
                        today.jy === y && !on && 'text-sage-700 ring-1 ring-inset ring-sage-300',
                      )}
                    >
                      {faDigits(y)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {mode === 'datetime' && (
            <TimeRow
              time={time}
              disabled={!selected}
              onChange={(t) => selected && onPick(selected.day, t, false)}
            />
          )}

          {/* footer */}
          <div className="flex items-center gap-1.5 border-t border-line-soft bg-cream-50/60 px-2.5 py-2">
            <button
              type="button"
              disabled={outOfRange(today)}
              onClick={() => {
                if (mode === 'datetime' && !selected) {
                  const n = jalaliOf(new Date());
                  onPick(today, { h: n.h, mi: n.mi }, false);
                  setCursor(today);
                } else pick(today);
              }}
              className="h-8 rounded-lg px-2.5 text-[0.75rem] font-medium text-sage-700 transition-colors hover:bg-sage-50 disabled:opacity-40"
            >
              {mode === 'datetime' && !selected ? 'اکنون' : 'امروز'}
            </button>
            {clearable && selected && (
              <button type="button" onClick={onClear} className="h-8 rounded-lg px-2.5 text-[0.75rem] text-ink-500 transition-colors hover:bg-cream-200 hover:text-ink-900">
                پاک کردن
              </button>
            )}
            <button
              type="button"
              onClick={() => onClose(true)}
              className="ms-auto h-8 rounded-lg bg-ink-900 px-3.5 text-[0.75rem] font-medium text-cream-50 transition-colors hover:bg-ink-800"
            >
              {mode === 'datetime' ? 'تأیید' : 'بستن'}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function TimeRow({ time, disabled, onChange }: { time: Time; disabled: boolean; onChange: (t: Time) => void }) {
  const sel =
    'h-8 appearance-none rounded-lg border border-line bg-white px-2 text-center text-[0.8125rem] tabular-nums text-ink-900 outline-none transition-colors hover:border-ink-200 focus:border-sage-400 disabled:opacity-50';
  return (
    <div className="flex items-center justify-between gap-2 border-t border-line-soft px-3 py-2.5">
      <span className="text-[0.75rem] text-ink-500">ساعت {disabled && <span className="text-[0.625rem] text-ink-300">(اول روز را انتخاب کنید)</span>}</span>
      <div className="flex items-center gap-1" dir="ltr">
        <select aria-label="ساعت" disabled={disabled} value={time.h} onChange={(e) => onChange({ ...time, h: +e.target.value })} className={sel}>
          {Array.from({ length: 24 }, (_, h) => (
            <option key={h} value={h}>
              {faDigits(String(h).padStart(2, '0'))}
            </option>
          ))}
        </select>
        <span className="text-ink-400">:</span>
        <select aria-label="دقیقه" disabled={disabled} value={time.mi} onChange={(e) => onChange({ ...time, mi: +e.target.value })} className={sel}>
          {Array.from({ length: 60 }, (_, m) => (
            <option key={m} value={m}>
              {faDigits(String(m).padStart(2, '0'))}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
