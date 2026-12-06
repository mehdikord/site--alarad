/**
 * Object keys double as public URL paths (/<folder path>/<file name>), so every
 * segment is restricted to lowercase latin letters, digits, "-", "_" and ".":
 * no traversal ("..", "/"), no encoding surprises, no case-collisions.
 */

/** first-level names that would shadow the app's own static paths */
export const RESERVED_ROOT = new Set([
  '_next',
  'api',
  'images',
  'fonts',
  'media-files',
  'admins',
  'favicon.svg',
  'og.jpg',
  'robots.txt',
  'sitemap.xml',
  'manifest.json',
]);

const SEGMENT_RE = /^[a-z0-9](?:[a-z0-9_-]*[a-z0-9])?$/;
export const FILE_RE = /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?\.[a-z0-9]{2,5}$/;

/** "Summer Photos!" → "summer-photos"; non-latin → "" (caller decides a fallback) */
export function slugSegment(input: string, max = 60) {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[\s_.]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, max)
    .replace(/-$/, '');
}

export const isValidSegment = (s: string) => SEGMENT_RE.test(s) && s.length <= 100;

/** validates a folder slug at a given depth */
export function folderSlugError(slug: string, isRoot: boolean): string | null {
  if (!slug) return 'نامک پوشه لازم است (حروف انگلیسی کوچک، عدد و خط تیره).';
  if (!isValidSegment(slug)) return 'نامک فقط می‌تواند شامل حروف انگلیسی کوچک، عدد، - و _ باشد.';
  if (isRoot && RESERVED_ROOT.has(slug)) return `«${slug}» نام رزرو‌شدهٔ سیستم است؛ نام دیگری انتخاب کنید.`;
  return null;
}

/** "My Photo (1).JPG" + "jpg" → "my-photo-1.jpg"; Persian names fall back to a short random stem */
export function fileNameFor(original: string, ext: string, fallbackStem: string) {
  const stem = slugSegment(original.replace(/\.[^.]+$/, ''), 80) || fallbackStem;
  return `${stem}.${ext}`;
}

/** "a.jpg" → "a-2.jpg" */
export function withSuffix(fileName: string, n: number) {
  const dot = fileName.lastIndexOf('.');
  return `${fileName.slice(0, dot)}-${n}${fileName.slice(dot)}`;
}

export const joinKey = (folderPath: string | null | undefined, fileName: string) => (folderPath ? `${folderPath}/${fileName}` : fileName);

/** a request path is a plausible object key (every segment safe, allowed extension) */
export function isSafeKey(parts: string[]) {
  if (!parts.length || parts.length > 12) return false;
  const file = parts[parts.length - 1];
  return FILE_RE.test(file) && parts.slice(0, -1).every(isValidSegment);
}
