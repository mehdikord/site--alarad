import 'server-only';
import { db } from '@/lib/db';
import type { SpecDef } from '@/lib/specs';

export const specOrder = [{ sortOrder: 'asc' as const }, { id: 'asc' as const }];

/** every spec definition with its options (ordered) */
export async function allSpecDefs(): Promise<SpecDef[]> {
  const rows = await db.spec.findMany({
    orderBy: specOrder,
    include: { options: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } },
  });
  return rows.map((s) => ({
    id: Number(s.id),
    title: s.title,
    description: s.description ?? '',
    type: s.type,
    unit: s.unit ?? '',
    isMultiple: s.isMultiple,
    isRequired: s.isRequired,
    isFilterable: s.isFilterable,
    sortOrder: s.sortOrder,
    options: s.options.map((o) => ({ id: Number(o.id), value: o.value })),
  }));
}

/** category id → ids of the specs attached directly to it */
export async function categorySpecMap() {
  const links = await db.categorySpec.findMany({ select: { categoryId: true, specId: true } });
  const map = new Map<number, number[]>();
  for (const l of links) {
    const k = Number(l.categoryId);
    map.set(k, [...(map.get(k) ?? []), Number(l.specId)]);
  }
  return map;
}

/** ids of the specs a product in `categoryId` is described with (own + inherited from ancestors) */
export async function specIdsForCategory(categoryId: bigint) {
  const cats = await db.category.findMany({ select: { id: true, parentId: true, specs: { select: { specId: true } } } });
  const byId = new Map(cats.map((c) => [c.id, c]));
  const out = new Set<number>();
  let cur = byId.get(categoryId);
  for (let guard = 0; cur && guard < 30; guard++) {
    cur.specs.forEach((s) => out.add(Number(s.specId)));
    cur = cur.parentId === null ? undefined : byId.get(cur.parentId);
  }
  return out;
}
