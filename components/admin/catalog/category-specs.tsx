'use client';

import * as React from 'react';
import Link from 'next/link';
import { ListChecks, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ModalFormButton, type Action } from '@/components/admin/form';
import { adminInput } from '@/components/admin/styles';
import { SPEC_TYPE_LABEL, type SpecTypeKey } from '@/lib/specs';

const faNum = new Intl.NumberFormat('fa-IR');

export interface CategorySpecItem {
  id: number;
  title: string;
  type: SpecTypeKey;
  isRequired: boolean;
}

/** «ویژگی‌ها» column cell of the categories table: summary + dialog to (un)link specs */
export function CategorySpecsCell({
  category,
  specs,
  own,
  inherited,
  save,
}: {
  category: { id: number; name: string };
  specs: CategorySpecItem[];
  /** spec ids attached directly to this category */
  own: number[];
  /** spec id → name of the ancestor it comes from */
  inherited: Record<number, string>;
  save: Action;
}) {
  const byId = new Map(specs.map((s) => [s.id, s]));
  const ownSpecs = own.map((id) => byId.get(id)).filter((s): s is CategorySpecItem => !!s);
  const inheritedCount = Object.keys(inherited).filter((id) => !own.includes(Number(id))).length;

  return (
    <div className="flex min-w-[180px] max-w-[280px] flex-wrap items-center gap-1">
      {ownSpecs.slice(0, 3).map((s) => (
        <span key={s.id} className="rounded-full bg-sage-50 px-2 py-0.5 text-[0.6875rem] text-sage-700">
          {s.title}
        </span>
      ))}
      {ownSpecs.length > 3 && <span className="text-[0.6875rem] text-ink-400">+{faNum.format(ownSpecs.length - 3)}</span>}
      {inheritedCount > 0 && (
        <span className="text-[0.625rem] text-ink-400" title="ویژگی‌هایی که از دستهٔ والد به ارث رسیده‌اند">
          {ownSpecs.length ? '·' : ''} {faNum.format(inheritedCount)} از والد
        </span>
      )}
      {ownSpecs.length === 0 && inheritedCount === 0 && <span className="text-[0.6875rem] text-ink-300">بدون ویژگی</span>}
      <ModalFormButton
        action={save}
        label={ownSpecs.length ? 'تغییر' : 'افزودن'}
        icon={<ListChecks className="size-3.5" />}
        variant="ghost"
        size="xs"
        className="text-sage-700"
        title={`ویژگی‌های «${category.name}»`}
        description="ویژگی‌هایی که محصولات این دسته و زیردسته‌هایش در فرم خود دارند. ویژگی‌های دستهٔ والد خودکار اعمال می‌شوند."
        submitLabel="ذخیرهٔ ویژگی‌ها"
        modalSize="md"
      >
        <input type="hidden" name="id" value={category.id} />
        <SpecChecklist specs={specs} own={own} inherited={inherited} />
      </ModalFormButton>
    </div>
  );
}

function SpecChecklist({ specs, own, inherited }: { specs: CategorySpecItem[]; own: number[]; inherited: Record<number, string> }) {
  const [picked, setPicked] = React.useState<Set<number>>(() => new Set(own));
  const [q, setQ] = React.useState('');
  const term = q.trim();
  const list = term ? specs.filter((s) => s.title.includes(term)) : specs;

  if (specs.length === 0)
    return (
      <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center">
        <p className="text-[0.8125rem] text-ink-700">هنوز ویژگی‌ای تعریف نشده است.</p>
        <Link href="/admins/specs" className="mt-2 inline-block text-[0.75rem] text-sage-700 underline underline-offset-4">
          ساخت ویژگی در «ویژگی‌های محصول»
        </Link>
      </div>
    );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-300" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجوی ویژگی…" className={cn(adminInput, 'h-9 ps-8')} aria-label="جست‌وجوی ویژگی" />
        </div>
        <span className="shrink-0 text-[0.6875rem] text-ink-400">{faNum.format(picked.size)} انتخاب</span>
      </div>
      <ul className="max-h-[52dvh] space-y-1 overflow-y-auto">
        {list.map((s) => {
          const from = inherited[s.id];
          const on = picked.has(s.id);
          const viaParent = !!from && !on;
          return (
            <li key={s.id}>
              <label
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors',
                  on ? 'border-sage-300 bg-sage-50/70' : viaParent ? 'border-line-soft bg-cream-50' : 'border-line-soft bg-white hover:border-ink-200',
                )}
              >
                <input
                  type="checkbox"
                  name="specIds"
                  value={s.id}
                  checked={on}
                  onChange={(e) =>
                    setPicked((p) => {
                      const n = new Set(p);
                      if (e.target.checked) n.add(s.id);
                      else n.delete(s.id);
                      return n;
                    })
                  }
                  className="size-4 shrink-0 accent-[#71816B]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.8125rem] text-ink-900">
                    {s.title}
                    {s.isRequired && <span className="ms-1 text-blush-500">*</span>}
                  </span>
                  {from && <span className="block text-[0.625rem] text-sage-600">{on ? `در «${from}» هم متصل است` : `به ارث از «${from}»`}</span>}
                </span>
                <span className="shrink-0 rounded-full bg-cream-200 px-2 py-0.5 text-[0.625rem] text-ink-500">{SPEC_TYPE_LABEL[s.type]}</span>
              </label>
            </li>
          );
        })}
        {list.length === 0 && <li className="py-6 text-center text-[0.75rem] text-ink-400">ویژگی‌ای با این نام نیست.</li>}
      </ul>
      <p className="text-[0.6875rem] leading-5 text-ink-400">
        ویژگی جدید لازم دارید؟{' '}
        <Link href="/admins/specs" className="text-sage-700 underline underline-offset-4">
          مدیریت ویژگی‌های محصول
        </Link>
      </p>
    </div>
  );
}
