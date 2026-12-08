'use client';

import * as React from 'react';
import { Pencil, Plus } from 'lucide-react';
import { ModalFormButton, SelectField, TextArea, TextField, Toggle, FormSection } from '@/components/admin/form';
import { MediaField } from '@/components/admin/media/media-picker';
import type { Action } from '@/components/admin/form';

export interface CategoryFormValue {
  id?: number;
  name: string;
  slug: string;
  parentId: number | null;
  tagline: string;
  description: string;
  accent: string;
  sortOrder: number;
  isActive: boolean;
  metaTitle: string;
  metaDescription: string;
  image: { id: number; url: string; blur?: string | null } | null;
}

export interface CategoryParentOption {
  id: number;
  parentId: number | null;
  name: string;
  depth: number;
}

const EMPTY: CategoryFormValue = {
  name: '',
  slug: '',
  parentId: null,
  tagline: '',
  description: '',
  accent: '',
  sortOrder: 0,
  isActive: true,
  metaTitle: '',
  metaDescription: '',
  image: null,
};

/** create / edit dialog for a category (opened from the categories list) */
export function CategoryModalButton({
  value,
  parentId,
  options,
  save,
  variant = 'edit',
  tour,
}: {
  value?: CategoryFormValue;
  parentId?: number | null;
  options: CategoryParentOption[];
  save: Action;
  variant?: 'create' | 'child' | 'edit';
  /** `data-tour` anchor on the trigger button */
  tour?: string;
}) {
  const v = value ?? { ...EMPTY, parentId: parentId ?? null };
  // a category can't move under itself or its descendants
  const blocked = React.useMemo(() => {
    if (!v.id) return new Set<number>();
    const out = new Set<number>([v.id]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const o of options) if (o.parentId !== null && out.has(o.parentId) && !out.has(o.id)) (out.add(o.id), (grew = true));
    }
    return out;
  }, [v.id, options]);

  return (
    <ModalFormButton
      action={save}
      tour={tour}
      size={variant === 'create' ? 'md' : 'sm'}
      variant={variant === 'create' ? 'primary' : variant === 'child' ? 'ghost' : 'outline'}
      icon={variant === 'edit' ? <Pencil className="size-3.5" /> : <Plus className={variant === 'create' ? 'size-4' : 'size-3.5'} />}
      label={variant === 'create' ? 'دستهٔ جدید' : variant === 'child' ? 'زیردسته' : 'ویرایش'}
      title={v.id ? `ویرایش «${v.name}»` : variant === 'child' ? 'زیردستهٔ جدید' : 'دستهٔ جدید'}
      description="دسته‌ها تودرتو هستند؛ محصولات زیردسته‌ها در دستهٔ والد هم نمایش داده می‌شوند."
      submitLabel={v.id ? 'ذخیرهٔ تغییرات' : 'ساخت دسته'}
      modalSize="lg"
    >
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <div className="grid gap-5 md:grid-cols-[1fr_240px]">
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField tour="category-name" name="name" label="نام دسته" defaultValue={v.name} required maxLength={255} data-autofocus />
            <TextField tour="category-slug" name="slug" label="نامک (slug)" defaultValue={v.slug} ltr maxLength={191} hint="خالی = از روی نام ساخته می‌شود · /shop/…" />
            <SelectField
              tour="category-parent"
              name="parentId"
              label="دستهٔ والد"
              defaultValue={v.parentId ?? ''}
              placeholder="— دستهٔ اصلی (بدون والد) —"
              options={options.map((p) => ({ value: p.id, label: `${'— '.repeat(p.depth)}${p.name}`, disabled: blocked.has(p.id) }))}
            />
            <TextField tour="category-tagline" name="tagline" label="شعار کوتاه" defaultValue={v.tagline} maxLength={255} />
            <TextArea tour="category-description" name="description" label="توضیحات" defaultValue={v.description} rows={3} maxLength={5000} className="sm:col-span-2" />
          </div>
          <FormSection tour="category-seo" title="سئو" description="عنوان و توضیح صفحهٔ دسته در نتایج جست‌وجو">
            <TextField name="metaTitle" label="عنوان متا" defaultValue={v.metaTitle} maxLength={255} />
            <TextArea name="metaDescription" label="توضیح متا" defaultValue={v.metaDescription} rows={2} maxLength={500} />
          </FormSection>
        </div>
        <div className="space-y-4">
          <div data-tour="category-image">
            <MediaField name="imageId" value={v.image ? { ...v.image, type: 'image' } : null} label="تصویر دسته" aspect="aspect-[4/5]" />
          </div>
          <SelectField
            tour="category-accent"
            name="accent"
            label="رنگ تأکیدی"
            defaultValue={v.accent}
            placeholder="پیش‌فرض"
            options={[
              { value: 'sage', label: 'مریم‌گلی (سبز)' },
              { value: 'blush', label: 'صورتی ملایم' },
              { value: 'cream', label: 'کرم' },
            ]}
          />
          <TextField tour="category-sort" name="sortOrder" type="number" min={0} max={100000} label="ترتیب نمایش" defaultValue={v.sortOrder} ltr />
          <Toggle tour="category-active" name="isActive" label="فعال در فروشگاه" defaultChecked={v.isActive} hint="دستهٔ غیرفعال و زیردسته‌هایش پنهان می‌شوند." />
        </div>
      </div>
    </ModalFormButton>
  );
}
