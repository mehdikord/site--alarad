import { getActiveProducts, getCategoryTree } from '@/lib/services/catalog';
import { norm } from '@/lib/shop';
import { json, throttle } from '@/lib/http';
import type { CategoryNode } from '@/lib/types';

/**
 * Instant search for the header search modal.
 * Ranks name matches above subtitle/category/colour matches; every query word must match.
 */
export async function GET(req: Request) {
  const limited = await throttle('search', 120, 60);
  if (limited) return limited;

  const q = norm((new URL(req.url).searchParams.get('q') ?? '').trim()).slice(0, 80);
  if (q.length < 2) return json({ ok: true, products: [], categories: [], total: 0 });
  const words = q.split(/\s+/).filter(Boolean);

  const [products, tree] = await Promise.all([getActiveProducts(), getCategoryTree()]);

  const scored = products
    .map((p) => {
      const name = norm(p.name);
      const rest = norm(
        [p.subtitle, p.categoryPath.map((c) => c.name).join(' '), ...p.colors.map((c) => p.palette[c]?.name ?? ''), ...p.tags].join(' '),
      );
      const body = norm(p.description.join(' '));
      let score = 0;
      for (const w of words) {
        if (name.includes(w)) score += name.startsWith(w) ? 6 : 4;
        else if (rest.includes(w)) score += 2;
        else if (body.includes(w)) score += 1;
        else return null;
      }
      return { p, score: score + Math.min(p.popularity, 500) / 1000 };
    })
    .filter((x): x is { p: (typeof products)[number]; score: number } => x !== null)
    .sort((a, b) => b.score - a.score);

  const flat: CategoryNode[] = [];
  const walk = (nodes: CategoryNode[]) => nodes.forEach((n) => (flat.push(n), walk(n.children)));
  walk(tree);
  const categories = flat
    .filter((c) => words.every((w) => norm(`${c.name} ${c.tagline}`).includes(w)))
    .slice(0, 4)
    .map((c) => ({ slug: c.slug, name: c.name, image: c.image, productCount: c.productCount }));

  return json({
    ok: true,
    total: scored.length,
    categories,
    products: scored.slice(0, 6).map(({ p }) => {
      const stock = p.variants.reduce((s, v) => s + v.stock, 0);
      return {
        slug: p.slug,
        name: p.name,
        subtitle: p.subtitle,
        category: p.categoryName,
        price: p.price,
        compareAtPrice: p.compareAtPrice ?? null,
        image: p.images[0]?.src ?? null,
        blur: p.images[0]?.blur ?? null,
        colors: p.colors.slice(0, 5).map((c) => p.palette[c]?.hex ?? '#E3D5C3'),
        inStock: stock > 0,
      };
    }),
  });
}
