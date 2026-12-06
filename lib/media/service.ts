import 'server-only';
import { randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { Prisma, type Media, type MediaFolder, type MediaType } from '@prisma/client';
import { db } from '@/lib/db';
import { deleteObject, moveObject, putObject } from '@/lib/storage/s3';
import { sniff } from '@/lib/media/sniff';
import { fileNameFor, folderSlugError, isValidSegment, joinKey, slugSegment, withSuffix } from '@/lib/media/naming';
import { mediaUrl, type FolderDTO, type MediaDTO, type MediaKind, type MediaUsage } from '@/lib/media/types';

/* ───────────────────────────── errors & limits ───────────────────────────── */

export class MediaError extends Error {
  constructor(
    message: string,
    public status = 422,
    public details?: unknown,
  ) {
    super(message);
  }
}

const MB = 1024 * 1024;
const envMb = (name: string, fallback: number) => {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
};
export const LIMITS: Record<MediaKind, number> = {
  image: envMb('UPLOAD_MAX_IMAGE_MB', 10) * MB,
  video: envMb('UPLOAD_MAX_VIDEO_MB', 200) * MB,
  audio: envMb('UPLOAD_MAX_FILE_MB', 25) * MB,
  document: envMb('UPLOAD_MAX_FILE_MB', 25) * MB,
  other: envMb('UPLOAD_MAX_FILE_MB', 25) * MB,
};
export const MAX_REQUEST_BYTES = Math.max(...Object.values(LIMITS)) + 2 * MB;
const MAX_IMAGE_EDGE = 4000;

const faN = (n: number) => new Intl.NumberFormat('fa-IR').format(n);

/* ───────────────────────────── DTOs ───────────────────────────── */

export const toMediaDTO = (m: Media): MediaDTO => ({
  id: Number(m.id),
  folderId: m.folderId === null ? null : Number(m.folderId),
  path: m.path,
  url: mediaUrl(m.path),
  fileName: m.fileName,
  originalName: m.originalName,
  extension: m.extension,
  mimeType: m.mimeType,
  type: m.type,
  size: Number(m.size),
  width: m.width,
  height: m.height,
  blur: m.blurDataUrl,
  alt: m.alt ?? '',
  title: m.title ?? '',
  caption: m.caption ?? '',
  disk: m.disk,
  createdAt: m.createdAt.toISOString(),
  updatedAt: m.updatedAt.toISOString(),
});

const toFolderDTO = (f: MediaFolder & { _count: { media: number; children: number } }): FolderDTO => ({
  id: Number(f.id),
  parentId: f.parentId === null ? null : Number(f.parentId),
  name: f.name,
  slug: f.slug,
  path: f.path,
  mediaCount: f._count.media,
  childCount: f._count.children,
});

/* ───────────────────────────── folders ───────────────────────────── */

export async function listFolders(): Promise<FolderDTO[]> {
  const rows = await db.mediaFolder.findMany({
    orderBy: [{ name: 'asc' }],
    include: { _count: { select: { media: true, children: true } } },
  });
  return rows.map(toFolderDTO);
}

async function folderOrThrow(id: bigint) {
  const f = await db.mediaFolder.findUnique({ where: { id } });
  if (!f) throw new MediaError('پوشه پیدا نشد.', 404);
  return f;
}

export async function createFolder(input: { name: string; slug?: string; parentId: bigint | null }) {
  const name = input.name.trim().slice(0, 100);
  if (name.length < 1) throw new MediaError('نام پوشه را وارد کنید.', 422, { name: 'نام پوشه لازم است.' });
  const slug = (input.slug ? slugSegment(input.slug) : '') || slugSegment(name);
  const parent = input.parentId ? await folderOrThrow(input.parentId) : null;
  const err = folderSlugError(slug, !parent);
  if (err) throw new MediaError(err, 422, { slug: err });
  const path = joinKey(parent?.path, slug);
  if (path.length > 255) throw new MediaError('مسیر پوشه بیش از حد طولانی است.');
  if (await db.mediaFolder.findUnique({ where: { path } })) throw new MediaError('پوشه‌ای با این نامک در این مسیر وجود دارد.', 409, { slug: 'تکراری است' });
  try {
    const f = await db.mediaFolder.create({
      data: { name, slug, path, parentId: parent?.id ?? null },
      include: { _count: { select: { media: true, children: true } } },
    });
    return toFolderDTO(f);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new MediaError('پوشه‌ای با این نامک وجود دارد.', 409);
    throw e;
  }
}

/** rename (display name / slug) and/or move a folder; physically relocates every file below it */
export async function updateFolder(id: bigint, input: { name?: string; slug?: string; parentId?: bigint | null }) {
  const folder = await folderOrThrow(id);
  const name = input.name !== undefined ? input.name.trim().slice(0, 100) : folder.name;
  if (!name) throw new MediaError('نام پوشه را وارد کنید.', 422, { name: 'نام پوشه لازم است.' });
  const slug = input.slug !== undefined ? slugSegment(input.slug) : folder.slug;
  const parentId = input.parentId !== undefined ? input.parentId : folder.parentId;

  const parent = parentId ? await folderOrThrow(parentId) : null;
  if (parent && (parent.id === folder.id || parent.path === folder.path || parent.path.startsWith(`${folder.path}/`)))
    throw new MediaError('یک پوشه نمی‌تواند داخل خودش یا زیرپوشه‌هایش منتقل شود.');
  const err = folderSlugError(slug, !parent);
  if (err) throw new MediaError(err, 422, { slug: err });

  const newPath = joinKey(parent?.path, slug);
  if (newPath === folder.path) {
    await db.mediaFolder.update({ where: { id }, data: { name } });
    return { moved: 0, failed: 0 };
  }
  if (await db.mediaFolder.findUnique({ where: { path: newPath } })) throw new MediaError('پوشه‌ای با این مسیر وجود دارد.', 409, { slug: 'تکراری است' });

  const oldPrefix = `${folder.path}/`;
  const files = await db.media.findMany({ where: { path: { startsWith: oldPrefix }, disk: 's3' }, select: { id: true, path: true } });
  if (files.length > 2000) throw new MediaError(`این پوشه ${faN(files.length)} فایل دارد؛ جابه‌جایی بیش از ۲۰۰۰ فایل در یک مرحله ممکن نیست.`);

  // 1) folder tree paths (DB, atomic)
  const subtree = await db.mediaFolder.findMany({ where: { path: { startsWith: oldPrefix } } });
  await db.$transaction([
    db.mediaFolder.update({ where: { id }, data: { name, slug, parentId: parent?.id ?? null, path: newPath } }),
    ...subtree.map((f) => db.mediaFolder.update({ where: { id: f.id }, data: { path: newPath + f.path.slice(folder.path.length) } })),
  ]);

  // 2) objects (per file: copy → row → delete old → rewrite inline links)
  let failed = 0;
  for (const f of files) {
    try {
      await relocate(f.id, f.path, newPath + f.path.slice(folder.path.length));
    } catch (e) {
      failed++;
      console.error('[media] relocate failed', f.path, e);
    }
  }
  return { moved: files.length - failed, failed };
}

export async function deleteFolder(id: bigint) {
  const f = await db.mediaFolder.findUnique({ where: { id }, include: { _count: { select: { media: true, children: true } } } });
  if (!f) throw new MediaError('پوشه پیدا نشد.', 404);
  if (f._count.children) throw new MediaError(`«${f.name}» ${faN(f._count.children)} زیرپوشه دارد؛ ابتدا آن‌ها را حذف یا منتقل کنید.`, 409);
  if (f._count.media) throw new MediaError(`«${f.name}» ${faN(f._count.media)} فایل دارد؛ ابتدا فایل‌ها را حذف یا منتقل کنید.`, 409);
  await db.mediaFolder.delete({ where: { id } });
}

/* ───────────────────────────── listing ───────────────────────────── */

export async function listMedia(opts: {
  folderId: bigint | null | 'all';
  q?: string;
  type?: MediaKind | null;
  page?: number;
  take?: number;
  sort?: 'newest' | 'oldest' | 'name' | 'size';
}) {
  const take = Math.min(120, Math.max(1, opts.take ?? 48));
  const page = Math.max(1, opts.page ?? 1);
  const q = (opts.q ?? '').trim().slice(0, 100);
  const where: Prisma.MediaWhereInput = {
    ...(opts.folderId === 'all' ? {} : { folderId: opts.folderId }),
    ...(opts.type ? { type: opts.type as MediaType } : {}),
    ...(q
      ? { OR: [{ originalName: { contains: q } }, { fileName: { contains: q } }, { title: { contains: q } }, { alt: { contains: q } }, { path: { contains: q } }] }
      : {}),
  };
  const orderBy: Prisma.MediaOrderByWithRelationInput[] =
    opts.sort === 'oldest' ? [{ id: 'asc' }] : opts.sort === 'name' ? [{ fileName: 'asc' }] : opts.sort === 'size' ? [{ size: 'desc' }] : [{ id: 'desc' }];
  const [rows, total] = await Promise.all([db.media.findMany({ where, orderBy, skip: (page - 1) * take, take }), db.media.count({ where })]);
  return { items: rows.map(toMediaDTO), total, page, pages: Math.max(1, Math.ceil(total / take)) };
}

export async function getMedia(id: bigint) {
  const m = await db.media.findUnique({ where: { id } });
  if (!m) throw new MediaError('فایل پیدا نشد.', 404);
  return m;
}

/* ───────────────────────────── upload ───────────────────────────── */

async function uniqueKey(folderPath: string | null, fileName: string) {
  let candidate = fileName;
  for (let n = 2; n < 500; n++) {
    const key = joinKey(folderPath, candidate);
    if (!(await db.media.findUnique({ where: { path: key }, select: { id: true } }))) return { key, fileName: candidate };
    candidate = withSuffix(fileName, n);
  }
  candidate = withSuffix(fileName, Number.parseInt(randomBytes(3).toString('hex'), 16));
  return { key: joinKey(folderPath, candidate), fileName: candidate };
}

async function processImage(buf: Buffer, ext: string) {
  // GIF (animation) / AVIF are stored untouched; everything else is decoded,
  // auto-oriented, bounded and re-encoded — which also strips EXIF/GPS data.
  const meta = await sharp(buf, { animated: ext === 'gif', failOn: 'error' }).metadata();
  if (!meta.width || !meta.height) throw new MediaError('فایل تصویر معتبر نیست.');
  let out = buf;
  let width = meta.width;
  let height = meta.pageHeight ?? meta.height;
  if (ext === 'jpg' || ext === 'png' || ext === 'webp') {
    let img = sharp(buf, { failOn: 'error' }).rotate();
    if (Math.max(meta.width, meta.height) > MAX_IMAGE_EDGE) img = img.resize(MAX_IMAGE_EDGE, MAX_IMAGE_EDGE, { fit: 'inside', withoutEnlargement: true });
    img = ext === 'jpg' ? img.jpeg({ quality: 88, mozjpeg: true }) : ext === 'png' ? img.png({ compressionLevel: 9 }) : img.webp({ quality: 88 });
    const res = await img.toBuffer({ resolveWithObject: true });
    out = res.data;
    width = res.info.width;
    height = res.info.height;
  }
  const blur = await sharp(out, { failOn: 'none' })
    .resize(16, 16, { fit: 'inside' })
    .webp({ quality: 40 })
    .toBuffer()
    .then((b) => `data:image/webp;base64,${b.toString('base64')}`)
    .catch(() => null);
  return { out, width, height, blur };
}

export async function uploadFile(file: File, folderId: bigint | null, adminId: bigint | null) {
  if (!file.size) throw new MediaError('فایل خالی است.');
  const folder = folderId ? await folderOrThrow(folderId) : null;
  const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  const kind = sniff(head);
  if (!kind) throw new MediaError('نوع این فایل پشتیبانی نمی‌شود (مجاز: JPG، PNG، WEBP، GIF، AVIF، MP4، WEBM، MOV، MP3، WAV، OGG، PDF).', 415);
  if (file.size > LIMITS[kind.type]) throw new MediaError(`حجم فایل بیش از حد مجاز (${faN(Math.round(LIMITS[kind.type] / MB))} مگابایت) است.`, 413);

  let body: Buffer = Buffer.from(await file.arrayBuffer());
  let width: number | null = null;
  let height: number | null = null;
  let blur: string | null = null;
  if (kind.type === 'image') {
    const img = await processImage(body, kind.ext).catch((e) => {
      throw e instanceof MediaError ? e : new MediaError('فایل تصویر معتبر نیست یا آسیب دیده است.');
    });
    body = img.out;
    width = img.width;
    height = img.height;
    blur = img.blur;
  }

  const original = (file.name || `file.${kind.ext}`).slice(0, 255);
  const base = fileNameFor(original, kind.ext, `${kind.type}-${randomBytes(4).toString('hex')}`);
  const title = original.replace(/\.[^.]+$/, '').slice(0, 255);

  // claim a unique key (retry on the rare concurrent-upload collision)
  for (let attempt = 0; attempt < 3; attempt++) {
    const { key, fileName } = await uniqueKey(folder?.path ?? null, attempt ? withSuffix(base, Date.now() % 100000) : base);
    let row: Media;
    try {
      row = await db.media.create({
        data: {
          folderId: folder?.id ?? null,
          adminId,
          disk: 's3',
          path: key,
          fileName,
          originalName: original,
          extension: kind.ext,
          mimeType: kind.mime,
          type: kind.type,
          size: BigInt(body.byteLength),
          width,
          height,
          blurDataUrl: blur,
          title,
          alt: kind.type === 'image' ? title : null,
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') continue;
      throw e;
    }
    try {
      await putObject(key, body, kind.mime);
    } catch (e) {
      await db.media.delete({ where: { id: row.id } }).catch(() => null);
      console.error('[media] upload to storage failed', e);
      throw new MediaError('ذخیرهٔ فایل در فضای ابری ناموفق بود؛ دوباره تلاش کنید.', 502);
    }
    return row;
  }
  throw new MediaError('ثبت فایل ناموفق بود؛ دوباره تلاش کنید.', 409);
}

/* ───────────────────────────── edit / rename / move ───────────────────────────── */

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) || null : undefined);

export async function updateMediaMeta(id: bigint, input: { alt?: unknown; title?: unknown; caption?: unknown }) {
  await getMedia(id);
  return db.media.update({
    where: { id },
    data: { alt: clean(input.alt, 255), title: clean(input.title, 255), caption: clean(input.caption, 1000) },
  });
}

/** rewrites quoted references ("/old/key") inside rich-text HTML after a file moves */
async function rewriteContent(oldPath: string, newPath: string) {
  const from = `"${mediaUrl(oldPath)}"`;
  const to = `"${mediaUrl(newPath)}"`;
  const like = `%${from}%`;
  await db.$executeRaw`UPDATE posts SET content = REPLACE(content, ${from}, ${to}) WHERE content LIKE ${like}`;
  await db.$executeRaw`UPDATE products SET description = REPLACE(description, ${from}, ${to}) WHERE description LIKE ${like}`;
}

/** copy → update row → delete old object → fix inline links */
async function relocate(id: bigint, from: string, to: string, extra: Prisma.MediaUpdateInput = {}) {
  if (from === to) {
    if (Object.keys(extra).length) await db.media.update({ where: { id }, data: extra });
    return;
  }
  await moveObjectSafe(from, to);
  try {
    await db.media.update({ where: { id }, data: { path: to, ...extra } });
  } catch (e) {
    await moveObjectSafe(to, from).catch(() => null); // roll the object back
    throw e;
  }
  await rewriteContent(from, to);
}

async function moveObjectSafe(from: string, to: string) {
  await moveObject(from, to);
}

export async function renameMedia(id: bigint, stem: string) {
  const m = await getMedia(id);
  if (m.disk !== 's3') throw new MediaError('فایل‌های پیش‌فرض سیستم قابل تغییر نام نیستند.');
  const clean = slugSegment(stem, 80);
  if (!clean || !isValidSegment(clean)) throw new MediaError('نام فایل فقط می‌تواند شامل حروف انگلیسی کوچک، عدد و خط تیره باشد.', 422, { fileName: 'نام نامعتبر' });
  const fileName = `${clean}.${m.extension}`;
  if (fileName === m.fileName) return m;
  const folderPath = m.path.includes('/') ? m.path.slice(0, m.path.lastIndexOf('/')) : null;
  const key = joinKey(folderPath, fileName);
  if (await db.media.findUnique({ where: { path: key }, select: { id: true } })) throw new MediaError('فایلی با این نام در همین پوشه وجود دارد.', 409, { fileName: 'تکراری است' });
  await relocate(m.id, m.path, key, { fileName });
  return getMedia(id);
}

export async function moveMedia(ids: bigint[], folderId: bigint | null) {
  const folder = folderId ? await folderOrThrow(folderId) : null;
  const rows = await db.media.findMany({ where: { id: { in: ids } } });
  let moved = 0;
  const errors: string[] = [];
  for (const m of rows) {
    if (m.folderId === (folder?.id ?? null)) continue;
    if (m.disk !== 's3') {
      await db.media.update({ where: { id: m.id }, data: { folderId: folder?.id ?? null } });
      moved++;
      continue;
    }
    try {
      const { key, fileName } = await uniqueKey(folder?.path ?? null, m.fileName);
      await relocate(m.id, m.path, key, { fileName, folder: folder ? { connect: { id: folder.id } } : { disconnect: true } });
      moved++;
    } catch (e) {
      console.error('[media] move failed', m.path, e);
      errors.push(m.fileName);
    }
  }
  return { moved, errors };
}

/* ───────────────────────────── usage & delete ───────────────────────────── */

export async function mediaUsage(id: bigint): Promise<MediaUsage> {
  const m = await getMedia(id);
  const needle = `%"${mediaUrl(m.path)}"%`;
  const [gallery, videos, cats, covers, postRefs, productRefs] = await Promise.all([
    db.productImage.findMany({ where: { mediaId: id }, select: { product: { select: { id: true, name: true } } } }),
    db.product.findMany({ where: { videoId: id }, select: { id: true, name: true } }),
    db.category.findMany({ where: { imageId: id }, select: { id: true, name: true } }),
    db.post.findMany({ where: { coverId: id }, select: { id: true, title: true } }),
    db.$queryRaw<{ id: bigint; title: string }[]>`SELECT id, title FROM posts WHERE content LIKE ${needle} LIMIT 50`,
    db.$queryRaw<{ id: bigint; name: string }[]>`SELECT id, name FROM products WHERE description LIKE ${needle} LIMIT 50`,
  ]);
  const uniqGallery = [...new Map(gallery.map((g) => [g.product.id, g.product])).values()];
  return {
    products: [
      ...uniqGallery.map((p) => ({ id: Number(p.id), name: p.name, as: 'gallery' as const })),
      ...videos.map((p) => ({ id: Number(p.id), name: p.name, as: 'video' as const })),
      ...productRefs.map((p) => ({ id: Number(p.id), name: p.name, as: 'content' as const })),
    ],
    categories: cats.map((c) => ({ id: Number(c.id), name: c.name })),
    posts: [
      ...covers.map((p) => ({ id: Number(p.id), title: p.title, as: 'cover' as const })),
      ...postRefs.map((p) => ({ id: Number(p.id), title: p.title, as: 'content' as const })),
    ],
    blocking: uniqGallery.length + videos.length + cats.length + covers.length,
    inline: postRefs.length + productRefs.length,
  };
}

export async function deleteMedia(ids: bigint[], force = false) {
  const deleted: number[] = [];
  const blocked: { id: number; name: string; reason: string; canForce: boolean }[] = [];
  for (const id of ids) {
    const m = await db.media.findUnique({ where: { id } });
    if (!m) continue;
    const usage = await mediaUsage(id);
    if (usage.blocking > 0) {
      const where = [
        ...usage.products.filter((p) => p.as !== 'content').map((p) => `محصول «${p.name}»`),
        ...usage.categories.map((c) => `دستهٔ «${c.name}»`),
        ...usage.posts.filter((p) => p.as === 'cover').map((p) => `نوشتهٔ «${p.title}»`),
      ];
      blocked.push({ id: Number(id), name: m.fileName, reason: `در ${where.slice(0, 3).join('، ')}${where.length > 3 ? ' و …' : ''} استفاده شده است.`, canForce: false });
      continue;
    }
    if (usage.inline > 0 && !force) {
      blocked.push({ id: Number(id), name: m.fileName, reason: `داخل متن ${faN(usage.inline)} محتوا درج شده است.`, canForce: true });
      continue;
    }
    try {
      await db.media.delete({ where: { id } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003') {
        blocked.push({ id: Number(id), name: m.fileName, reason: 'در بخش دیگری استفاده شده است.', canForce: false });
        continue;
      }
      throw e;
    }
    if (m.disk === 's3') await deleteObject(m.path).catch((e) => console.error('[media] orphan object left in storage', m.path, e));
    deleted.push(Number(id));
  }
  return { deleted, blocked };
}

/** media ids that exist (and optionally match a kind) — for validating form payloads */
export async function existingMediaIds(ids: bigint[], type?: MediaKind) {
  if (!ids.length) return new Set<bigint>();
  const rows = await db.media.findMany({ where: { id: { in: ids }, ...(type ? { type: type as MediaType } : {}) }, select: { id: true } });
  return new Set(rows.map((r) => r.id));
}
