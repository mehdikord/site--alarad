'use client';

import * as React from 'react';
import { api } from '@/lib/store';
import type { AddressDTO } from '@/lib/services/addresses';
import type { User } from '@/lib/types';
import { isValidIranPhone, isValidPostal, normalizePhone, toLatinDigits } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox, Input, Select, Textarea } from '@/components/ui/field';

type Option = { id: number; name: string };
type Errors = Partial<Record<'title' | 'fullName' | 'phone' | 'provinceId' | 'cityId' | 'postalCode' | 'line1', string>>;

const TITLES = ['خانه', 'محل کار'];

export function AddressForm({
  address,
  provinces,
  user,
  makeDefaultHint,
  onSaved,
  onCancel,
}: {
  address: AddressDTO | null;
  provinces: Option[];
  user: User;
  makeDefaultHint?: boolean;
  onSaved: (list: AddressDTO[], message: string) => void;
  onCancel: () => void;
}) {
  const isMe = !address || (address.receiverName === user.name && normalizePhone(address.receiverPhone) === normalizePhone(user.phone));
  const [f, setF] = React.useState({
    title: address?.title ?? '',
    provinceId: address ? String(address.provinceId) : '',
    cityId: address ? String(address.cityId) : '',
    line1: address?.address ?? '',
    line2: address?.unit ?? '',
    postalCode: address?.postalCode ?? '',
    fullName: address?.receiverName ?? user.name,
    phone: address?.receiverPhone ?? user.phone,
  });
  const [receiverIsMe, setReceiverIsMe] = React.useState(isMe && !!user.name);
  const [isDefault, setIsDefault] = React.useState(address?.isDefault ?? false);
  const [cities, setCities] = React.useState<Option[]>([]);
  const [loadingCities, setLoadingCities] = React.useState(false);
  const [errors, setErrors] = React.useState<Errors>({});
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!f.provinceId) {
      setCities([]);
      return;
    }
    let alive = true;
    setLoadingCities(true);
    void api<{ cities: Option[] }>(`/api/geo/cities?province=${f.provinceId}`).then((r) => {
      if (!alive) return;
      setLoadingCities(false);
      setCities(r.ok ? r.cities : []);
    });
    return () => {
      alive = false;
    };
  }, [f.provinceId]);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((s) => ({ ...s, [k]: v }));
    if (errors[k as keyof Errors]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullName = receiverIsMe ? user.name : f.fullName;
    const phone = receiverIsMe ? user.phone : f.phone;
    const er: Errors = {};
    if (!f.provinceId) er.provinceId = 'استان را انتخاب کنید.';
    if (!f.cityId) er.cityId = 'شهر را انتخاب کنید.';
    if (f.line1.trim().length < 10) er.line1 = 'نشانی را کامل‌تر بنویسید: خیابان، کوچه، پلاک.';
    if (!isValidPostal(f.postalCode)) er.postalCode = 'کد پستی ۱۰ رقم است و خط تیره ندارد.';
    if (fullName.trim().length < 3) er.fullName = 'نام و نام خانوادگی گیرنده را کامل وارد کنید.';
    if (!isValidIranPhone(phone)) er.phone = 'شمارهٔ همراه گیرنده درست نیست.';
    if (receiverIsMe && (er.fullName || er.phone)) {
      setReceiverIsMe(false); // reveal the fields so the customer can fix them
    }
    setErrors(er);
    if (Object.values(er).some(Boolean)) return;

    setBusy(true);
    const body = {
      title: f.title,
      fullName,
      phone: normalizePhone(phone),
      provinceId: Number(f.provinceId),
      cityId: Number(f.cityId),
      postalCode: toLatinDigits(f.postalCode).replace(/\D/g, ''),
      line1: f.line1,
      line2: f.line2,
      isDefault,
    };
    const r = address
      ? await api<{ addresses: AddressDTO[]; errors?: Errors }>(`/api/account/addresses/${address.id}`, body, 'PUT')
      : await api<{ addresses: AddressDTO[]; errors?: Errors }>('/api/account/addresses', body);
    setBusy(false);
    if (!r.ok) {
      setErrors(r.errors ?? { line1: r.message });
      return;
    }
    onSaved(r.addresses, address ? 'نشانی به‌روز شد.' : 'نشانی ذخیره شد.');
  };

  return (
    <form onSubmit={submit} noValidate className="flex min-h-full flex-col">
      <div className="flex-1 space-y-4 px-5 py-5">
        {/* label */}
        <div>
          <p className="mb-2 text-[0.75rem] text-ink-500">عنوان نشانی (اختیاری)</p>
          <div className="flex flex-wrap gap-2">
            {TITLES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={f.title === t}
                onClick={() => set('title', f.title === t ? '' : t)}
                className={cn(
                  'h-9 rounded-full px-4 text-[0.8125rem] transition-colors',
                  f.title === t ? 'bg-ink-900 text-cream-50' : 'bg-white text-ink-600 ring-1 ring-line hover:ring-sage-400',
                )}
              >
                {t}
              </button>
            ))}
            <input
              value={TITLES.includes(f.title) ? '' : f.title}
              onChange={(e) => set('title', e.target.value.slice(0, 100))}
              placeholder="عنوان دیگر…"
              aria-label="عنوان دلخواه"
              className="h-9 w-32 rounded-full bg-white px-4 text-[0.8125rem] outline-none ring-1 ring-line transition-shadow placeholder:text-ink-300 focus:ring-sage-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="استان"
            value={f.provinceId}
            onChange={(e) => {
              set('provinceId', e.target.value);
              set('cityId', '');
            }}
            options={provinces.map((p) => ({ value: String(p.id), label: p.name }))}
            error={errors.provinceId}
          />
          <Select
            label={loadingCities ? 'شهر (در حال بارگذاری)' : 'شهر'}
            value={f.cityId}
            onChange={(e) => set('cityId', e.target.value)}
            options={
              cities.length
                ? cities.map((c) => ({ value: String(c.id), label: c.name }))
                : address && String(address.provinceId) === f.provinceId
                  ? [{ value: String(address.cityId), label: address.cityName }]
                  : []
            }
            disabled={!f.provinceId}
            error={errors.cityId}
          />
        </div>

        <Textarea label="نشانی کامل (خیابان، کوچه، پلاک)" value={f.line1} onChange={(e) => set('line1', e.target.value.slice(0, 500))} error={errors.line1} rows={3} />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="کد پستی ۱۰ رقمی"
            value={f.postalCode}
            onChange={(e) => set('postalCode', toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 10))}
            ltr
            inputMode="numeric"
            autoComplete="postal-code"
            error={errors.postalCode}
          />
          <Input label="واحد / طبقه (اختیاری)" value={f.line2} onChange={(e) => set('line2', e.target.value.slice(0, 255))} />
        </div>

        <div className="rounded-[16px] bg-cream-100/80 p-4">
          <Checkbox checked={receiverIsMe} onChange={setReceiverIsMe}>
            گیرنده خودم هستم
            {receiverIsMe && user.name && (
              <span className="block text-[0.75rem] text-ink-400">
                {user.name}، <span dir="ltr">{user.phone}</span>
              </span>
            )}
          </Checkbox>
          {!receiverIsMe && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Input label="نام و نام خانوادگی گیرنده" value={f.fullName} onChange={(e) => set('fullName', e.target.value)} autoComplete="name" error={errors.fullName} />
              <Input label="شمارهٔ همراه گیرنده" value={f.phone} onChange={(e) => set('phone', e.target.value)} ltr type="tel" inputMode="tel" error={errors.phone} />
            </div>
          )}
        </div>

        {!address?.isDefault && !makeDefaultHint && (
          <Checkbox checked={isDefault} onChange={setIsDefault}>
            نشانی پیش‌فرض برای سفارش‌های بعدی
          </Checkbox>
        )}
      </div>

      <div className="sticky bottom-0 flex gap-2 border-t border-line-soft bg-cream-50 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button type="submit" size="lg" className="flex-1" loading={busy}>
          {address ? 'ذخیرهٔ تغییرات' : 'ذخیرهٔ نشانی'}
        </Button>
        <Button type="button" size="lg" variant="ghost" onClick={onCancel}>
          انصراف
        </Button>
      </div>
    </form>
  );
}
