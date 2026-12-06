/**
 * One-off: replaces the demo catalogue with the customer's real one
 * (curated in ./import-telegram-catalog.data.ts from data/products/).
 *
 *   npx tsx --env-file=.env scripts/import-telegram-catalog.ts --dry-run   → validate only
 *   npx tsx --env-file=.env scripts/import-telegram-catalog.ts             → upload + replace
 *
 * 1. validates the data (every photo used once, files present, slugs/SKUs unique …)
 * 2. uploads the photos to object storage (S3_* in .env) under
 *      products/images/<root-category>/<product-slug>-<n>.jpg  and  categories/<slug>.jpg
 *    → the DB stores only the object key; the site serves it at https://<any-domain>/<key>
 * 3. deletes the whole catalogue (products, variants, images, reviews, wishlists, categories,
 *    colours, sizes, tags, specs) + the demo product/category media, then inserts the real one
 * 4. removes the demo objects from the bucket
 *
 * Re-runnable: running it again rebuilds the same catalogue.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { Prisma, PrismaClient } from '@prisma/client';
import { deleteObjects, ensureBucket, putObject, storageConfig } from '../lib/storage/s3-core';
import { CATEGORIES, COLORS, COLOR_CODE, FEATURES, PRODUCTS, SIZE_GROUPS, TAGS, type ColorKey, type ProductDef } from './import-telegram-catalog.data';

const DRY = process.argv.includes('--dry-run');
const PHOTO_DIR = path.join(process.cwd(), 'data', 'products', 'photos');
const prisma = new PrismaClient();
const say = (m: string) => console.log(`\x1b[36m→\x1b[0m ${m}`);
const ok = (m: string) => console.log(`\x1b[32m✔\x1b[0m ${m}`);
const fa = (n: number) => new Intl.NumberFormat('fa-IR').format(n);
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* ───────────────────────────── helpers ───────────────────────────── */

const photoFiles = new Map<number, string>();
for (const f of fs.readdirSync(PHOTO_DIR)) {
  const m = f.match(/^photo_(\d+)@[\d_-]+\.jpg$/); // skips *_thumb.jpg
  if (m) photoFiles.set(Number(m[1]), f);
}

const flatCategories = CATEGORIES.flatMap((root) => [
  { ...root, root: root.slug, parent: null as string | null },
  ...(root.children ?? []).map((c) => ({ ...c, accent: root.accent, root: root.slug, parent: root.slug })),
]);
const catBySlug = new Map(flatCategories.map((c) => [c.slug, c]));

/** product → its object keys, in gallery order */
const productKey = (p: ProductDef, i: number) => `products/images/${catBySlug.get(p.category)!.root}/${p.slug}-${i + 1}.jpg`;
const coverKey = (slug: string) => `categories/${slug}.jpg`;

/** colour of a gallery photo (null = photo shows several / no specific colour) */
function colorOfPhoto(p: ProductDef, n: number): ColorKey | null {
  for (const [c, nums] of Object.entries(p.colors ?? {})) if (nums!.includes(n)) return c as ColorKey;
  return null;
}

function skuOf(index: number, color: ColorKey | null, size: string | null) {
  return [`AL-${String(index + 1).padStart(3, '0')}`, color ? COLOR_CODE[color] : null, size ? size.split(':')[1].toUpperCase() : null].filter(Boolean).join('-');
}

function descriptionHtml(p: ProductDef) {
  const facts: string[] = [];
  if (p.material) facts.push(`جنس: ${p.material}`);
  if (p.size) facts.push(`سایز: ${p.size}`);
  if (p.thickness) facts.push(`ضخامت: ${fa(p.thickness)}`);
  for (const d of p.details ?? []) if (!facts.some((f) => f.split(':')[0] === d.split(':')[0])) facts.push(d);
  if (p.features?.length) facts.push(`ویژگی‌ها: ${p.features.join('، ')}`);
  if (p.colors) facts.push(`رنگ‌ها: ${Object.keys(p.colors).map((c) => COLORS[c as ColorKey].name).join('، ')}`);
  if (p.imported) facts.push('کالای وارداتی');
  return `<p>${esc(p.intro)}</p>${facts.length ? `<ul>${facts.map((f) => `<li><p>${esc(f)}</p></li>`).join('')}</ul>` : ''}`;
}

/* ───────────────────────────── 1. validate ───────────────────────────── */

function validate() {
  const errors: string[] = [];
  const used = new Map<number, string>();
  const use = (n: number, by: string, allowReuse = false) => {
    if (!photoFiles.has(n)) errors.push(`${by}: photo ${n} not found`);
    if (!allowReuse) {
      if (used.has(n)) errors.push(`${by}: photo ${n} already used by ${used.get(n)}`);
      used.set(n, by);
    }
  };
  // covers 1-5 are dedicated category images; other covers reuse a product photo
  for (const c of flatCategories) use(c.cover, `category ${c.slug}`, c.cover > 5);
  const slugs = new Set<string>();
  const skus = new Set<string>();
  const sizeKeys = new Set(Object.entries(SIZE_GROUPS).flatMap(([g, list]) => list.map((s) => `${g}:${s.key}`)));
  PRODUCTS.forEach((p, i) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)) errors.push(`${p.slug}: bad slug`);
    if (slugs.has(p.slug)) errors.push(`${p.slug}: duplicate slug`);
    slugs.add(p.slug);
    if (!catBySlug.has(p.category)) errors.push(`${p.slug}: unknown category ${p.category}`);
    if (catBySlug.get(p.category)?.slug && CATEGORIES.find((r) => r.slug === p.category)?.children?.length)
      errors.push(`${p.slug}: placed in a parent category that has sub-categories`);
    if (!Number.isInteger(p.price) || p.price < 10_000 || p.price > 50_000_000) errors.push(`${p.slug}: suspicious price ${p.price}`);
    if (!p.photos.length) errors.push(`${p.slug}: no photos`);
    p.photos.forEach((n) => use(n, p.slug));
    for (const [c, nums] of Object.entries(p.colors ?? {})) {
      if (!(c in COLORS)) errors.push(`${p.slug}: unknown colour ${c}`);
      for (const n of nums!) if (!p.photos.includes(n)) errors.push(`${p.slug}: colour photo ${n} not in gallery`);
    }
    for (const s of p.sizes ?? []) if (!sizeKeys.has(s)) errors.push(`${p.slug}: unknown size ${s}`);
    for (const t of p.tags ?? []) if (!(t in TAGS)) errors.push(`${p.slug}: unknown tag ${t}`);
    for (const f of p.features ?? []) if (!FEATURES.includes(f)) errors.push(`${p.slug}: unknown feature ${f}`);
    if (Number.isNaN(Date.parse(p.date))) errors.push(`${p.slug}: bad date`);
    for (const v of variantsOf(p, i)) {
      if (skus.has(v.sku)) errors.push(`${p.slug}: duplicate sku ${v.sku}`);
      if (!/^[A-Z0-9][A-Z0-9._-]{1,63}$/.test(v.sku)) errors.push(`${p.slug}: bad sku ${v.sku}`);
      skus.add(v.sku);
    }
    for (const k of p.photos.map((_, j) => productKey(p, j))) if (!/^[a-z0-9/_.-]+$/.test(k)) errors.push(`${p.slug}: bad key ${k}`);
  });
  // every photo of the export (except thumbnails) must be placed exactly once
  for (const n of photoFiles.keys()) if (!used.has(n)) errors.push(`photo ${n} (${photoFiles.get(n)}) is not used`);
  if (errors.length) {
    console.error(errors.map((e) => `  ✘ ${e}`).join('\n'));
    throw new Error(`${errors.length} validation error(s)`);
  }
  ok(`data valid — ${CATEGORIES.length} root + ${flatCategories.length - CATEGORIES.length} sub categories, ${PRODUCTS.length} products, ${used.size} photos, ${skus.size} variants`);
}

const DEFAULT_STOCK = 10;

function variantsOf(p: ProductDef, index: number) {
  const colors: (ColorKey | null)[] = p.colors ? (Object.keys(p.colors) as ColorKey[]) : [null];
  const sizes: (string | null)[] = p.sizes?.length ? p.sizes : [null];
  return colors.flatMap((color) => sizes.map((size) => ({ color, size, sku: skuOf(index, color, size), stock: DEFAULT_STOCK })));
}

/* ───────────────────────────── 2. upload ───────────────────────────── */

interface Uploaded {
  key: string;
  originalName: string;
  size: number;
  width: number;
  height: number;
  blur: string | null;
}

async function prepare(n: number, key: string): Promise<{ body: Buffer; meta: Uploaded }> {
  const file = photoFiles.get(n)!;
  const original = fs.readFileSync(path.join(PHOTO_DIR, file));
  const info = await sharp(original, { failOn: 'error' }).metadata();
  if (!info.width || !info.height || info.format !== 'jpeg') throw new Error(`${file}: not a valid JPEG`);
  // Telegram already strips EXIF and the photos are upright — keep the original bytes (no generation loss);
  // otherwise normalise like the admin uploader does (auto-orient + re-encode, which drops metadata)
  let body = original;
  let { width, height } = info;
  if (info.exif || (info.orientation && info.orientation !== 1)) {
    const res = await sharp(original).rotate().jpeg({ quality: 88, mozjpeg: true }).toBuffer({ resolveWithObject: true });
    body = res.data;
    width = res.info.width;
    height = res.info.height;
  }
  const blur = await sharp(body)
    .resize(16, 16, { fit: 'inside' })
    .webp({ quality: 40 })
    .toBuffer()
    .then((b) => `data:image/webp;base64,${b.toString('base64')}`)
    .catch(() => null);
  return { body, meta: { key, originalName: file, size: body.length, width: width!, height: height!, blur } };
}

async function uploadAll(jobs: { n: number; key: string }[]) {
  const out = new Map<string, Uploaded>();
  let done = 0;
  const queue = [...jobs];
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { body, meta } = await prepare(job.n, job.key);
      if (!DRY) {
        for (let attempt = 1; ; attempt++) {
          try {
            await putObject(job.key, body, 'image/jpeg');
            break;
          } catch (e) {
            if (attempt >= 4) throw e;
            await new Promise((r) => setTimeout(r, attempt * 1500));
          }
        }
      }
      out.set(job.key, meta);
      if (++done % 20 === 0 || done === jobs.length) say(`${DRY ? 'prepared' : 'uploaded'} ${done}/${jobs.length}`);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return out;
}

/* ───────────────────────────── 3. database ───────────────────────────── */

async function wipeCatalog(newKeys: Set<string>) {
  // demo media of the product / category folders (and anything a product or category still points at)
  const linked = await prisma.media.findMany({
    where: {
      OR: [
        { path: { startsWith: 'products/' } },
        { path: { startsWith: 'categories/' } },
        { productImages: { some: {} } },
        { categories: { some: {} } },
        { productVideos: { some: {} } },
      ],
    },
    select: { id: true, path: true, disk: true, postCovers: { select: { id: true } } },
  });
  // never touch files used by blog posts (cover or inline)
  const keep = new Set<bigint>();
  for (const m of linked) {
    if (m.postCovers.length) keep.add(m.id);
    const needle = `%"/${m.path}"%`;
    const inPost = await prisma.$queryRaw<{ c: bigint }[]>`SELECT COUNT(*) c FROM posts WHERE content LIKE ${needle}`;
    if (Number(inPost[0].c) > 0) keep.add(m.id);
  }
  const doomed = linked.filter((m) => !keep.has(m.id));
  if (keep.size) say(`keeping ${keep.size} media used by blog posts`);

  await prisma.$transaction(
    async (tx) => {
      await tx.productSpecValueOption.deleteMany();
      await tx.productSpecValue.deleteMany();
      await tx.categorySpec.deleteMany();
      await tx.specOption.deleteMany();
      await tx.spec.deleteMany();
      await tx.productImage.deleteMany();
      await tx.productTag.deleteMany();
      await tx.review.deleteMany();
      await tx.wishlist.deleteMany();
      await tx.orderItem.updateMany({ data: { productId: null, variantId: null } }); // keeps order snapshots (none today)
      await tx.productVariant.deleteMany();
      await tx.product.deleteMany();
      await tx.category.updateMany({ data: { parentId: null, imageId: null } });
      await tx.category.deleteMany();
      await tx.color.deleteMany();
      await tx.size.deleteMany();
      await tx.tag.deleteMany();
      await tx.media.deleteMany({ where: { id: { in: doomed.map((m) => m.id) } } });
    },
    { timeout: 120_000 },
  );
  // fresh ids for an empty catalogue (DDL → outside the transaction)
  for (const t of ['products', 'product_variants', 'product_images', 'product_tag', 'reviews', 'wishlists', 'categories', 'colors', 'sizes', 'tags', 'specs', 'spec_options', 'category_spec', 'product_spec_values', 'product_spec_value_option']) {
    await prisma.$executeRawUnsafe(`ALTER TABLE \`${t}\` AUTO_INCREMENT = 1`);
  }
  ok(`catalogue wiped (${doomed.length} demo media rows removed)`);
  return doomed.filter((m) => m.disk === 's3' && !newKeys.has(m.path)).map((m) => m.path);
}

async function insertCatalog(uploaded: Map<string, Uploaded>, coverPhoto: Map<number, string>) {
  await prisma.$transaction(
    async (tx) => {
      const admin = await tx.admin.findFirst({ orderBy: { id: 'asc' }, select: { id: true } });

      // ── media folders: products/images/<root>, categories ──
      const folderId = new Map<string, bigint>();
      const ensureFolder = async (p: string, name: string): Promise<bigint> => {
        const hit = folderId.get(p) ?? (await tx.mediaFolder.findUnique({ where: { path: p } }))?.id;
        if (hit) {
          await tx.mediaFolder.update({ where: { id: hit }, data: { name } });
          folderId.set(p, hit);
          return hit;
        }
        const segs = p.split('/');
        const parentId = segs.length > 1 ? folderId.get(segs.slice(0, -1).join('/')) ?? null : null;
        const row = await tx.mediaFolder.create({ data: { path: p, slug: segs.at(-1)!, name, parentId } });
        folderId.set(p, row.id);
        return row.id;
      };
      await ensureFolder('products', 'محصولات');
      await ensureFolder('products/images', 'تصاویر محصولات');
      await ensureFolder('categories', 'دسته‌بندی‌ها');
      for (const root of CATEGORIES) await ensureFolder(`products/images/${root.slug}`, root.name);

      // ── media rows ──
      const mediaId = new Map<string, bigint>();
      const addMedia = async (key: string, alt: string, title: string) => {
        const u = uploaded.get(key)!;
        const row = await tx.media.create({
          data: {
            folderId: folderId.get(key.slice(0, key.lastIndexOf('/')))!,
            adminId: admin?.id ?? null,
            disk: 's3',
            path: key,
            fileName: key.slice(key.lastIndexOf('/') + 1),
            originalName: u.originalName,
            extension: 'jpg',
            mimeType: 'image/jpeg',
            type: 'image',
            size: BigInt(u.size),
            width: u.width,
            height: u.height,
            blurDataUrl: u.blur,
            alt: alt.slice(0, 255),
            title: title.slice(0, 255),
          },
        });
        mediaId.set(key, row.id);
        return row.id;
      };
      const photoMedia = new Map<number, bigint>(); // photo number → media id (for category covers)
      for (const [n, key] of coverPhoto) {
        const c = flatCategories.find((x) => x.cover === n)!;
        photoMedia.set(n, await addMedia(key, `دستهٔ ${c.name}`, c.name));
      }
      for (const p of PRODUCTS) {
        for (const [j, n] of p.photos.entries()) {
          const key = productKey(p, j);
          const color = colorOfPhoto(p, n);
          photoMedia.set(n, await addMedia(key, color ? `${p.name} — ${COLORS[color].name}` : p.name, `${p.name} ${j + 1}`));
        }
      }

      // ── colours, sizes, tags ──
      const colorId = new Map<string, bigint>();
      for (const [i, [key, c]] of Object.entries(COLORS).entries()) {
        const row = await tx.color.create({ data: { key, name: c.name, hex: c.hex, sortOrder: i + 1 } });
        colorId.set(key, row.id);
      }
      const sizeId = new Map<string, bigint>();
      for (const [group, list] of Object.entries(SIZE_GROUPS)) {
        for (const [i, s] of list.entries()) {
          const row = await tx.size.create({ data: { sizeGroup: group, key: s.key, label: s.label, note: s.note ?? null, sortOrder: i + 1 } });
          sizeId.set(`${group}:${s.key}`, row.id);
        }
      }
      const tagId = new Map<string, bigint>();
      for (const [slug, name] of Object.entries(TAGS)) tagId.set(slug, (await tx.tag.create({ data: { slug, name } })).id);

      // ── categories ──
      const categoryId = new Map<string, bigint>();
      for (const [i, root] of CATEGORIES.entries()) {
        const parent = await tx.category.create({
          data: {
            slug: root.slug,
            name: root.name,
            tagline: root.tagline,
            description: root.description,
            accent: root.accent,
            imageId: photoMedia.get(root.cover)!,
            sortOrder: i + 1,
            metaTitle: root.name,
            metaDescription: root.description.slice(0, 500),
          },
        });
        categoryId.set(root.slug, parent.id);
        for (const [j, c] of (root.children ?? []).entries()) {
          const child = await tx.category.create({
            data: {
              slug: c.slug,
              name: c.name,
              tagline: c.tagline,
              description: c.description,
              accent: root.accent,
              parentId: parent.id,
              imageId: photoMedia.get(c.cover)!,
              sortOrder: j + 1,
              metaTitle: `${c.name} | ${root.name}`,
              metaDescription: c.description.slice(0, 500),
            },
          });
          categoryId.set(c.slug, child.id);
        }
      }

      // ── specs (attached to every root category → inherited by sub-categories) ──
      const spec = async (data: Prisma.SpecCreateInput, cats: string[]) => {
        const row = await tx.spec.create({ data });
        await tx.categorySpec.createMany({ data: cats.map((c) => ({ categoryId: categoryId.get(c)!, specId: row.id })) });
        return row;
      };
      const roots = CATEGORIES.map((c) => c.slug);
      const sMaterial = await spec({ title: 'جنس', description: 'مثلاً «بوکله»، «موهر»، «نخ پنبه»', type: 'text', sortOrder: 1 }, roots);
      const sSize = await spec({ title: 'سایز', description: 'بازهٔ سایز یا «فری‌سایز»، مثلاً «فری‌سایز ۳۶ تا ۴۱»', type: 'text', sortOrder: 2 }, roots);
      const sImported = await spec({ title: 'کالای وارداتی', type: 'checkbox', isFilterable: true, sortOrder: 3 }, roots);
      const sFeatures = await spec(
        {
          title: 'ویژگی‌ها',
          description: 'ویژگی‌های شاخص محصول — در فیلتر فروشگاه نمایش داده می‌شود',
          type: 'select',
          isMultiple: true,
          isFilterable: true,
          sortOrder: 4,
          options: { create: FEATURES.map((value, i) => ({ value, sortOrder: i })) },
        },
        roots,
      );
      const sThickness = await spec({ title: 'ضخامت', type: 'number', unit: 'دنیر', sortOrder: 5 }, ['tights']);
      const featureOption = new Map((await tx.specOption.findMany({ where: { specId: sFeatures.id } })).map((o) => [o.value, o.id]));

      // ── products ──
      for (const [i, p] of PRODUCTS.entries()) {
        const publishedAt = new Date(p.date);
        const product = await tx.product.create({
          data: {
            slug: p.slug,
            categoryId: categoryId.get(p.category)!,
            name: p.name,
            subtitle: p.subtitle,
            shortDescription: p.intro,
            description: descriptionHtml(p),
            audience: p.audience,
            price: p.price,
            highlights: p.highlights,
            status: 'active',
            metaTitle: p.name,
            metaDescription: `${p.name} — ${p.intro}`.slice(0, 500),
            publishedAt,
          },
        });
        // gallery
        await tx.productImage.createMany({
          data: p.photos.map((n, j) => {
            const color = colorOfPhoto(p, n);
            return { productId: product.id, mediaId: mediaId.get(productKey(p, j))!, colorId: color ? colorId.get(color)! : null, sortOrder: j };
          }),
        });
        // variants
        await tx.productVariant.createMany({
          data: variantsOf(p, i).map((v) => ({
            productId: product.id,
            colorId: v.color ? colorId.get(v.color)! : null,
            sizeId: v.size ? sizeId.get(v.size)! : null,
            sku: v.sku,
            stock: v.stock,
          })),
        });
        // tags — every imported product is new on the site
        const tags = [...new Set(['new', ...(p.tags ?? [])])];
        await tx.productTag.createMany({ data: tags.map((t) => ({ productId: product.id, tagId: tagId.get(t)! })) });
        // specs
        if (p.material) await tx.productSpecValue.create({ data: { productId: product.id, specId: sMaterial.id, valueText: p.material } });
        if (p.size) await tx.productSpecValue.create({ data: { productId: product.id, specId: sSize.id, valueText: p.size } });
        if (p.imported) await tx.productSpecValue.create({ data: { productId: product.id, specId: sImported.id, valueBoolean: true } });
        if (p.features?.length)
          await tx.productSpecValue.create({
            data: { productId: product.id, specId: sFeatures.id, options: { create: p.features.map((f) => ({ specOptionId: featureOption.get(f)! })) } },
          });
        if (p.thickness) await tx.productSpecValue.create({ data: { productId: product.id, specId: sThickness.id, valueNumber: p.thickness } });
      }
    },
    { timeout: 300_000, maxWait: 20_000 },
  );
}

/* ───────────────────────────── main ───────────────────────────── */

async function main() {
  validate();

  const cfg = storageConfig();
  say(`storage: ${cfg.endpoint} · bucket "${cfg.bucket}"`);
  if (!DRY && (await ensureBucket(false)) !== 'ok') throw new Error('bucket not reachable');

  const coverPhoto = new Map<number, string>(); // dedicated cover images 1-5
  for (const c of flatCategories) if (c.cover <= 5) coverPhoto.set(c.cover, coverKey(c.slug));
  const jobs = [
    ...[...coverPhoto].map(([n, key]) => ({ n, key })),
    ...PRODUCTS.flatMap((p) => p.photos.map((n, j) => ({ n, key: productKey(p, j) }))),
  ];
  const uploaded = await uploadAll(jobs);
  ok(`${DRY ? 'checked' : 'uploaded'} ${uploaded.size} images (${(([...uploaded.values()].reduce((s, u) => s + u.size, 0)) / 1048576).toFixed(1)} MB)`);

  if (DRY) {
    PRODUCTS.forEach((p, i) =>
      console.log(`  ${String(i + 1).padStart(2)} ${p.category.padEnd(20)} ${String(p.price).padStart(9)}  ${variantsOf(p, i).length}v ${p.photos.length}p  ${p.name}`),
    );
    return;
  }

  const staleKeys = await wipeCatalog(new Set(uploaded.keys()));
  await insertCatalog(uploaded, coverPhoto);
  ok(`inserted ${PRODUCTS.length} products into ${flatCategories.length} categories`);

  if (staleKeys.length) {
    await deleteObjects(staleKeys);
    ok(`removed ${staleKeys.length} demo files from the bucket`);
  }
}

main()
  .catch((e) => {
    console.error('✘', e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
