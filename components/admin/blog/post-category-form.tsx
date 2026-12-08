'use client';

import { Pencil, Plus } from 'lucide-react';
import { FormSection, ModalFormButton, TextArea, TextField, Toggle, type Action } from '@/components/admin/form';

export interface PostCategoryValue {
  id: number;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  metaTitle: string;
  metaDescription: string;
}

export function PostCategoryModalButton({ value, save, tour }: { value?: PostCategoryValue; save: Action; tour?: string }) {
  return (
    <ModalFormButton
      action={save}
      tour={tour}
      {...(value
        ? { label: 'ویرایش', icon: <Pencil className="size-3.5" />, variant: 'outline' as const, size: 'xs' as const }
        : { label: 'دستهٔ جدید', icon: <Plus className="size-4" />, variant: 'primary' as const })}
      title={value ? `ویرایش «${value.name}»` : 'دستهٔ جدید وبلاگ'}
      submitLabel={value ? 'ذخیره' : 'ساخت دسته'}
      modalSize="md"
      footerStart={<Toggle tour="blog-cat-active" name="isActive" label="فعال" defaultChecked={value?.isActive ?? true} />}
    >
      {value && <input type="hidden" name="id" value={value.id} />}
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField tour="blog-cat-name" name="name" label="نام دسته" defaultValue={value?.name} required maxLength={255} placeholder="راهنمای خرید" data-autofocus />
          <TextField tour="blog-cat-slug" name="slug" label="نامک" defaultValue={value?.slug} maxLength={191} hint="خالی = از روی نام · /blog/category/…" />
          <TextArea tour="blog-cat-desc" name="description" label="توضیحات" defaultValue={value?.description} rows={2} maxLength={1000} className="sm:col-span-2" />
          <TextField tour="blog-cat-order" name="sortOrder" type="number" min={0} max={100000} label="ترتیب" defaultValue={value?.sortOrder ?? 0} ltr />
        </div>
        <FormSection tour="blog-cat-seo" title="سئو">
          <TextField name="metaTitle" label="عنوان متا" defaultValue={value?.metaTitle} maxLength={255} />
          <TextArea name="metaDescription" label="توضیح متا" defaultValue={value?.metaDescription} rows={2} maxLength={500} />
        </FormSection>
      </div>
    </ModalFormButton>
  );
}
