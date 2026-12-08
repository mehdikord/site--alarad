'use client';

import * as React from 'react';
import { KeyRound, Pencil, Plus } from 'lucide-react';
import { ActionForm, ModalForm, ModalFormButton, SubmitButton, TextField, Toggle, adminBtn, type Action } from '@/components/admin/form';

export interface AdminValue {
  id: number;
  name: string;
  phone: string;
  isActive: boolean;
  isMe: boolean;
}

export function AdminModalButton({ value, save, tour }: { value?: AdminValue; save: Action; tour?: string }) {
  return (
    <ModalFormButton
      action={save}
      tour={tour}
      {...(value
        ? { label: 'ویرایش', icon: <Pencil className="size-3.5" />, variant: 'outline' as const, size: 'xs' as const }
        : { label: 'مدیر جدید', icon: <Plus className="size-4" />, variant: 'primary' as const })}
      title={value ? `ویرایش «${value.name}»` : 'مدیر جدید'}
      description="ورود به پنل با شمارهٔ موبایل و رمز عبور انجام می‌شود."
      submitLabel={value ? 'ذخیرهٔ تغییرات' : 'افزودن مدیر'}
      modalSize="sm"
    >
      {value && <input type="hidden" name="id" value={value.id} />}
      <div className="grid gap-3">
        <TextField tour="admin-name" name="name" label="نام" defaultValue={value?.name} required maxLength={255} autoComplete="off" data-autofocus />
        <TextField tour="admin-phone" name="phone" label="شمارهٔ موبایل" defaultValue={value?.phone} ltr inputMode="tel" placeholder="09xxxxxxxxx" required maxLength={20} autoComplete="off" />
        <TextField
          tour="admin-password"
          name="password"
          type="password"
          label={value ? 'رمز عبور جدید' : 'رمز عبور'}
          ltr
          autoComplete="new-password"
          required={!value}
          maxLength={72}
          hint={value ? 'خالی بگذارید تا تغییر نکند؛ تغییر رمز همهٔ نشست‌های این مدیر را می‌بندد.' : 'حداقل ۸ کاراکتر، ترکیب حروف انگلیسی و عدد'}
        />
        {value?.isMe ? (
          <p className="rounded-xl bg-cream-100 px-3 py-2 text-[0.6875rem] text-ink-500">حساب خودتان همیشه فعال می‌ماند.</p>
        ) : (
          <Toggle tour="admin-active" name="isActive" label="حساب فعال" defaultChecked={value?.isActive ?? true} hint="غیرفعال کردن، مدیر را فوراً از پنل خارج می‌کند." />
        )}
      </div>
    </ModalFormButton>
  );
}

/** "change my password" dialog — also opens when the page is visited with #password */
export function MyPasswordButton({ action, signOutOthers }: { action: Action; signOutOthers: Action }) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const sync = () => {
      if (window.location.hash === '#password') setOpen(true);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const close = () => {
    setOpen(false);
    if (window.location.hash === '#password') history.replaceState(null, '', window.location.pathname + window.location.search);
  };
  return (
    <>
      <button type="button" data-tour="my-password" onClick={() => setOpen(true)} className={adminBtn('outline')}>
        <KeyRound className="size-4" />
        تغییر رمز من
      </button>
      <ModalForm
        open={open}
        onClose={close}
        action={action}
        title="تغییر رمز عبور من"
        description="پس از تغییر رمز، همهٔ نشست‌های دیگر شما بسته می‌شوند."
        submitLabel="تغییر رمز"
        size="sm"
        icon={<KeyRound className="size-4" />}
      >
        <div className="grid gap-3">
          {/* hidden username helps password managers */}
          <input type="text" autoComplete="username" className="hidden" tabIndex={-1} aria-hidden readOnly />
          <TextField tour="password-current" name="current" type="password" label="رمز فعلی" ltr autoComplete="current-password" required maxLength={72} data-autofocus />
          <TextField tour="password-next" name="next" type="password" label="رمز جدید" ltr autoComplete="new-password" required maxLength={72} hint="حداقل ۸ کاراکتر، ترکیب حروف انگلیسی و عدد" />
          <TextField tour="password-confirm" name="confirm" type="password" label="تکرار رمز جدید" ltr autoComplete="new-password" required maxLength={72} />
        </div>
      </ModalForm>
      <span data-tour="sign-out-others" className="inline-flex">
      <ActionForm
        action={signOutOthers}
        confirm={{ title: 'خروج از سایر دستگاه‌ها؟', message: 'همهٔ نشست‌های فعال شما به‌جز همین مرورگر بسته می‌شوند.', confirmLabel: 'بستن نشست‌ها' }}
        keepOpen
        className="inline"
      >
        <SubmitButton variant="ghost">خروج از سایر دستگاه‌ها</SubmitButton>
      </ActionForm>
      </span>
    </>
  );
}
