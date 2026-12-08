'use client';

import { Pencil, Plus } from 'lucide-react';
import { ModalFormButton, TextField, type Action } from '@/components/admin/form';

/** tiny create / rename dialog for single-field entities (provinces, cities…) */
export function NameModalButton({
  action,
  value,
  hidden = {},
  createLabel,
  title,
  fieldLabel,
  placeholder,
  editVariant = 'outline',
  tour,
  fieldTour,
}: {
  /** `data-tour` anchor on the trigger button */
  tour?: string;
  /** `data-tour` anchor on the name field */
  fieldTour?: string;
  action: Action;
  value?: { id: string; name: string };
  hidden?: Record<string, string>;
  createLabel: string;
  title: string;
  fieldLabel: string;
  placeholder?: string;
  editVariant?: 'outline' | 'ghost';
}) {
  return (
    <ModalFormButton
      action={action}
      tour={tour}
      {...(value
        ? { label: 'ویرایش', icon: <Pencil className="size-3.5" />, variant: editVariant, size: 'xs' as const }
        : { label: createLabel, icon: <Plus className="size-4" />, variant: 'primary' as const })}
      title={title}
      submitLabel={value ? 'ذخیره' : 'افزودن'}
      modalSize="sm"
    >
      {value && <input type="hidden" name="id" value={value.id} />}
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <TextField tour={fieldTour} name="name" label={fieldLabel} defaultValue={value?.name} placeholder={placeholder} required minLength={2} maxLength={100} data-autofocus />
    </ModalFormButton>
  );
}
