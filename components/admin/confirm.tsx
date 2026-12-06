'use client';

import * as React from 'react';
import { AlertTriangle, HelpCircle } from 'lucide-react';
import { Modal } from '@/components/admin/modal';
import { adminBtn } from '@/components/admin/styles';

export interface ConfirmOptions {
  title?: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'default';
}

type Confirm = (opts: ConfirmOptions | string) => Promise<boolean>;

const Ctx = React.createContext<Confirm | null>(null);

/** `const confirm = useConfirm(); if (await confirm('…')) …` — falls back to window.confirm outside the panel */
export function useConfirm(): Confirm {
  const ctx = React.useContext(Ctx);
  return React.useCallback<Confirm>(
    (opts) => (ctx ? ctx(opts) : Promise.resolve(window.confirm(typeof opts === 'string' ? opts : String(opts.message)))),
    [ctx],
  );
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const [open, setOpen] = React.useState(false);

  const confirm = React.useCallback<Confirm>((opts) => {
    const o = typeof opts === 'string' ? { message: opts } : opts;
    return new Promise<boolean>((resolve) => {
      setState({ ...o, resolve });
      setOpen(true);
    });
  }, []);

  const settle = (v: boolean) => {
    state?.resolve(v);
    setOpen(false);
  };

  const danger = (state?.tone ?? 'danger') === 'danger';
  return (
    <Ctx.Provider value={confirm}>
      {children}
      <Modal open={open} onClose={() => settle(false)} size="sm">
        <div className="flex flex-col items-center px-1 pt-2 text-center">
          <span className={danger ? 'flex size-12 items-center justify-center rounded-2xl bg-blush-100 text-blush-500' : 'flex size-12 items-center justify-center rounded-2xl bg-sage-100 text-sage-700'}>
            {danger ? <AlertTriangle className="size-5" strokeWidth={1.8} /> : <HelpCircle className="size-5" strokeWidth={1.8} />}
          </span>
          <h2 className="mt-4 text-[0.9375rem] font-semibold text-ink-900">{state?.title ?? 'آیا مطمئن هستید؟'}</h2>
          <div className="mt-1.5 text-[0.8125rem] leading-7 text-ink-500">{state?.message}</div>
          <div className="mt-6 grid w-full grid-cols-2 gap-2">
            <button type="button" className={adminBtn('outline')} onClick={() => settle(false)}>
              {state?.cancelLabel ?? 'انصراف'}
            </button>
            <button type="button" data-autofocus className={adminBtn(danger ? 'danger-solid' : 'primary')} onClick={() => settle(true)}>
              {state?.confirmLabel ?? (danger ? 'بله، انجام شود' : 'تأیید')}
            </button>
          </div>
        </div>
      </Modal>
    </Ctx.Provider>
  );
}
