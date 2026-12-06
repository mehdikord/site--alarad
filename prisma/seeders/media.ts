import fs from 'node:fs';
import path from 'node:path';
import { prisma } from './client';
import { objectExists, putObject } from '../../lib/storage/s3-core';

/** standard media-library folders: [path, display name] — parents first */
export const MEDIA_FOLDERS: [string, string][] = [
  ['products', 'محصولات'],
  ['products/images', 'تصاویر محصولات'],
  ['products/videos', 'ویدیوهای محصولات'],
  ['categories', 'دسته‌بندی‌ها'],
  ['blog', 'وبلاگ'],
  ['editor', 'محتوای ویرایشگر'],
];

/** creates the folder (and its parents) if missing; returns its id */
export async function ensureFolder(folderPath: string, name?: string): Promise<bigint> {
  const existing = await prisma.mediaFolder.findUnique({ where: { path: folderPath } });
  if (existing) return existing.id;
  const segments = folderPath.split('/');
  const slug = segments.at(-1)!;
  const parentId = segments.length > 1 ? await ensureFolder(segments.slice(0, -1).join('/')) : null;
  const label = name ?? MEDIA_FOLDERS.find(([p]) => p === folderPath)?.[1] ?? slug;
  const row = await prisma.mediaFolder.create({ data: { path: folderPath, slug, name: label, parentId } });
  return row.id;
}

const MIME: Record<string, string> = { webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', avif: 'image/avif', mp4: 'video/mp4' };

/**
 * Uploads a bundled local file to object storage (skipped when the object already
 * exists) and registers it in the media library. Idempotent on `key`.
 */
export async function importAsset(
  localFile: string,
  key: string,
  meta: { folderId: bigint; width?: number; height?: number; blur?: string; alt?: string | null },
) {
  const existing = await prisma.media.findUnique({ where: { path: key } });
  if (existing) return existing;
  if (!fs.existsSync(localFile)) return null;
  const body = fs.readFileSync(localFile);
  const fileName = path.posix.basename(key);
  const extension = fileName.split('.').pop()!.toLowerCase();
  const mimeType = MIME[extension] ?? 'application/octet-stream';
  if (!(await objectExists(key))) await putObject(key, body, mimeType);
  return prisma.media.create({
    data: {
      folderId: meta.folderId,
      disk: 's3',
      path: key,
      fileName,
      originalName: path.basename(localFile),
      extension,
      mimeType,
      type: mimeType.startsWith('video/') ? 'video' : 'image',
      size: BigInt(body.length),
      width: meta.width ?? null,
      height: meta.height ?? null,
      blurDataUrl: meta.blur ?? null,
      alt: meta.alt ?? null,
    },
  });
}
