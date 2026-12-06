'use client';

import * as React from 'react';
import { toLatinDigits } from '@/lib/format';
import { cn } from '@/lib/utils';

const faDigit = (d: string) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d;

/**
 * One-time-code field: a single real <input> (so SMS autofill, paste and screen readers
 * behave) laid over `length` visual slots.
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  error,
  disabled,
  autoFocus,
  label = 'کد تأیید',
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  length?: number;
  error?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  label?: string;
}) {
  const ref = React.useRef<HTMLInputElement>(null);
  const [focused, setFocused] = React.useState(false);

  const set = (raw: string) => {
    const clean = toLatinDigits(raw).replace(/\D/g, '').slice(0, length);
    onChange(clean);
    if (clean.length === length) onComplete?.(clean);
  };

  return (
    <div className="relative" dir="ltr" onClick={() => ref.current?.focus()}>
      <input
        ref={ref}
        value={value}
        onChange={(e) => set(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={length}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-label={label}
        aria-invalid={error || undefined}
        className="absolute inset-0 z-10 size-full cursor-text opacity-0"
        // keep the caret at the end — slots are not individually editable
        onSelect={(e) => {
          const el = e.currentTarget;
          if (el.selectionStart !== el.value.length) el.setSelectionRange(el.value.length, el.value.length);
        }}
      />
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }} aria-hidden>
        {Array.from({ length }, (_, i) => {
          const char = value[i];
          const active = focused && (i === value.length || (i === length - 1 && value.length === length));
          return (
            <span
              key={i}
              className={cn(
                'relative flex h-14 items-center justify-center rounded-[16px] border text-[1.375rem] font-semibold text-ink-900 transition-all duration-200 sm:h-[60px]',
                error
                  ? 'border-blush-300 bg-blush-100/50'
                  : active
                    ? 'border-sage-500 bg-white shadow-[0_0_0_4px_rgba(168,181,162,.2)]'
                    : char
                      ? 'border-sage-300 bg-white'
                      : 'border-line bg-cream-100/70',
              )}
            >
              {char ? faDigit(char) : null}
              {active && !char && <span className="h-6 w-px animate-[caret_1s_steps(1)_infinite] bg-sage-600" />}
            </span>
          );
        })}
      </div>
    </div>
  );
}
