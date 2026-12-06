'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { api, useAuth, useUi } from '@/lib/store';
import type { User } from '@/lib/types';
import { isValidNationalCode, toLatinDigits } from '@/lib/format';
import { JALALI_MONTHS, faDigits, isoDayToJalali, jalaliMonthLength, jalaliToIsoDay, todayJalali } from '@/lib/jalali';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/field';
import { cn } from '@/lib/utils';

type Errors = Partial<Record<'name' | 'email' | 'nationalCode' | 'birthDate', string>>;

export function ProfileForm({ user }: { user: User }) {
  const router = useRouter();
  const setUser = useAuth((s) => s.setUser);
  const notify = useUi((s) => s.notify);
  const born = user.birthDate ? isoDayToJalali(user.birthDate) : null;
  const [f, setF] = React.useState({
    name: user.name,
    email: user.email ?? '',
    nationalCode: user.nationalCode ?? '',
    by: born ? String(born.jy) : '',
    bm: born ? String(born.jm) : '',
    bd: born ? String(born.jd) : '',
  });
  const [errors, setErrors] = React.useState<Errors>({});
  const [busy, setBusy] = React.useState(false);

  const thisYear = todayJalali().jy;
  const years = Array.from({ length: 96 }, (_, i) => thisYear - 6 - i);
  const days = f.by && f.bm ? jalaliMonthLength(Number(f.by), Number(f.bm)) : 31;

  const set = (patch: Partial<typeof f>) => {
    setF((s) => {
      const next = { ...s, ...patch };
      // keep the day valid when month / year change (e.g. 31 → Mehr)
      if (next.by && next.bm && next.bd && Number(next.bd) > jalaliMonthLength(Number(next.by), Number(next.bm))) next.bd = '';
      return next;
    });
  };

  const dirty =
    f.name !== user.name ||
    f.email !== (user.email ?? '') ||
    f.nationalCode !== (user.nationalCode ?? '') ||
    f.by !== (born ? String(born.jy) : '') ||
    f.bm !== (born ? String(born.jm) : '') ||
    f.bd !== (born ? String(born.jd) : '');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Errors = {};
    if (f.name.trim().length < 2) er.name = 'نام و نام خانوادگی را کامل وارد کنید.';
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) er.email = 'ایمیل درست نیست؛ مثل name@example.com';
    if (f.nationalCode && !isValidNationalCode(f.nationalCode)) er.nationalCode = 'کد ملی درست نیست؛ ۱۰ رقم را دوباره بررسی کنید.';
    const partial = [f.by, f.bm, f.bd].filter(Boolean).length;
    if (partial > 0 && partial < 3) er.birthDate = 'روز، ماه و سال تولد را کامل انتخاب کنید.';
    setErrors(er);
    if (Object.keys(er).length) return;

    setBusy(true);
    const birthDate = partial === 3 ? jalaliToIsoDay({ jy: Number(f.by), jm: Number(f.bm), jd: Number(f.bd) }) : '';
    const r = await api<{ user: User; errors?: Errors }>(
      '/api/account/profile',
      { name: f.name, email: f.email, nationalCode: toLatinDigits(f.nationalCode), birthDate },
      'PATCH',
    );
    setBusy(false);
    if (!r.ok) {
      setErrors(r.errors ?? {});
      notify(r.message ?? 'ذخیره انجام نشد.', 'error');
      return;
    }
    setUser(r.user);
    notify('اطلاعات حساب ذخیره شد.', 'success');
    router.refresh();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <section className="rounded-[22px] border border-line-soft bg-white p-4 sm:p-6">
        <h2 className="text-[0.9375rem] font-semibold text-ink-900">مشخصات فردی</h2>
        <p className="mt-0.5 text-[0.75rem] text-ink-400">نام شما روی فاکتور و برچسب مرسوله چاپ می‌شود.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Input label="نام و نام خانوادگی" value={f.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" error={errors.name} />
          <Input
            label="کد ملی (اختیاری)"
            value={f.nationalCode}
            onChange={(e) => set({ nationalCode: toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 10) })}
            ltr
            inputMode="numeric"
            error={errors.nationalCode}
          />
          <div className="sm:col-span-2">
            <p className="mb-2 text-[0.75rem] text-ink-500">تاریخ تولد (اختیاری)</p>
            <div className="grid grid-cols-[1fr_1.4fr_1.2fr] gap-2.5">
              <Select
                label="روز"
                value={f.bd}
                onChange={(e) => set({ bd: e.target.value })}
                options={Array.from({ length: days }, (_, i) => ({ value: String(i + 1), label: faDigits(i + 1) }))}
              />
              <Select label="ماه" value={f.bm} onChange={(e) => set({ bm: e.target.value })} options={JALALI_MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))} />
              <Select label="سال" value={f.by} onChange={(e) => set({ by: e.target.value })} options={years.map((y) => ({ value: String(y), label: faDigits(y) }))} />
            </div>
            {errors.birthDate && <p className="mt-1.5 ps-1 text-[0.75rem] text-blush-500">{errors.birthDate}</p>}
          </div>
        </div>
      </section>

      <section className="rounded-[22px] border border-line-soft bg-white p-4 sm:p-6">
        <h2 className="text-[0.9375rem] font-semibold text-ink-900">راه‌های ارتباطی</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="flex h-[52px] items-center justify-between gap-3 rounded-[14px] border border-line-soft bg-cream-100/70 px-4">
              <span>
                <span className="block text-[0.6875rem] text-ink-400">شمارهٔ همراه</span>
                <span className="block text-sm text-ink-800" dir="ltr" style={{ textAlign: 'right' }}>
                  {user.phone}
                </span>
              </span>
              <Lock className="size-4 text-ink-300" strokeWidth={1.7} aria-hidden />
            </div>
            <p className="mt-1.5 ps-1 text-[0.75rem] text-ink-300">شمارهٔ همراه شناسهٔ ورود شماست و تغییر نمی‌کند.</p>
          </div>
          <Input
            label="ایمیل (اختیاری)"
            value={f.email}
            onChange={(e) => set({ email: e.target.value })}
            ltr
            type="email"
            autoComplete="email"
            error={errors.email}
            hint="برای دریافت فاکتور و خبر تخفیف‌ها."
          />
        </div>
      </section>

      {/* on phones the save bar follows the thumb only while there are unsaved changes */}
      <div className={cn('z-10 flex justify-end sm:static', dirty && 'sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))]')}>
        <Button type="submit" size="lg" loading={busy} disabled={!dirty} className={cn('w-full sm:w-auto', dirty && 'shadow-lift sm:shadow-none')}>
          ذخیرهٔ تغییرات
        </Button>
      </div>
    </form>
  );
}
