'use client';

import { Pencil, UserPlus } from 'lucide-react';
import { ModalFormButton, TextField, Toggle, type Action } from '@/components/admin/form';

export function UserModalButton({ action, user }: { action: Action; user?: { id: number; name: string; phone: string; email: string; isActive: boolean } }) {
  return (
    <ModalFormButton
      action={action}
      {...(user
        ? { label: 'ویرایش اطلاعات', icon: <Pencil className="size-3.5" />, variant: 'outline' as const }
        : { label: 'کاربر جدید', icon: <UserPlus className="size-4" strokeWidth={1.8} />, variant: 'primary' as const })}
      title={user ? 'ویرایش اطلاعات کاربر' : 'کاربر جدید'}
      description="کاربر با همین شمارهٔ موبایل می‌تواند با کد پیامکی وارد فروشگاه شود."
      submitLabel={user ? 'ذخیره' : 'ساخت کاربر'}
      modalSize="sm"
    >
      {user && <input type="hidden" name="id" value={user.id} />}
      <div className="grid gap-3">
        <TextField name="name" label="نام و نام خانوادگی" defaultValue={user?.name} maxLength={255} autoComplete="off" data-autofocus />
        <TextField name="phone" label="شمارهٔ موبایل" defaultValue={user?.phone} ltr inputMode="tel" placeholder="09xxxxxxxxx" required maxLength={20} autoComplete="off" />
        <TextField name="email" type="email" label="ایمیل" defaultValue={user?.email} ltr maxLength={255} autoComplete="off" />
        <Toggle name="isActive" label="حساب فعال" defaultChecked={user?.isActive ?? true} hint="کاربر غیرفعال نمی‌تواند وارد شود." />
      </div>
    </ModalFormButton>
  );
}
