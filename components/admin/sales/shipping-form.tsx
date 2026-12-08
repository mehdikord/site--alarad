'use client';

import * as React from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import { FormSection, ModalFormButton, TextArea, TextField, Toggle, type Action } from '@/components/admin/form';
import { adminInput } from '@/components/admin/styles';
import { cn } from '@/lib/utils';

export interface ShippingValues {
  id?: number;
  code: string;
  title: string;
  description: string;
  cost: number | '';
  freeShippingThreshold: number | '';
  eta: string;
  supportsCod: boolean;
  isActive: boolean;
  sortOrder: number;
  provinces: number[];
}

const EMPTY: ShippingValues = {
  code: '',
  title: '',
  description: '',
  cost: '',
  freeShippingThreshold: '',
  eta: '',
  supportsCod: false,
  isActive: true,
  sortOrder: 0,
  provinces: [],
};

export function ShippingModalButton({
  values,
  save,
  provinces,
  tour,
}: {
  values?: ShippingValues;
  save: Action;
  provinces: { id: number; name: string }[];
  /** `data-tour` anchor on the trigger button */
  tour?: string;
}) {
  const v = values ?? EMPTY;
  return (
    <ModalFormButton
      action={save}
      tour={tour}
      {...(values
        ? { label: 'ویرایش', icon: <Pencil className="size-3.5" />, variant: 'outline' as const, size: 'xs' as const }
        : { label: 'روش جدید', icon: <Plus className="size-4" />, variant: 'primary' as const })}
      title={values ? `ویرایش «${values.title}»` : 'روش ارسال جدید'}
      description="هزینه، آستانهٔ ارسال رایگان، زمان تحویل و استان‌های تحت پوشش"
      submitLabel={values ? 'ذخیرهٔ تغییرات' : 'ساخت روش'}
      modalSize="lg"
      footerStart={<Toggle tour="shipping-active" name="isActive" label="فعال" defaultChecked={v.isActive} />}
    >
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField tour="shipping-title" name="title" label="عنوان" defaultValue={v.title} required maxLength={255} placeholder="پست پیشتاز" data-autofocus />
          <TextField tour="shipping-code" name="code" label="کد سیستمی" defaultValue={v.code} ltr required maxLength={50} placeholder="standard" hint="حروف کوچک انگلیسی، عدد، - و _" />
          <TextField tour="shipping-cost" name="cost" label="هزینهٔ ارسال (تومان)" defaultValue={v.cost} inputMode="numeric" ltr required hint="۰ = رایگان" />
          <TextField tour="shipping-free" name="freeShippingThreshold" label="رایگان از مبلغ (تومان)" defaultValue={v.freeShippingThreshold} inputMode="numeric" ltr hint="خالی = هیچ‌وقت رایگان نیست" />
          <TextField tour="shipping-eta" name="eta" label="زمان تحویل" defaultValue={v.eta} maxLength={100} placeholder="۲ تا ۴ روز کاری" />
          <TextField tour="shipping-sort" name="sortOrder" label="ترتیب نمایش" type="number" min={0} max={100000} defaultValue={v.sortOrder} ltr />
          <TextArea tour="shipping-description" name="description" label="توضیح" defaultValue={v.description} rows={2} maxLength={1000} className="sm:col-span-2" />
          <Toggle tour="shipping-cod" name="supportsCod" label="امکان پرداخت در محل" defaultChecked={v.supportsCod} className="sm:col-span-2" />
        </div>
        <ProvincePicker provinces={provinces} initial={v.provinces} />
      </div>
    </ModalFormButton>
  );
}

function ProvincePicker({ provinces, initial }: { provinces: { id: number; name: string }[]; initial: number[] }) {
  const [selected, setSelected] = React.useState(() => new Set(initial));
  const [q, setQ] = React.useState('');
  const shown = q ? provinces.filter((p) => p.name.includes(q.trim())) : provinces;
  const toggle = (id: number) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return (
    <FormSection
      tour="shipping-provinces"
      title="استان‌های تحت پوشش"
      description={selected.size === 0 ? 'هیچ استانی انتخاب نشده؛ این روش برای سراسر کشور فعال است.' : `${new Intl.NumberFormat('fa-IR').format(selected.size)} استان انتخاب شده`}
    >
      {[...selected].map((id) => (
        <input key={id} type="hidden" name="provinces" value={id} />
      ))}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-300" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجوی استان…" className={cn(adminInput, 'h-9 ps-8')} aria-label="جست‌وجوی استان" />
        </div>
        {selected.size > 0 && (
          <button type="button" onClick={() => setSelected(new Set())} className="text-[0.6875rem] text-ink-400 hover:text-blush-500">
            پاک کردن انتخاب
          </button>
        )}
      </div>
      <div className="admin-scroll-light grid max-h-56 grid-cols-2 gap-1 overflow-y-auto rounded-xl border border-line-soft bg-cream-50 p-2 sm:grid-cols-3">
        {shown.map((p) => {
          const on = selected.has(p.id);
          return (
            <button
              type="button"
              key={p.id}
              onClick={() => toggle(p.id)}
              aria-pressed={on}
              className={cn(
                'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-[0.75rem] transition-colors',
                on ? 'bg-sage-600 text-white' : 'text-ink-700 hover:bg-white',
              )}
            >
              <span className={cn('size-1.5 shrink-0 rounded-full', on ? 'bg-white' : 'bg-ink-200')} />
              {p.name}
            </button>
          );
        })}
        {shown.length === 0 && <p className="col-span-full py-4 text-center text-[0.75rem] text-ink-400">استانی پیدا نشد.</p>}
      </div>
    </FormSection>
  );
}
