'use client';

import { Pencil, UserPlus } from 'lucide-react';
import { ModalFormButton, TextField, Toggle, type Action } from '@/components/admin/form';

export function UserModalButton({
  action,
  user,
  tour,
}: {
  action: Action;
  user?: { id: number; name: string; phone: string; email: string; isActive: boolean };
  /** `data-tour` anchor on the trigger button */
  tour?: string;
}) {
  return (
    <ModalFormButton
      action={action}
      tour={tour}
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
        <TextField tour="user-name" name="name" label="نام و نام خانوادگی" defaultValue={user?.name} maxLength={255} autoComplete="off" data-autofocus />
        <TextField tour="user-phone" name="phone" label="شمارهٔ موبایل" defaultValue={user?.phone} ltr inputMode="tel" placeholder="09xxxxxxxxx" required maxLength={20} autoComplete="off" />
        <TextField tour="user-email" name="email" type="email" label="ایمیل" defaultValue={user?.email} ltr maxLength={255} autoComplete="off" />
        <Toggle tour="user-active" name="isActive" label="حساب فعال" defaultChecked={user?.isActive ?? true} hint="کاربر غیرفعال نمی‌تواند وارد شود." />
      </div>
    </ModalFormButton>
  );
}
