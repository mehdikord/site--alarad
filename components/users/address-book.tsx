'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, PencilLine, Plus, Star, Trash2 } from 'lucide-react';
import { api, useUi } from '@/lib/store';
import type { AddressDTO } from '@/lib/services/addresses';
import type { User } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { EmptyState, Sheet } from '@/components/ui/misc';
import { AddressForm } from '@/components/users/address-form';

type Option = { id: number; name: string };

function useIsDesktop() {
  const [desktop, setDesktop] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setDesktop(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return desktop;
}

export function AddressBook({ initial, provinces, user }: { initial: AddressDTO[]; provinces: Option[]; user: User }) {
  const router = useRouter();
  const notify = useUi((s) => s.notify);
  const desktop = useIsDesktop();
  const [list, setList] = React.useState(initial);
  const [editing, setEditing] = React.useState<AddressDTO | 'new' | null>(null);
  const [busyId, setBusyId] = React.useState<number | null>(null);

  const act = async (a: AddressDTO, method: 'PATCH' | 'DELETE') => {
    if (method === 'DELETE' && !window.confirm(`نشانی «${a.title || a.address.slice(0, 24)}» حذف شود؟`)) return;
    setBusyId(a.id);
    const r = await api<{ addresses: AddressDTO[] }>(`/api/account/addresses/${a.id}`, {}, method);
    setBusyId(null);
    if (r.ok) {
      setList(r.addresses);
      router.refresh();
    }
    notify(r.message ?? '', r.ok ? 'success' : 'error');
  };

  const saved = (next: AddressDTO[], message: string) => {
    setList(next);
    setEditing(null);
    notify(message, 'success');
    router.refresh();
  };

  return (
    <>
      {list.length === 0 ? (
        <div className="rounded-[22px] border border-line-soft bg-white">
          <EmptyState
            variant="box"
            compact
            title="هنوز نشانی ذخیره نکرده‌اید"
            description="نشانی را یک بار ذخیره کنید؛ هنگام ثبت سفارش فقط انتخابش می‌کنید."
            action={
              <Button size="md" onClick={() => setEditing('new')}>
                <Plus className="size-4" strokeWidth={2} />
                افزودن نشانی
              </Button>
            }
          />
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {list.map((a) => (
              <motion.li
                key={a.id}
                layout
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                className={cn(
                  'flex flex-col rounded-[22px] border bg-white p-4 sm:p-5',
                  a.isDefault ? 'border-sage-300 shadow-[0_0_0_3px_rgba(168,181,162,.14)]' : 'border-line-soft',
                )}
              >
                <div className="flex items-start gap-3">
                  <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full', a.isDefault ? 'bg-sage-500 text-white' : 'bg-cream-100 text-sage-700')}>
                    <MapPin className="size-4" strokeWidth={1.7} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-[0.9375rem] font-medium text-ink-900">
                      {a.title || `${a.provinceName}، ${a.cityName}`}
                      {a.isDefault && <span className="rounded-full bg-sage-100 px-2 py-0.5 text-[0.625rem] font-normal text-sage-700">پیش‌فرض</span>}
                    </p>
                    <p className="mt-0.5 text-[0.75rem] text-ink-400">
                      {a.provinceName}، {a.cityName}
                    </p>
                  </div>
                </div>

                <p className="mt-3 flex-1 text-[0.8125rem] leading-[1.95] text-ink-700">
                  {a.address}
                  {a.unit ? `، ${a.unit}` : ''}
                </p>

                <dl className="mt-3 grid grid-cols-2 gap-2 rounded-[16px] bg-cream-100/70 px-3.5 py-2.5 text-[0.6875rem]">
                  <div>
                    <dt className="text-ink-400">کد پستی</dt>
                    <dd className="mt-0.5 font-medium text-ink-800" dir="ltr" style={{ textAlign: 'right' }}>
                      {a.postalCode}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-ink-400">گیرنده</dt>
                    <dd className="mt-0.5 truncate font-medium text-ink-800">{a.receiverName}</dd>
                  </div>
                </dl>

                <div className="mt-3 flex items-center gap-1 border-t border-line-soft pt-3">
                  <button
                    onClick={() => setEditing(a)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[0.75rem] text-ink-600 transition-colors hover:bg-cream-200"
                  >
                    <PencilLine className="size-3.5" strokeWidth={1.8} />
                    ویرایش
                  </button>
                  {!a.isDefault && (
                    <button
                      onClick={() => act(a, 'PATCH')}
                      disabled={busyId === a.id}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[0.75rem] text-sage-700 transition-colors hover:bg-sage-50 disabled:opacity-50"
                    >
                      <Star className="size-3.5" strokeWidth={1.8} />
                      پیش‌فرض شود
                    </button>
                  )}
                  <button
                    onClick={() => act(a, 'DELETE')}
                    disabled={busyId === a.id}
                    aria-label="حذف نشانی"
                    className="ms-auto flex size-8 items-center justify-center rounded-full text-ink-300 transition-colors hover:bg-blush-100 hover:text-blush-500 disabled:opacity-50"
                  >
                    <Trash2 className="size-4" strokeWidth={1.7} />
                  </button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
          <li>
            <button
              onClick={() => setEditing('new')}
              className="flex size-full min-h-40 flex-col items-center justify-center gap-2 rounded-[22px] border border-dashed border-line bg-transparent p-5 text-[0.8125rem] text-ink-500 transition-colors hover:border-sage-400 hover:bg-white hover:text-ink-900"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-cream-200 text-ink-700">
                <Plus className="size-4" strokeWidth={2} />
              </span>
              افزودن نشانی تازه
            </button>
          </li>
        </ul>
      )}

      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        side={desktop ? 'end' : 'bottom'}
        title={editing === 'new' ? 'نشانی تازه' : 'ویرایش نشانی'}
        className={desktop ? 'w-[min(480px,92vw)]' : undefined}
      >
        {editing !== null && (
          <AddressForm
            key={editing === 'new' ? 'new' : editing.id}
            address={editing === 'new' ? null : editing}
            provinces={provinces}
            user={user}
            makeDefaultHint={list.length === 0}
            onSaved={saved}
            onCancel={() => setEditing(null)}
          />
        )}
      </Sheet>
    </>
  );
}
