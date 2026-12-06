/**
 * Dynamic product specifications — client-safe shapes & helpers shared by the
 * admin (spec manager, category linking, product editor) and the storefront.
 */

export type SpecTypeKey = 'text' | 'number' | 'select' | 'checkbox';

export const SPEC_TYPES: { value: SpecTypeKey; label: string; hint: string }[] = [
  { value: 'text', label: 'متنی', hint: 'هر متن دلخواه، مثل «۸۰٪ پنبه، ۲۰٪ پلی‌آمید»' },
  { value: 'number', label: 'عددی', hint: 'فقط عدد (اعشار مجاز) با واحد اختیاری، مثل «۲۰ دنیر»' },
  { value: 'select', label: 'انتخابی', hint: 'انتخاب از بین گزینه‌های تعریف‌شده؛ یک یا چند گزینه' },
  { value: 'checkbox', label: 'بله / خیر', hint: 'یک تیک ساده، مثل «بدون درز»' },
];

export const SPEC_TYPE_LABEL: Record<SpecTypeKey, string> = Object.fromEntries(SPEC_TYPES.map((t) => [t.value, t.label])) as Record<SpecTypeKey, string>;

/** a spec definition as the product editor needs it */
export interface SpecDef {
  id: number;
  title: string;
  description: string;
  type: SpecTypeKey;
  unit: string;
  isMultiple: boolean;
  isRequired: boolean;
  isFilterable: boolean;
  sortOrder: number;
  options: { id: number; value: string }[];
}

/**
 * a product's value for one spec, as sent by the product editor:
 *  text / number → `value` (number as typed, digits may be Persian)
 *  select        → `optionIds`
 *  checkbox      → `bool` (null = not specified)
 */
export interface SpecValuePayload {
  specId: number;
  value: string;
  optionIds: number[];
  bool: boolean | null;
}

export const emptySpecValue = (specId: number): SpecValuePayload => ({ specId, value: '', optionIds: [], bool: null });

/** true when the admin hasn't filled the value in */
export function isSpecValueEmpty(type: SpecTypeKey, v: SpecValuePayload | undefined) {
  if (!v) return true;
  if (type === 'select') return v.optionIds.length === 0;
  if (type === 'checkbox') return v.bool === null;
  return v.value.trim() === '';
}

/** «۱۲٫۵» — up to 3 decimals, no trailing zeros, Persian digits & separators */
export function formatSpecNumber(n: number) {
  return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 3 }).format(n);
}

/** parse what the admin typed («۱۲٫۵»، «12.5»، «۱۲/۵»، «1,200») → number | null */
export function parseSpecNumber(raw: string): number | null {
  const latin = raw
    .trim()
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[٬,\s]/g, '')
    .replace(/[٫/]/g, '.');
  if (!/^-?\d+(\.\d+)?$/.test(latin)) return null;
  const n = Number(latin);
  return Number.isFinite(n) ? n : null;
}

/** storefront shape: one row of the product's spec table */
export interface ProductSpecRow {
  id: number;
  title: string;
  type: SpecTypeKey;
  /** human-readable value(s), already formatted */
  display: string;
  /** select → picked option ids (filters) */
  optionIds: number[];
  /** checkbox → value (filters) */
  bool: boolean | null;
}

export const boolLabel = (b: boolean) => (b ? 'بله' : 'خیر');

/** a spec value row → readable text («۲۰ دنیر»، «بهار، تابستان»، «بله») */
export function displaySpecValue(
  spec: { type: SpecTypeKey; unit?: string | null },
  v: { text?: string | null; number?: number | null; bool?: boolean | null; options?: string[] },
) {
  switch (spec.type) {
    case 'number':
      return v.number === null || v.number === undefined ? '' : `${formatSpecNumber(v.number)}${spec.unit ? ` ${spec.unit}` : ''}`;
    case 'select':
      return (v.options ?? []).join('، ');
    case 'checkbox':
      return v.bool === null || v.bool === undefined ? '' : boolLabel(v.bool);
    default:
      return (v.text ?? '').trim();
  }
}

/**
 * ids of the specs that apply to a category: its own + every ancestor's
 * (sub-categories inherit their parents' specs). Order follows `defs` (sortOrder).
 */
export function applicableSpecIds(
  categoryId: number | null,
  categories: { id: number; parentId: number | null; specIds: number[] }[],
) {
  if (!categoryId) return [] as number[];
  const byId = new Map(categories.map((c) => [c.id, c]));
  const out = new Set<number>();
  let cur = byId.get(categoryId);
  for (let guard = 0; cur && guard < 30; guard++) {
    cur.specIds.forEach((id) => out.add(id));
    cur = cur.parentId === null ? undefined : byId.get(cur.parentId);
  }
  return [...out];
}
