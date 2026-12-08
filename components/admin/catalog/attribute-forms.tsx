'use client';

import * as React from 'react';
import { Pencil, Plus } from 'lucide-react';
import { ModalFormButton, TextField, type Action } from '@/components/admin/form';
import { adminInput } from '@/components/admin/styles';
import { cn } from '@/lib/utils';

type Variant = 'create' | 'edit';

function trigger(variant: Variant, createLabel: string) {
  return variant === 'create'
    ? { label: createLabel, icon: <Plus className="size-4" />, variant: 'primary' as const, size: 'md' as const }
    : { label: 'ویرایش', icon: <Pencil className="size-3.5" />, variant: 'outline' as const, size: 'xs' as const };
}

/* ── colour ── */
export interface ColorValue {
  id: number;
  key: string;
  name: string;
  hex: string;
  swatch: string;
  sortOrder: number;
}

export function ColorModalButton({ value, save, tour }: { value?: ColorValue; save: Action; tour?: string }) {
  const [hex, setHex] = React.useState(value?.hex ?? '#E3D5C3');
  const [swatch, setSwatch] = React.useState(value?.swatch ?? '');
  const valid = /^#[0-9a-fA-F]{6}$/.test(hex);
  return (
    <ModalFormButton
      {...trigger(value ? 'edit' : 'create', 'رنگ جدید')}
      action={save}
      tour={tour}
      title={value ? `ویرایش رنگ «${value.name}»` : 'رنگ جدید'}
      description="کلید لاتین در نشانی فیلترهای فروشگاه استفاده می‌شود (مثلاً ?color=cream)."
      submitLabel={value ? 'ذخیره' : 'افزودن رنگ'}
      modalSize="md"
    >
      {value && <input type="hidden" name="id" value={value.id} />}
      <div data-tour="color-preview" className="mb-5 flex items-center gap-4 rounded-2xl bg-cream-100 p-4">
        <span
          className="size-14 shrink-0 rounded-full border-2 border-white shadow-[0_2px_8px_rgba(58,50,44,.18)]"
          style={{ backgroundColor: valid ? hex : undefined, backgroundImage: swatch.includes('gradient(') ? swatch : undefined }}
          aria-hidden
        />
        <p className="text-[0.75rem] leading-6 text-ink-500">پیش‌نمایش نمونه‌رنگ همان‌طور که روی کارت محصول نمایش داده می‌شود.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField tour="color-name" name="name" label="نام رنگ" defaultValue={value?.name} placeholder="کرم" required maxLength={100} data-autofocus />
        <TextField tour="color-key" name="key" label="کلید لاتین" defaultValue={value?.key} placeholder="cream" ltr required maxLength={50} />
        <div data-tour="color-hex">
          <label className="mb-1.5 block text-[0.75rem] font-medium text-ink-700">کد رنگ</label>
          <div className="flex gap-2">
            <input
              type="color"
              value={valid ? hex : '#000000'}
              onChange={(e) => setHex(e.target.value.toUpperCase())}
              className="h-10 w-12 shrink-0 cursor-pointer rounded-xl border border-line bg-white p-1"
              aria-label="انتخاب رنگ"
            />
            <HexInput value={hex} onChange={setHex} />
          </div>
        </div>
        <TextField tour="color-sort" name="sortOrder" type="number" min={0} max={100000} label="ترتیب" defaultValue={value?.sortOrder ?? 0} ltr />
        <TextField
          tour="color-swatch"
          name="swatch"
          label="گرادیان (اختیاری)"
          value={swatch}
          onChange={(e) => setSwatch(e.target.value)}
          placeholder="linear-gradient(135deg, #E3D5C3, #B9A58C)"
          ltr
          maxLength={300}
          className="sm:col-span-2"
          hint="برای رنگ‌های چندتایی یا طرح‌دار؛ فقط linear / radial / conic gradient."
        />
      </div>
    </ModalFormButton>
  );
}

function HexInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      name="hex"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      dir="ltr"
      maxLength={9}
      aria-label="کد هگز"
      className={cn(adminInput, 'text-left font-mono')}
    />
  );
}

/* ── size ── */
export interface SizeValue {
  id: number;
  sizeGroup: string;
  key: string;
  label: string;
  note: string;
  sortOrder: number;
}

export function SizeModalButton({ value, save, groups, defaultGroup, tour }: { value?: SizeValue; save: Action; groups: string[]; defaultGroup?: string; tour?: string }) {
  const listId = React.useId();
  return (
    <ModalFormButton
      {...trigger(value ? 'edit' : 'create', 'سایز جدید')}
      action={save}
      tour={tour}
      title={value ? `ویرایش سایز «${value.label}»` : 'سایز جدید'}
      description="هر محصول از یک گروه سایز استفاده می‌کند؛ سایزها در هر گروه با «ترتیب» مرتب می‌شوند."
      submitLabel={value ? 'ذخیره' : 'افزودن سایز'}
      modalSize="md"
    >
      {value && <input type="hidden" name="id" value={value.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          tour="size-group"
          name="sizeGroup"
          label="گروه سایز"
          defaultValue={value?.sizeGroup ?? defaultGroup}
          placeholder="tights"
          ltr
          required
          maxLength={50}
          list={listId}
          hint="گروه موجود را انتخاب یا گروه تازه‌ای بنویسید."
        />
        <datalist id={listId}>
          {groups.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
        <TextField tour="size-key" name="key" label="کلید لاتین" defaultValue={value?.key} placeholder="m" ltr required maxLength={50} data-autofocus />
        <TextField tour="size-label" name="label" label="برچسب نمایشی" defaultValue={value?.label} placeholder="M" required maxLength={50} />
        <TextField tour="size-sort" name="sortOrder" type="number" min={0} max={100000} label="ترتیب" defaultValue={value?.sortOrder ?? 0} ltr />
        <TextField tour="size-note" name="note" label="راهنمای سایز" defaultValue={value?.note} placeholder="قد ۱۶۰ تا ۱۷۰ سانتی‌متر" maxLength={255} className="sm:col-span-2" />
      </div>
    </ModalFormButton>
  );
}

/* ── tag ── */
export interface TagValue {
  id: number;
  name: string;
  slug: string;
}

export function TagModalButton({ value, save, tour }: { value?: TagValue; save: Action; tour?: string }) {
  return (
    <ModalFormButton
      {...trigger(value ? 'edit' : 'create', 'برچسب جدید')}
      action={save}
      tour={tour}
      title={value ? `ویرایش برچسب «${value.name}»` : 'برچسب جدید'}
      description="برچسب‌ها برای فیلترهای ویژهٔ فروشگاه (تازه‌ها، پرفروش‌ها، هدیه…) استفاده می‌شوند."
      submitLabel={value ? 'ذخیره' : 'افزودن برچسب'}
      modalSize="sm"
    >
      {value && <input type="hidden" name="id" value={value.id} />}
      <div className="grid gap-3">
        <TextField tour="tag-name" name="name" label="نام برچسب" defaultValue={value?.name} placeholder="هدیه" required maxLength={100} data-autofocus />
        <TextField tour="tag-slug" name="slug" label="نامک" defaultValue={value?.slug} placeholder="gift" ltr maxLength={120} hint="خالی = از روی نام ساخته می‌شود." />
      </div>
    </ModalFormButton>
  );
}
