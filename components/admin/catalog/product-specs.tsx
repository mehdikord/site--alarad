'use client';

import * as React from 'react';
import Link from 'next/link';
import { Check, ListChecks } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Panel } from '@/components/admin/ui';
import { adminInput, FieldShell } from '@/components/admin/form';
import {
  applicableSpecIds,
  emptySpecValue,
  isSpecValueEmpty,
  parseSpecNumber,
  type SpecDef,
  type SpecValuePayload,
} from '@/lib/specs';
import type { EditorOptions } from '@/lib/admin/catalog/product-types';

const faNum = new Intl.NumberFormat('fa-IR');

/** the specs of a category (own + inherited), in spec order */
export function useCategorySpecs(categoryId: number | null, options: EditorOptions) {
  return React.useMemo(() => {
    const ids = new Set(applicableSpecIds(categoryId, options.categories));
    return options.specs.filter((s) => ids.has(s.id));
  }, [categoryId, options.categories, options.specs]);
}

/**
 * «ویژگی‌های محصول» — fields generated from the specs attached to the
 * product's category; each product stores its own value per spec.
 */
export function ProductSpecsPanel({
  categoryId,
  options,
  values,
  onChange,
  errors,
}: {
  categoryId: number | null;
  options: EditorOptions;
  values: Record<number, SpecValuePayload>;
  onChange: (specId: number, v: SpecValuePayload) => void;
  errors: Record<string, string>;
}) {
  const specs = useCategorySpecs(categoryId, options);
  const category = options.categories.find((c) => c.id === categoryId);
  const applicable = new Set(specs.map((s) => s.id));
  // filled values that belong to specs of another (previous) category
  const orphaned = Object.values(values).filter((v) => {
    const def = options.specs.find((s) => s.id === v.specId);
    return def && !applicable.has(v.specId) && !isSpecValueEmpty(def.type, v);
  }).length;
  const filled = specs.filter((s) => !isSpecValueEmpty(s.type, values[s.id])).length;

  return (
    <Panel
      title="ویژگی‌های محصول"
      description={
        category
          ? specs.length
            ? `مشخصات دستهٔ «${category.name}» — ${faNum.format(filled)} از ${faNum.format(specs.length)} تکمیل شده`
            : undefined
          : 'بر اساس دسته‌بندی محصول ساخته می‌شود.'
      }
      action={
        <Link href="/admins/specs" target="_blank" className="text-[0.6875rem] text-sage-700 underline underline-offset-4">
          مدیریت ویژگی‌ها
        </Link>
      }
    >
      {!category ? (
        <Placeholder>ابتدا دسته‌بندی محصول را از ستون کناری انتخاب کنید؛ ویژگی‌های همان دسته اینجا نمایش داده می‌شود.</Placeholder>
      ) : specs.length === 0 ? (
        <Placeholder>
          برای دستهٔ «{category.name}» و دسته‌های والدش ویژگی‌ای تعریف نشده است.{' '}
          <Link href="/admins/categories" target="_blank" className="text-sage-700 underline underline-offset-4">
            افزودن ویژگی به دسته
          </Link>
        </Placeholder>
      ) : (
        <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
          {specs.map((s) => (
            <SpecField key={s.id} spec={s} value={values[s.id] ?? emptySpecValue(s.id)} onChange={(v) => onChange(s.id, v)} error={errors[`specs.${s.id}`]} />
          ))}
        </div>
      )}
      {orphaned > 0 && (
        <p className="mt-4 rounded-lg bg-blush-100/60 px-3 py-2 text-[0.6875rem] leading-6 text-blush-500">
          {faNum.format(orphaned)} مقدار ویژگی متعلق به دستهٔ قبلی است و با ذخیره حذف می‌شود (اگر به همان دسته برگردید، مقدارها باقی می‌مانند).
        </p>
      )}
    </Panel>
  );
}

function Placeholder({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-dashed border-line bg-cream-50 px-4 py-5 text-[0.75rem] leading-6 text-ink-500">
      <ListChecks className="mt-0.5 size-4 shrink-0 text-ink-300" strokeWidth={1.8} />
      <p>{children}</p>
    </div>
  );
}

function SpecField({ spec, value, onChange, error }: { spec: SpecDef; value: SpecValuePayload; onChange: (v: SpecValuePayload) => void; error?: string }) {
  const id = React.useId();
  const wide = spec.type === 'select' || spec.type === 'text';
  const numberInvalid = spec.type === 'number' && value.value.trim() !== '' && parseSpecNumber(value.value) === null;
  const err = error ?? (numberInvalid ? 'فقط عدد وارد کنید (اعشار با نقطه یا ٫).' : undefined);
  const hint = [spec.description, spec.type === 'select' ? (spec.isMultiple ? 'چند گزینه قابل انتخاب است.' : 'یک گزینه را انتخاب کنید.') : ''].filter(Boolean).join(' ');

  return (
    <FieldShell label={spec.title} required={spec.isRequired} error={err} hint={hint || undefined} htmlFor={id} className={cn(wide && 'sm:col-span-2')}>
      {spec.type === 'text' && (
        <input
          id={id}
          className={cn(adminInput, err && 'border-blush-300')}
          value={value.value}
          maxLength={2000}
          aria-invalid={!!err || undefined}
          onChange={(e) => onChange({ ...value, value: e.target.value })}
        />
      )}

      {spec.type === 'number' && (
        <div className="relative">
          <input
            id={id}
            dir="ltr"
            inputMode="decimal"
            className={cn(adminInput, 'text-left', spec.unit && 'pl-20', err && 'border-blush-300')}
            value={value.value}
            aria-invalid={!!err || undefined}
            onChange={(e) => onChange({ ...value, value: e.target.value })}
          />
          {spec.unit && (
            <span className="pointer-events-none absolute inset-y-1 left-1 flex max-w-[72px] items-center truncate rounded-lg bg-cream-100 px-2 text-[0.6875rem] text-ink-500">
              {spec.unit}
            </span>
          )}
        </div>
      )}

      {spec.type === 'select' && (
        <div role="group" aria-labelledby={id} className="flex flex-wrap gap-1.5">
          <span id={id} className="sr-only">
            {spec.title}
          </span>
          {spec.options.map((o) => {
            const on = value.optionIds.includes(o.id);
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  onChange({
                    ...value,
                    optionIds: on ? value.optionIds.filter((x) => x !== o.id) : spec.isMultiple ? [...value.optionIds, o.id] : [o.id],
                  })
                }
                className={cn(
                  'flex h-8 items-center gap-1 rounded-full border px-3 text-[0.75rem] transition-colors duration-200',
                  on ? 'border-sage-500 bg-sage-100 text-sage-700' : 'border-line bg-white text-ink-600 hover:border-sage-300',
                )}
              >
                {on && <Check className="size-3" strokeWidth={2.6} />}
                {o.value}
              </button>
            );
          })}
          {spec.options.length === 0 && <span className="text-[0.6875rem] text-ink-400">برای این ویژگی گزینه‌ای تعریف نشده است.</span>}
        </div>
      )}

      {spec.type === 'checkbox' && (
        <div role="radiogroup" aria-labelledby={id} className="inline-flex rounded-xl border border-line bg-cream-50 p-0.5">
          <span id={id} className="sr-only">
            {spec.title}
          </span>
          {(
            [
              [null, 'نامشخص'],
              [true, 'بله'],
              [false, 'خیر'],
            ] as const
          ).map(([b, label]) => {
            const on = value.bool === b;
            return (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange({ ...value, bool: b })}
                className={cn(
                  'h-8 min-w-16 rounded-[10px] px-3 text-[0.75rem] transition-colors duration-200',
                  on ? (b === null ? 'bg-white text-ink-700 shadow-sm' : b ? 'bg-sage-500 text-white shadow-sm' : 'bg-ink-800 text-cream-50 shadow-sm') : 'text-ink-500 hover:text-ink-900',
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
    </FieldShell>
  );
}
