import type { Product, CategorySlug, Audience } from '@/lib/types';
import { toLatinDigits } from '@/lib/format';

export interface PriceBounds {
  min: number;
  max: number;
}

export type SortKey = 'newest' | 'popular' | 'price-asc' | 'price-desc' | 'rating' | 'discount';

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'popular', label: 'پیشنهاد الارادشاپ' },
  { key: 'newest', label: 'جدیدترین' },
  { key: 'price-asc', label: 'ارزان‌ترین' },
  { key: 'price-desc', label: 'گران‌ترین' },
  { key: 'rating', label: 'بیشترین امتیاز' },
  { key: 'discount', label: 'بیشترین تخفیف' },
];

/** a filterable product spec offered in the shop filters */
export interface SpecFacet {
  id: number;
  title: string;
  type: 'select' | 'checkbox';
  /** `value` = option id (select) or '1' / '0' (checkbox) */
  options: { value: string; label: string; count: number }[];
}

/** URL parameter of a spec filter: ?spec_12=34,35 */
export const specParam = (id: number | string) => `spec_${id}`;

export interface ShopQuery {
  q: string;
  colors: string[];
  sizes: string[];
  /** spec id → picked facet values (OR within a spec, AND across specs) */
  specs: Record<string, string[]>;
  min: number;
  max: number;
  sort: SortKey;
  audience: Audience | null;
  tag: string | null;
  category: CategorySlug | null;
  /** catalogue price range (from the DB) — used to omit default min/max from URLs */
  bounds: PriceBounds;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const list = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : []).map((s) => s.trim()).filter(Boolean);

export function parseQuery(
  params: RawParams,
  opts: { category?: string; bounds: PriceBounds; colorKeys: string[]; sizeKeys: string[]; specFacets?: SpecFacet[] },
): ShopQuery {
  const specs: Record<string, string[]> = {};
  for (const f of opts.specFacets ?? []) {
    const allowed = new Set(f.options.map((o) => o.value));
    const picked = list(params[specParam(f.id)]).filter((v) => allowed.has(v));
    if (picked.length) specs[String(f.id)] = [...new Set(picked)];
  }
  const { category, bounds: PRICE_BOUNDS } = opts;
  const min = Number(toLatinDigits(one(params.min)));
  const max = Number(toLatinDigits(one(params.max)));
  const sortRaw = one(params.sort) as SortKey;
  return {
    q: one(params.q),
    colors: list(params.colors).filter((c) => opts.colorKeys.includes(c)),
    sizes: list(params.sizes).filter((s) => opts.sizeKeys.includes(s)),
    specs,
    min: Number.isFinite(min) && min > 0 ? min : PRICE_BOUNDS.min,
    max: Number.isFinite(max) && max > 0 ? max : PRICE_BOUNDS.max,
    sort: SORT_OPTIONS.some((s) => s.key === sortRaw) ? sortRaw : 'popular',
    audience: (['women', 'men', 'kids', 'unisex'].includes(one(params.audience)) ? one(params.audience) : null) as Audience | null,
    tag: one(params.tag) || null,
    category: (category as CategorySlug) ?? null,
    bounds: PRICE_BOUNDS,
  };
}

export const norm = (s: string) =>
  s
    .replace(/[ىي]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u064B-\u0652]/g, '')
    .toLowerCase();

/** `source` should already be limited to the category (+ its descendants) */
export function filterProducts(query: ShopQuery, source: Product[]) {
  const q = norm(query.q.trim());
  return source.filter((p) => {
    if (query.audience && p.audience !== query.audience && p.audience !== 'unisex') return false;
    if (query.tag && !p.tags.includes(query.tag as never)) return false;
    if (p.price < query.min || p.price > query.max) return false;
    if (query.colors.length && !p.colors.some((c) => query.colors.includes(c))) return false;
    if (query.sizes.length && !p.sizes.some((s) => query.sizes.includes(s))) return false;
    for (const [specId, picked] of Object.entries(query.specs ?? {})) {
      if (!picked.length) continue;
      const row = p.specs.find((r) => String(r.id) === specId);
      if (!row) return false;
      const values = row.type === 'checkbox' ? (row.bool === null ? [] : [row.bool ? '1' : '0']) : row.optionIds.map(String);
      if (!values.some((v) => picked.includes(v))) return false;
    }
    if (q) {
      const haystack = norm(
        [
          p.name,
          p.subtitle,
          p.description.join(' '),
          p.categoryPath.map((c) => c.name).join(' '),
          ...p.colors.map((c) => p.palette[c]?.name ?? ''),
          ...p.specs.filter((r) => r.type !== 'checkbox').map((r) => r.display),
          ...p.tags,
        ].join(' '),
      );
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function sortProducts(items: Product[], sort: SortKey) {
  const copy = [...items];
  switch (sort) {
    case 'newest':
      return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price);
    case 'rating':
      return copy.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    case 'discount':
      return copy.sort(
        (a, b) =>
          (b.compareAtPrice ? 1 - b.price / b.compareAtPrice : 0) -
          (a.compareAtPrice ? 1 - a.price / a.compareAtPrice : 0),
      );
    default:
      return copy.sort((a, b) => b.popularity - a.popularity);
  }
}

/** build a query string from the current query + a patch */
export function buildHref(base: string, query: Partial<ShopQuery>, patch: Partial<ShopQuery> = {}) {
  const merged = { ...query, ...patch };
  const PRICE_BOUNDS = merged.bounds ?? { min: 0, max: Number.MAX_SAFE_INTEGER };
  const sp = new URLSearchParams();
  if (merged.q) sp.set('q', merged.q);
  if (merged.colors?.length) sp.set('colors', merged.colors.join(','));
  if (merged.sizes?.length) sp.set('sizes', merged.sizes.join(','));
  for (const [id, vals] of Object.entries(merged.specs ?? {})) if (vals.length) sp.set(specParam(id), vals.join(','));
  if (merged.min && merged.min !== PRICE_BOUNDS.min) sp.set('min', String(merged.min));
  if (merged.max && merged.max !== PRICE_BOUNDS.max) sp.set('max', String(merged.max));
  if (merged.sort && merged.sort !== 'popular') sp.set('sort', merged.sort);
  if (merged.audience) sp.set('audience', merged.audience);
  if (merged.tag) sp.set('tag', merged.tag);
  const qs = sp.toString();
  return qs ? `${base}?${qs}` : base;
}

export const activeFilterCount = (q: ShopQuery) =>
  q.colors.length + q.sizes.length + Object.values(q.specs ?? {}).reduce((n, v) => n + v.length, 0) + (q.audience ? 1 : 0) + (q.min > q.bounds.min || q.max < q.bounds.max ? 1 : 0);

export const AUDIENCE_LABELS: Record<string, string> = {
  women: 'زنانه',
  men: 'مردانه',
  kids: 'کودکان',
  unisex: 'زنانه و مردانه',
};

export const TAG_LABELS: Record<string, string> = {
  new: 'تازه‌ها',
  bestseller: 'پرفروش‌ها',
  recommended: 'پیشنهاد الارادشاپ',
  gift: 'هدیه',
  winter: 'کالکشن زمستان',
  cotton: 'نخی',
  sheer: 'شفاف',
};
