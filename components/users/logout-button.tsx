'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { useAuth, useUi } from '@/lib/store';
import { cn } from '@/lib/utils';

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const logout = useAuth((s) => s.logout);
  const notify = useUi((s) => s.notify);
  const [busy, setBusy] = React.useState(false);

  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await logout();
        notify('از حساب خارج شدید.');
        router.replace('/');
        router.refresh();
      }}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[0.875rem] text-ink-400 transition-colors hover:bg-blush-100/70 hover:text-blush-500 disabled:opacity-50',
        className,
      )}
    >
      <LogOut className="size-[1.05rem]" strokeWidth={1.7} />
      خروج از حساب
    </button>
  );
}
