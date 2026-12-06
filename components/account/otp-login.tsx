'use client';

import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, PencilLine, Smartphone } from 'lucide-react';
import { api, useAuth, useUi } from '@/lib/store';
import { isValidIranPhone, normalizePhone, toLatinDigits } from '@/lib/format';
import { OTP_LENGTH, OTP_RESEND_SECONDS } from '@/lib/auth/otp-config';
import type { User } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { OtpInput } from '@/components/account/otp-input';

type Step = 'phone' | 'code' | 'name';

const fa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);
const clock = (s: number) => `${fa(Math.floor(s / 60))}:${fa(String(s % 60).padStart(2, '0'))}`;

/**
 * Phone → one-time code → (first sign-in only) name.
 * Used by /users/login, checkout and every "sign in to continue" screen.
 */
export function OtpLogin({ onDone, compact }: { onDone?: (user: User, isNew: boolean) => void; compact?: boolean }) {
  const setUser = useAuth((s) => s.setUser);
  const notify = useUi((s) => s.notify);
  const reduce = useReducedMotion();
  const [step, setStep] = React.useState<Step>('phone');
  const [phone, setPhone] = React.useState('');
  const [code, setCode] = React.useState('');
  const [name, setName] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [wait, setWait] = React.useState(0);
  const [testCode, setTestCode] = React.useState<string | null>(null);
  const [pendingUser, setPendingUser] = React.useState<User | null>(null);

  React.useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!isValidIranPhone(phone)) {
      setError('شمارهٔ همراه را درست وارد کنید؛ مثل ۰۹۱۲۱۲۳۴۵۶۷');
      return;
    }
    setBusy(true);
    setError('');
    const res = await api<{ testCode?: string; resendIn?: number; wait?: number }>('/api/auth/otp/send', { phone: normalizePhone(phone) });
    setBusy(false);
    if (!res.ok) {
      // a code was sent less than a minute ago → go to the code step anyway
      if (res.wait && step === 'phone') {
        setStep('code');
        setWait(res.wait);
        return;
      }
      setError(res.message ?? 'ارسال کد انجام نشد؛ دوباره تلاش کنید.');
      return;
    }
    setTestCode(res.testCode ?? null);
    setCode('');
    setStep('code');
    setWait(res.resendIn ?? OTP_RESEND_SECONDS);
  };

  const verify = async (value = code) => {
    const clean = toLatinDigits(value).replace(/\D/g, '');
    if (clean.length !== OTP_LENGTH) {
      setError(`کد ${fa(OTP_LENGTH)} رقمی را کامل وارد کنید.`);
      return;
    }
    setBusy(true);
    setError('');
    const res = await api<{ user: User; isNew: boolean }>('/api/auth/otp/verify', { phone: normalizePhone(phone), code: clean });
    setBusy(false);
    if (!res.ok) {
      setError(res.message ?? 'کد تأیید اشتباه است.');
      setCode('');
      return;
    }
    if (res.isNew || !res.user.name) {
      setPendingUser(res.user);
      setStep('name');
      return;
    }
    setUser(res.user);
    notify(`خوش برگشتید، ${res.user.name.split(' ')[0]}`, 'success');
    onDone?.(res.user, false);
  };

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('نام و نام خانوادگی را وارد کنید.');
      return;
    }
    setBusy(true);
    const res = await api<{ user: User }>('/api/account/profile', { name: name.trim() }, 'PATCH');
    setBusy(false);
    if (!res.ok) {
      setError(res.message ?? 'ذخیرهٔ نام انجام نشد.');
      return;
    }
    setUser(res.user);
    notify('حساب شما ساخته شد', 'success');
    onDone?.(res.user, true);
  };

  const skipName = () => {
    if (!pendingUser) return;
    setUser(pendingUser);
    onDone?.(pendingUser, true);
  };

  // identical markup on server and client; reduced motion just removes the travel
  const slide = { initial: { opacity: 0, x: -14 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: 14 } };
  const stepTransition = reduce ? { duration: 0 } : { duration: 0.25 };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {step === 'phone' && (
        <motion.form key="phone" onSubmit={send} {...slide} transition={stepTransition} className="space-y-4" noValidate>
          <Input
            label="شمارهٔ همراه"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (error) setError('');
            }}
            ltr
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={14}
            error={error}
            hint={compact ? undefined : 'اگر حساب نداشته باشید، با همین شماره ساخته می‌شود.'}
            prefix={<Smartphone className="size-4" strokeWidth={1.6} />}
            autoFocus={!compact}
          />
          <Button type="submit" size="lg" full loading={busy}>
            دریافت کد ورود
          </Button>
        </motion.form>
      )}

      {step === 'code' && (
        <motion.div key="code" {...slide} transition={stepTransition} className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[0.8125rem] leading-relaxed text-ink-600">
              کد {fa(OTP_LENGTH)} رقمی به <span className="font-medium text-ink-900" dir="ltr">{normalizePhone(phone)}</span> فرستاده شد.
            </p>
            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setCode('');
                setError('');
              }}
              className="flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[0.75rem] text-sage-700 transition-colors hover:bg-sage-50"
            >
              <PencilLine className="size-3.5" strokeWidth={1.8} />
              ویرایش شماره
            </button>
          </div>

          {testCode && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-sage-300 bg-sage-50 px-3.5 py-2.5 text-[0.75rem] text-sage-700">
              <span>
                ارسال پیامک فعلاً غیرفعال است. کد ورود: <span className="font-semibold tracking-widest" dir="ltr">{fa(testCode)}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setCode(testCode);
                  void verify(testCode);
                }}
                className="shrink-0 rounded-full bg-white px-3 py-1 text-[0.6875rem] font-medium text-sage-700 shadow-soft transition-colors hover:bg-sage-100"
              >
                وارد کن
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void verify();
            }}
            className="space-y-4"
          >
            <OtpInput
              value={code}
              onChange={(v) => {
                setCode(v);
                if (error) setError('');
              }}
              onComplete={(v) => void verify(v)}
              length={OTP_LENGTH}
              error={!!error}
              disabled={busy}
              autoFocus
            />
            {error && (
              <p role="alert" className="text-center text-[0.75rem] text-blush-500">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" full loading={busy} disabled={code.length !== OTP_LENGTH}>
              تأیید و ورود
            </Button>
          </form>

          <div className="flex items-center justify-center text-[0.75rem]">
            {wait > 0 ? (
              <span className="text-ink-400">
                ارسال دوباره تا <span className="font-medium text-ink-700 fa-num">{clock(wait)}</span>
              </span>
            ) : (
              <button type="button" disabled={busy} onClick={() => send()} className="text-sage-700 underline decoration-sage-300 underline-offset-4 hover:decoration-sage-600">
                کد را دریافت نکردید؟ ارسال دوباره
              </button>
            )}
          </div>
        </motion.div>
      )}

      {step === 'name' && (
        <motion.form key="name" onSubmit={saveName} {...slide} transition={stepTransition} className="space-y-4" noValidate>
          <div>
            <p className="text-[0.9375rem] font-semibold text-ink-900">به الارادشاپ خوش آمدید</p>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-500">نامتان را بنویسید تا سفارش‌ها و فاکتورها به نام شما صادر شود.</p>
          </div>
          <Input
            label="نام و نام خانوادگی"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            autoComplete="name"
            error={error}
            autoFocus
          />
          <Button type="submit" size="lg" full loading={busy}>
            ذخیره و ادامه
            <ArrowLeft className="size-4" strokeWidth={1.8} />
          </Button>
          <button type="button" onClick={skipName} className="block w-full text-center text-[0.75rem] text-ink-400 hover:text-ink-700">
            بعداً تکمیل می‌کنم
          </button>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
