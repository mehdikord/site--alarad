/* Client-safe media-library shapes & helpers (no server imports here). */

export type MediaKind = 'image' | 'video' | 'audio' | 'document' | 'other';

export interface MediaDTO {
  id: number;
  folderId: number | null;
  /** object key, e.g. products/images/sock.webp */
  path: string;
  /** public URL on this site, e.g. /products/images/sock.webp */
  url: string;
  fileName: string;
  originalName: string;
  extension: string;
  mimeType: string;
  type: MediaKind;
  size: number;
  width: number | null;
  height: number | null;
  blur: string | null;
  alt: string;
  title: string;
  caption: string;
  disk: string;
  createdAt: string;
  updatedAt: string;
}

export interface FolderDTO {
  id: number;
  parentId: number | null;
  name: string;
  slug: string;
  path: string;
  mediaCount: number;
  childCount: number;
}

export interface MediaUsage {
  products: { id: number; name: string; as: 'gallery' | 'video' | 'content' }[];
  categories: { id: number; name: string }[];
  posts: { id: number; title: string; as: 'cover' | 'content' }[];
  /** usages that block deletion (gallery, video, cover, category image) */
  blocking: number;
  /** inline references inside rich-text content */
  inline: number;
}

/** public URL of an object key (keys are latin-safe, see lib/media/naming.ts) */
export const mediaUrl = (path: string) => `/${path.replace(/^\/+/, '')}`;

export const KIND_LABEL: Record<MediaKind, string> = {
  image: 'تصویر',
  video: 'ویدیو',
  audio: 'صوت',
  document: 'سند',
  other: 'فایل',
};

/** what an upload input / picker accepts per kind */
export const ACCEPT: Record<'image' | 'video' | 'any', string> = {
  image: 'image/jpeg,image/png,image/webp,image/gif,image/avif',
  video: 'video/mp4,video/webm,video/quicktime',
  any: 'image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime,audio/mpeg,audio/wav,audio/ogg,application/pdf',
};

const faNum = new Intl.NumberFormat('fa-IR');
export function formatBytes(n: number) {
  if (n < 1024) return `${faNum.format(n)} بایت`;
  if (n < 1024 * 1024) return `${faNum.format(Math.round(n / 1024))} کیلوبایت`;
  if (n < 1024 * 1024 * 1024) return `${new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(n / 1024 / 1024)} مگابایت`;
  return `${new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(n / 1024 / 1024 / 1024)} گیگابایت`;
}
