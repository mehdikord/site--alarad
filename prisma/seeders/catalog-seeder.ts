import fs from 'node:fs';
import path from 'node:path';
import { prisma, log } from './client';
import { ensureFolder, importAsset } from './media';
import { COLORS, SIZE_GROUPS, TAGS, SUBCATEGORIES } from './data/taxonomy';
import { CATEGORIES } from './data/categories';
import { PRODUCTS, reviewsFor } from './data/products';

type ManifestEntry = { w: number; h: number; blur: string };
const PUBLIC_DIR = path.join(process.cwd(), 'public');
const manifest = JSON.parse(
  fs.readFileSync(path.join(PUBLIC_DIR, 'images', 'manifest.json'), 'utf8'),
) as Record<string, ManifestEntry>;

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** uploads a bundled /public/images/<key>.webp to object storage under `folder` and registers it */
async function mediaFor(key: string, folder: 'products/images' | 'categories', alt?: string) {
  const entry = manifest[key];
  if (!entry) return null;
  const folderId = await ensureFolder(folder);
  const fileKey = `${folder}/${key.replace(/__/g, '-').toLowerCase()}.webp`;
  return importAsset(path.join(PUBLIC_DIR, 'images', `${key}.webp`), fileKey, { folderId, width: entry.w, height: entry.h, blur: entry.blur, alt: alt ?? null });
}

/** unique 2-letter colour codes (the original `slice(0,2)` collided: blush/black → BL) */
const COLOR_CODE: Record<string, string> = {
  cream: 'CR', oat: 'OT', sage: 'SG', blush: 'BS', rose: 'RS', dove: 'DV', charcoal: 'CH', black: 'BK', navy: 'NV',
};

function skuOf(original: string, color: string) {
  const parts = original.split('-');
  parts[3] = COLOR_CODE[color] ?? color.toUpperCase();
  return parts.join('-');
}

/** product spec definitions (attached to every root category → inherited by sub-categories) */
const SPECS = {
  material: { title: 'جنس / الیاف', description: 'ترکیب الیاف به درصد، مثلاً «۸۰٪ پنبه، ۲۰٪ پلی‌آمید»', type: 'text', sortOrder: 1 },
  care: { title: 'نگهداری و شست‌وشو', description: 'دمای آب، روش خشک کردن و نکات مراقبت', type: 'text', sortOrder: 2 },
  origin: { title: 'محل تولید', description: null, type: 'text', sortOrder: 3 },
  season: { title: 'فصل مناسب', description: 'فصل‌هایی که این محصول برایشان مناسب است', type: 'select', sortOrder: 4, isFilterable: true, options: ['بهار', 'تابستان', 'پاییز', 'زمستان'] },
} as const;

/** «فصل مناسب» from the demo data: winter collection → cold seasons, airy pieces → warm ones, else all year */
function seasonsOf(p: { tags: string[]; highlights: string[] }) {
  if (p.tags.includes('winter')) return ['پاییز', 'زمستان'];
  if (p.highlights.some((h) => h.includes('تابستان') || h.includes('تنفس'))) return ['بهار', 'تابستان'];
  return ['بهار', 'تابستان', 'پاییز', 'زمستان'];
}

function sizeGroupOf(category: string, sizes: string[]) {
  const first = sizes[0];
  if (first === 'one') return 'hair';
  if (first.startsWith('kids-')) return 'kids';
  if (first === 'festival' || first === 'standard') return 'sock';
  if (category === 'tights') return 'tights';
  if (first === 'm' && sizes.includes('xxl')) return 'boxer';
  return 'briefs';
}

export async function catalogSeeder() {
  // ── colours ──
  const colorId = new Map<string, bigint>();
  for (const [i, c] of COLORS.entries()) {
    const row = await prisma.color.upsert({
      where: { key: c.key },
      update: {},
      create: { ...c, sortOrder: i + 1 },
    });
    colorId.set(c.key, row.id);
  }

  // ── sizes ──
  const sizeId = new Map<string, bigint>(); // `${group}:${key}`
  for (const [group, def] of Object.entries(SIZE_GROUPS)) {
    for (const [i, s] of def.sizes.entries()) {
      const row = await prisma.size.upsert({
        where: { sizeGroup_key: { sizeGroup: group, key: s.key } },
        update: {},
        create: { sizeGroup: group, key: s.key, label: s.label, note: s.note ?? null, sortOrder: i + 1 },
      });
      sizeId.set(`${group}:${s.key}`, row.id);
    }
  }

  // ── tags ──
  const tagId = new Map<string, bigint>();
  for (const [slug, name] of Object.entries(TAGS)) {
    const row = await prisma.tag.upsert({ where: { slug }, update: {}, create: { slug, name } });
    tagId.set(slug, row.id);
  }

  // ── nested categories ──
  const categoryId = new Map<string, bigint>();
  for (const [i, c] of CATEGORIES.entries()) {
    const image = await mediaFor(c.image.replace('/images/', '').replace('.webp', ''), 'categories', `دستهٔ ${c.name}`);
    const parent = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: {
        slug: c.slug,
        name: c.name,
        tagline: c.tagline,
        description: c.description,
        accent: c.accent,
        imageId: image?.id ?? null,
        sortOrder: i + 1,
        metaTitle: c.name,
        metaDescription: c.description.slice(0, 155),
      },
    });
    categoryId.set(c.slug, parent.id);
    for (const [j, sub] of (SUBCATEGORIES[c.slug] ?? []).entries()) {
      const child = await prisma.category.upsert({
        where: { slug: sub.slug },
        update: {},
        create: {
          slug: sub.slug,
          name: sub.name,
          tagline: sub.tagline ?? null,
          parentId: parent.id,
          imageId: image?.id ?? null,
          accent: c.accent,
          sortOrder: j + 1,
        },
      });
      categoryId.set(sub.slug, child.id);
      for (const p of sub.products) categoryId.set(`product:${p}`, child.id);
    }
  }

  // ── product specs ──
  const specId = {} as Record<keyof typeof SPECS, bigint>;
  const seasonOption = new Map<string, bigint>();
  for (const [key, def] of Object.entries(SPECS) as [keyof typeof SPECS, (typeof SPECS)[keyof typeof SPECS]][]) {
    const spec =
      (await prisma.spec.findFirst({ where: { title: def.title } })) ??
      (await prisma.spec.create({
        data: {
          title: def.title,
          description: def.description,
          type: def.type,
          sortOrder: def.sortOrder,
          isFilterable: 'isFilterable' in def ? def.isFilterable : false,
        },
      }));
    specId[key] = spec.id;
    if ('options' in def) {
      for (const [i, value] of def.options.entries()) {
        const opt =
          (await prisma.specOption.findFirst({ where: { specId: spec.id, value } })) ??
          (await prisma.specOption.create({ data: { specId: spec.id, value, sortOrder: i } }));
        seasonOption.set(value, opt.id);
      }
    }
    for (const c of CATEGORIES) {
      const catId = categoryId.get(c.slug);
      if (catId) await prisma.categorySpec.createMany({ data: [{ categoryId: catId, specId: spec.id }], skipDuplicates: true });
    }
  }

  // ── products ──
  let variantCount = 0;
  let imageCount = 0;
  let reviewCount = 0;
  for (const p of PRODUCTS) {
    const catId = categoryId.get(`product:${p.slug}`) ?? categoryId.get(p.category)!;
    const group = sizeGroupOf(p.category, p.sizes);
    const createdAt = new Date(`${p.createdAt}T09:00:00.000Z`);

    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug,
        categoryId: catId,
        name: p.name,
        subtitle: p.subtitle,
        shortDescription: p.description[0],
        description: p.description.map((para) => `<p>${esc(para)}</p>`).join(''),
        audience: p.audience,
        price: p.price,
        compareAtPrice: p.compareAtPrice ?? null,
        highlights: p.highlights,
        status: 'active',
        isFeatured: p.tags.includes('recommended'),
        rating: p.rating,
        reviewCount: p.reviewCount,
        popularity: p.popularity,
        metaTitle: p.name,
        metaDescription: `${p.subtitle} — ${p.description[0].slice(0, 120)}`,
        publishedAt: createdAt,
        createdAt,
      },
    });

    // spec values (kept when the product already has them)
    const texts: [keyof typeof SPECS, string][] = [
      ['material', p.details.material],
      ['care', p.details.care],
      ['origin', p.details.origin],
    ];
    for (const [key, text] of texts) {
      if (!text) continue;
      await prisma.productSpecValue.upsert({
        where: { productId_specId: { productId: product.id, specId: specId[key] } },
        update: {},
        create: { productId: product.id, specId: specId[key], valueText: text },
      });
    }
    if (!(await prisma.productSpecValue.findUnique({ where: { productId_specId: { productId: product.id, specId: specId.season } } }))) {
      await prisma.productSpecValue.create({
        data: {
          productId: product.id,
          specId: specId.season,
          options: { create: seasonsOf(p).map((s) => ({ specOptionId: seasonOption.get(s)! })) },
        },
      });
    }

    // tags
    for (const t of p.tags) {
      const tid = tagId.get(t);
      if (!tid) continue;
      await prisma.productTag.upsert({
        where: { productId_tagId: { productId: product.id, tagId: tid } },
        update: {},
        create: { productId: product.id, tagId: tid },
      });
    }

    // variants
    for (const v of p.variants) {
      const sku = skuOf(v.sku, v.color);
      await prisma.productVariant.upsert({
        where: { sku },
        update: {},
        create: {
          productId: product.id,
          colorId: colorId.get(v.color) ?? null,
          sizeId: sizeId.get(`${group}:${v.size}`) ?? null,
          sku,
          stock: v.stock,
          price: v.price ?? null,
        },
      });
      variantCount++;
    }

    // gallery: one image per (shot × colour)
    if ((await prisma.productImage.count({ where: { productId: product.id } })) === 0) {
      let order = 0;
      for (const color of p.colors) {
        for (const shot of p.shots) {
          const key = manifest[`${shot}__${color}`] ? `${shot}__${color}` : `${shot}__cream`;
          const media = await mediaFor(key, 'products/images', p.name);
          if (!media) continue;
          await prisma.productImage.create({
            data: { productId: product.id, mediaId: media.id, colorId: colorId.get(color) ?? null, sortOrder: order++ },
          });
          imageCount++;
        }
      }
    }

    // approved sample reviews
    if ((await prisma.review.count({ where: { productId: product.id } })) === 0) {
      const reviews = reviewsFor(p);
      for (const [i, r] of reviews.entries()) {
        await prisma.review.create({
          data: {
            productId: product.id,
            authorName: r.author,
            rating: r.rating,
            body: r.body,
            status: 'approved',
            isVerifiedBuyer: r.verified,
            createdAt: new Date(Date.now() - (i + 1) * 14 * 86_400_000),
          },
        });
        reviewCount++;
      }
    }
  }

  log(
    'CatalogSeeder',
    `${COLORS.length} colours, ${sizeId.size} sizes, ${tagId.size} tags, ${Object.keys(SPECS).length} specs, ${categoryId.size - PRODUCTS.length} categories, ` +
      `${PRODUCTS.length} products, ${variantCount} variants, ${imageCount} images, ${reviewCount} reviews`,
  );
}
