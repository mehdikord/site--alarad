'use client';

import * as React from 'react';
import { ArrowDown, ArrowUp, Hash, ListChecks, Pencil, Plus, SquareCheck, Type, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FieldShell, FormSection, ModalFormButton, TextArea, TextField, Toggle, useFieldError, type Action } from '@/components/admin/form';
import { adminInput } from '@/components/admin/styles';
import { SPEC_TYPES, type SpecTypeKey } from '@/lib/specs';

const faNum = new Intl.NumberFormat('fa-IR');

export interface SpecFormValue {
  id?: number;
  title: string;
  description: string;
  type: SpecTypeKey;
  unit: string;
  isMultiple: boolean;
  isRequired: boolean;
  isFilterable: boolean;
  sortOrder: number;
  options: { id: number; value: string; usage: number }[];
  categoryIds: number[];
  /** how many products have a value for this spec */
  valueCount: number;
}

export interface SpecCategoryOption {
  id: number;
  parentId: number | null;
  name: string;
  depth: number;
}

const EMPTY: SpecFormValue = {
  title: '',
  description: '',
  type: 'text',
  unit: '',
  isMultiple: true,
  isRequired: false,
  isFilterable: false,
  sortOrder: 0,
  options: [],
  categoryIds: [],
  valueCount: 0,
};

const TYPE_ICON: Record<SpecTypeKey, React.ElementType> = { text: Type, number: Hash, select: ListChecks, checkbox: SquareCheck };

/** create / edit dialog for a product specification */
export function SpecModalButton({ value, categories, save, tour }: { value?: SpecFormValue; categories: SpecCategoryOption[]; save: Action; tour?: string }) {
  const v = value ?? EMPTY;
  return (
    <ModalFormButton
      action={save}
      tour={tour}
      {...(value
        ? { label: 'ویرایش', icon: <Pencil className="size-3.5" />, variant: 'outline' as const, size: 'xs' as const }
        : { label: 'ویژگی جدید', icon: <Plus className="size-4" />, variant: 'primary' as const })}
      title={value ? `ویرایش ویژگی «${value.title}»` : 'ویژگی جدید محصول'}
      description="ویژگی مثل یک فیلد فرم است: نوع مقدار را تعیین کنید و آن را به دسته‌ها وصل کنید تا در فرم محصولات همان دسته‌ها نمایش داده شود."
      submitLabel={value ? 'ذخیرهٔ تغییرات' : 'ساخت ویژگی'}
      modalSize="lg"
    >
      <SpecFields v={v} categories={categories} />
    </ModalFormButton>
  );
}

function SpecFields({ v, categories }: { v: SpecFormValue; categories: SpecCategoryOption[] }) {
  const [type, setType] = React.useState<SpecTypeKey>(v.type);
  const typeError = useFieldError('type');
  const typeLocked = !!v.id && v.valueCount > 0;

  return (
    <>
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <div className="grid gap-6 md:grid-cols-[1fr_250px]">
        <div className="min-w-0 space-y-6">
          <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
            <TextField tour="spec-title" name="title" label="عنوان ویژگی" defaultValue={v.title} required maxLength={255} placeholder="مثلاً جنس، ضخامت، فصل مناسب" data-autofocus />
            <TextField tour="spec-sort" name="sortOrder" type="number" min={0} max={100000} label="ترتیب" defaultValue={v.sortOrder} ltr />
            <TextArea
              tour="spec-description"
              name="description"
              label="توضیحات"
              defaultValue={v.description}
              rows={2}
              maxLength={1000}
              className="sm:col-span-2"
              hint="راهنمایی که زیر این فیلد در فرم محصول نمایش داده می‌شود (اختیاری)."
            />
          </div>

          <FormSection tour="spec-type" title="نوع مقدار" description={typeLocked ? `این ویژگی برای ${faNum.format(v.valueCount)} محصول مقدار دارد؛ نوع آن قابل تغییر نیست.` : 'مقداری که هر محصول برای این ویژگی می‌گیرد.'}>
            <div role="radiogroup" aria-label="نوع مقدار" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SPEC_TYPES.map((t) => {
                const Icon = TYPE_ICON[t.value];
                const on = type === t.value;
                const disabled = typeLocked && !on;
                return (
                  <label
                    key={t.value}
                    title={t.hint}
                    className={cn(
                      'relative flex cursor-pointer flex-col items-start gap-2 rounded-xl border p-3 transition-[border-color,background-color,box-shadow] duration-200',
                      on ? 'border-sage-500 bg-sage-50 shadow-[0_0_0_3px_rgba(168,181,162,.25)]' : 'border-line bg-white hover:border-ink-200',
                      disabled && 'pointer-events-none opacity-40',
                    )}
                  >
                    <input
                      type="radio"
                      name="type"
                      value={t.value}
                      checked={on}
                      disabled={disabled}
                      onChange={() => setType(t.value)}
                      className="peer sr-only"
                    />
                    <span className={cn('flex size-8 items-center justify-center rounded-lg', on ? 'bg-sage-500 text-white' : 'bg-cream-200 text-ink-500')}>
                      <Icon className="size-4" strokeWidth={1.8} />
                    </span>
                    <span className="text-[0.8125rem] font-medium text-ink-900">{t.label}</span>
                    <span className="absolute inset-0 rounded-xl peer-focus-visible:ring-2 peer-focus-visible:ring-sage-400" aria-hidden />
                  </label>
                );
              })}
            </div>
            <p className="text-[0.6875rem] leading-5 text-ink-400">{SPEC_TYPES.find((t) => t.value === type)?.hint}</p>
            {typeError && (
              <p role="alert" className="text-[0.6875rem] leading-5 text-blush-500">
                {typeError}
              </p>
            )}
          </FormSection>

          {type === 'number' && (
            <TextField name="unit" label="واحد" defaultValue={v.unit} maxLength={50} placeholder="مثلاً دنیر، سانتی‌متر، گرم" hint="کنار عدد در صفحهٔ محصول نمایش داده می‌شود (اختیاری)." className="max-w-xs" />
          )}

          {type === 'select' && (
            <FormSection title="گزینه‌ها" description="هر گزینه یک خط؛ Enter گزینهٔ بعدی را اضافه می‌کند و می‌توانید چند خط را یک‌جا جای‌گذاری کنید.">
              <OptionsEditor initial={v.options} />
              <Toggle name="isMultiple" label="انتخاب چندگانه" hint="هر محصول می‌تواند چند گزینه داشته باشد (مثلاً چند فصل)." defaultChecked={v.isMultiple} />
              <MultipleError />
            </FormSection>
          )}
        </div>

        <div className="space-y-5">
          <FormSection tour="spec-settings" title="تنظیمات">
            <Toggle name="isRequired" label="اجباری" hint="محصول بدون مقدار این ویژگی ذخیره نمی‌شود." defaultChecked={v.isRequired} />
            {(type === 'select' || type === 'checkbox') && (
              <Toggle name="isFilterable" label="فیلتر فروشگاه" hint="در فیلترهای صفحهٔ فروشگاه و دسته‌ها نمایش داده می‌شود." defaultChecked={v.isFilterable} />
            )}
          </FormSection>
          <CategoryChecklist categories={categories} initial={v.categoryIds} />
        </div>
      </div>
    </>
  );
}

function MultipleError() {
  const e = useFieldError('isMultiple');
  return e ? (
    <p role="alert" className="text-[0.6875rem] leading-5 text-blush-500">
      {e}
    </p>
  ) : null;
}

/* ── options editor ── */

type Row = { key: string; id: number | null; value: string; usage: number };
let seq = 0;
const newRow = (value = ''): Row => ({ key: `n${++seq}`, id: null, value, usage: 0 });

function OptionsEditor({ initial }: { initial: SpecFormValue['options'] }) {
  const error = useFieldError('options');
  const [rows, setRows] = React.useState<Row[]>(() =>
    initial.length ? initial.map((o) => ({ key: `o${o.id}`, id: o.id, value: o.value, usage: o.usage })) : [newRow(), newRow()],
  );
  const [focusKey, setFocusKey] = React.useState<string | null>(null);
  const refs = React.useRef(new Map<string, HTMLInputElement>());
  React.useEffect(() => {
    if (focusKey) refs.current.get(focusKey)?.focus();
  }, [focusKey]);

  const removedUsage = initial.filter((o) => !rows.some((r) => r.id === o.id)).reduce((s, o) => s + o.usage, 0);
  const update = (key: string, value: string) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, value } : r)));
  const insertAfter = (index: number, values: string[], pasted = false) => {
    const created = values.map((x) => newRow(x));
    setRows((rs) => {
      const next = [...rs.slice(0, index + 1), ...created, ...rs.slice(index + 1)];
      // a multi-line paste shouldn't leave untouched blank rows behind it
      return pasted ? next.filter((r) => r.id !== null || r.value.trim() !== '' || created.includes(r)) : next;
    });
    setFocusKey(created[created.length - 1]?.key ?? null);
  };
  const move = (i: number, d: number) =>
    setRows((rs) => {
      const j = i + d;
      if (j < 0 || j >= rs.length) return rs;
      const next = [...rs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div>
      <ol className="space-y-1.5">
        {rows.map((r, i) => (
          <li key={r.key} className="flex items-center gap-1.5">
            <span className="w-5 shrink-0 text-center text-[0.6875rem] tabular-nums text-ink-300">{faNum.format(i + 1)}</span>
            <input type="hidden" name="optionId" value={r.id ?? ''} />
            <input
              ref={(el) => {
                if (el) refs.current.set(r.key, el);
                else refs.current.delete(r.key);
              }}
              name="optionValue"
              value={r.value}
              maxLength={255}
              aria-label={`گزینهٔ ${faNum.format(i + 1)}`}
              placeholder={i === 0 ? 'مثلاً بهار' : 'گزینهٔ بعدی'}
              onChange={(e) => update(r.key, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  insertAfter(i, ['']);
                } else if (e.key === 'Backspace' && r.value === '' && rows.length > 1 && !r.id) {
                  e.preventDefault();
                  setRows((rs) => rs.filter((x) => x.key !== r.key));
                  setFocusKey(rows[Math.max(0, i - 1)]?.key ?? null);
                }
              }}
              onPaste={(e) => {
                const text = e.clipboardData.getData('text');
                if (!/\r?\n/.test(text)) return;
                e.preventDefault();
                const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
                if (!lines.length) return;
                update(r.key, (r.value + lines[0]).trim());
                if (lines.length > 1) insertAfter(i, lines.slice(1), true);
              }}
              className={cn(adminInput, 'h-9')}
            />
            {r.usage > 0 && (
              <span className="shrink-0 whitespace-nowrap rounded-full bg-sage-50 px-2 py-0.5 text-[0.625rem] text-sage-700" title="تعداد محصولاتی که این گزینه را دارند">
                {faNum.format(r.usage)} محصول
              </span>
            )}
            <div className="flex shrink-0">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="بالا" className="flex size-8 items-center justify-center rounded-lg text-ink-400 hover:bg-cream-200 disabled:opacity-30">
                <ArrowUp className="size-3.5" />
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label="پایین" className="flex size-8 items-center justify-center rounded-lg text-ink-400 hover:bg-cream-200 disabled:opacity-30">
                <ArrowDown className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.key !== r.key) : [newRow()]))}
                aria-label="حذف گزینه"
                className="flex size-8 items-center justify-center rounded-lg text-ink-400 hover:bg-blush-100 hover:text-blush-500"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => insertAfter(rows.length - 1, [''])} className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[0.75rem] text-sage-700 hover:bg-sage-50">
        <Plus className="size-3.5" />
        افزودن گزینه
      </button>
      {removedUsage > 0 && (
        <p className="mt-2 rounded-lg bg-blush-100/60 px-3 py-2 text-[0.6875rem] leading-5 text-blush-500">
          گزینه‌های حذف‌شده با ذخیره از {faNum.format(removedUsage)} انتخاب در محصولات برداشته می‌شوند.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-1.5 text-[0.6875rem] text-blush-500">
          {error}
        </p>
      )}
    </div>
  );
}

/* ── categories ── */

function CategoryChecklist({ categories, initial }: { categories: SpecCategoryOption[]; initial: number[] }) {
  const error = useFieldError('categoryIds');
  const [picked, setPicked] = React.useState<Set<number>>(() => new Set(initial));
  const byId = React.useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  /** name of the nearest picked ancestor (→ the spec is inherited) */
  const inheritedFrom = (id: number) => {
    let cur = byId.get(id);
    for (let g = 0; cur && cur.parentId !== null && g < 30; g++) {
      cur = byId.get(cur.parentId);
      if (cur && picked.has(cur.id)) return cur.name;
    }
    return null;
  };

  return (
    <FieldShell
      tour="spec-categories"
      label="دسته‌بندی‌ها"
      error={error}
      hint="محصولات این دسته‌ها (و زیردسته‌هایشان) این ویژگی را در فرم خود خواهند داشت. بعداً از صفحهٔ دسته‌بندی‌ها هم قابل تغییر است."
    >
      {categories.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-3 py-4 text-center text-[0.6875rem] text-ink-400">دسته‌ای ساخته نشده است.</p>
      ) : (
        <div className="max-h-64 overflow-y-auto rounded-xl border border-line bg-white p-1.5">
          {categories.map((c) => {
            const on = picked.has(c.id);
            const via = on ? null : inheritedFrom(c.id);
            return (
              <label
                key={c.id}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[0.75rem] hover:bg-cream-100"
                style={{ paddingInlineStart: `${8 + c.depth * 16}px` }}
              >
                <input
                  type="checkbox"
                  name="categoryIds"
                  value={c.id}
                  checked={on}
                  onChange={(e) =>
                    setPicked((s) => {
                      const n = new Set(s);
                      if (e.target.checked) n.add(c.id);
                      else n.delete(c.id);
                      return n;
                    })
                  }
                  className="size-4 shrink-0 accent-[#71816B]"
                />
                <span className={cn('min-w-0 flex-1 truncate', c.depth === 0 ? 'font-medium text-ink-900' : 'text-ink-700')}>{c.name}</span>
                {via && <span className="shrink-0 text-[0.625rem] text-sage-600">به ارث از {via}</span>}
              </label>
            );
          })}
        </div>
      )}
    </FieldShell>
  );
}
