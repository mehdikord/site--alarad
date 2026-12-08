'use client';

import * as React from 'react';
import Link from 'next/link';
import { Pencil, Plus } from 'lucide-react';
import { FormSection, ModalFormButton, SelectField, TextField, Toggle, type Action } from '@/components/admin/form';
import { DateField } from '@/components/admin/date-picker';

export interface CouponValues {
  id?: number;
  code: string;
  title: string;
  type: 'percent' | 'fixed';
  value: number | '';
  maxDiscount: number | '';
  minOrderAmount: number | '';
  usageLimit: number | '';
  perUserLimit: number | '';
  /** ISO instant or '' */
  startsAt: string;
  /** ISO instant or '' */
  expiresAt: string;
  isActive: boolean;
}

export interface CouponUsageRow {
  id: string;
  orderId: string;
  orderCode: string;
  customer: string;
  amount: string;
  at: string;
}

const EMPTY: CouponValues = {
  code: '',
  title: '',
  type: 'percent',
  value: '',
  maxDiscount: '',
  minOrderAmount: '',
  usageLimit: '',
  perUserLimit: '',
  startsAt: '',
  expiresAt: '',
  isActive: true,
};

export function CouponModalButton({ values, save, usages, tour }: { values?: CouponValues; save: Action; usages?: CouponUsageRow[]; tour?: string }) {
  const v = values ?? EMPTY;
  const [type, setType] = React.useState(v.type);
  const [startsAt, setStartsAt] = React.useState(v.startsAt);
  const [expiresAt, setExpiresAt] = React.useState(v.expiresAt);
  return (
    <ModalFormButton
      action={save}
      tour={tour}
      {...(values
        ? { label: 'ویرایش', icon: <Pencil className="size-3.5" />, variant: 'outline' as const, size: 'xs' as const }
        : { label: 'کد جدید', icon: <Plus className="size-4" />, variant: 'primary' as const })}
      title={values ? `ویرایش کد ${values.code}` : 'کد تخفیف جدید'}
      description="تخفیف درصدی یا مبلغ ثابت، با محدودیت زمان، مبلغ سفارش و تعداد استفاده."
      submitLabel={values ? 'ذخیرهٔ تغییرات' : 'ساخت کد'}
      modalSize="lg"
      footerStart={<Toggle tour="coupon-active" name="isActive" label="فعال" defaultChecked={v.isActive} />}
    >
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            tour="coupon-code"
            name="code"
            label="کد"
            defaultValue={v.code}
            ltr
            required
            maxLength={50}
            placeholder="SUMMER20"
            className="[&_input]:font-mono [&_input]:uppercase"
            hint="حروف انگلیسی، عدد، - و _"
            data-autofocus
          />
          <TextField tour="coupon-title" name="title" label="عنوان" defaultValue={v.title} required maxLength={255} placeholder="۲۰٪ تخفیف تابستانه" />
        </div>

        <FormSection tour="coupon-value" title="مقدار تخفیف">
          <div className="grid gap-3 sm:grid-cols-3">
            <SelectField
              name="type"
              label="نوع"
              value={type}
              onChange={(e) => setType(e.target.value === 'fixed' ? 'fixed' : 'percent')}
              options={[
                { value: 'percent', label: 'درصدی' },
                { value: 'fixed', label: 'مبلغ ثابت' },
              ]}
            />
            <TextField
              name="value"
              label={type === 'percent' ? 'درصد' : 'مبلغ (تومان)'}
              defaultValue={v.value}
              inputMode="numeric"
              ltr
              required
              aside={type === 'percent' ? '۱ تا ۱۰۰' : undefined}
            />
            <TextField
              name="maxDiscount"
              label="سقف تخفیف (تومان)"
              defaultValue={v.maxDiscount}
              inputMode="numeric"
              ltr
              disabled={type === 'fixed'}
              hint={type === 'fixed' ? 'فقط برای تخفیف درصدی' : 'خالی = بدون سقف'}
            />
          </div>
        </FormSection>

        <FormSection tour="coupon-limits" title="شرایط و محدودیت‌ها">
          <div className="grid gap-3 sm:grid-cols-3">
            <TextField name="minOrderAmount" label="حداقل مبلغ سفارش" defaultValue={v.minOrderAmount} inputMode="numeric" ltr hint="تومان؛ خالی = بدون حداقل" />
            <TextField name="usageLimit" label="سقف کل استفاده" defaultValue={v.usageLimit} inputMode="numeric" ltr hint="خالی = نامحدود" />
            <TextField name="perUserLimit" label="سقف هر مشتری" defaultValue={v.perUserLimit} inputMode="numeric" ltr hint="خالی = نامحدود" />
          </div>
        </FormSection>

        <FormSection tour="coupon-dates" title="بازهٔ اعتبار" description="خالی بگذارید تا کد از همین حالا و بدون انقضا معتبر باشد.">
          <div className="grid gap-3 sm:grid-cols-2">
            <DateField name="startsAt" mode="datetime" label="شروع" value={startsAt} onChange={setStartsAt} max={expiresAt || undefined} placeholder="از همین حالا" />
            <DateField
              name="expiresAt"
              mode="datetime"
              label="پایان"
              value={expiresAt}
              onChange={setExpiresAt}
              min={startsAt || undefined}
              defaultTime={{ h: 23, mi: 59 }}
              placeholder="بدون انقضا"
            />
          </div>
        </FormSection>

        {usages && usages.length > 0 && (
          <FormSection title="آخرین استفاده‌ها">
            <ul className="divide-y divide-line-soft rounded-xl border border-line-soft">
              {usages.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-2 px-3 py-2 text-[0.75rem]">
                  <div>
                    <Link href={`/admins/orders/${u.orderId}`} className="font-mono text-ink-900 hover:text-sage-700" dir="ltr">
                      {u.orderCode}
                    </Link>
                    <p className="text-[0.625rem] text-ink-400">
                      {u.customer} · {u.at}
                    </p>
                  </div>
                  <span className="text-sage-700">− {u.amount}</span>
                </li>
              ))}
            </ul>
          </FormSection>
        )}
      </div>
    </ModalFormButton>
  );
}
