import { getObject } from '@/lib/storage/s3';
import { isSafeKey } from '@/lib/media/naming';
import { MIME_BY_EXT } from '@/lib/media/sniff';

/**
 * Streams media-library files from the private bucket under the site's own
 * domain. next.config.ts rewrites /<folder>/<file.ext> here, so a file stored
 * as "products/images/sock.webp" is reachable at https://site/products/images/sock.webp.
 *
 *  • only well-formed keys with an allowlisted extension are served
 *  • Content-Type comes from the extension allowlist, never from storage metadata
 *  • HTTP Range (video seeking) and If-None-Match (304) are passed through
 */
export const dynamic = 'force-dynamic';

const notFound = () => new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=60' } });

async function serve(req: Request, params: Promise<{ key: string[] }>, headOnly: boolean) {
  const parts = (await params).key.map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return '';
    }
  });
  if (!isSafeKey(parts)) return notFound();
  const key = parts.join('/');
  const ext = key.slice(key.lastIndexOf('.') + 1);
  const type = MIME_BY_EXT[ext];
  if (!type) return notFound();

  let obj;
  try {
    obj = await getObject(key, { range: req.headers.get('range'), ifNoneMatch: req.headers.get('if-none-match') });
  } catch (e) {
    console.error('[media-files] storage error', key, e);
    return new Response('Storage unavailable', { status: 502 });
  }
  if (!obj) return notFound();

  const headers = new Headers({
    'Content-Type': type,
    'Cache-Control': 'public, max-age=2592000, stale-while-revalidate=86400',
    'Accept-Ranges': 'bytes',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox",
    'Cross-Origin-Resource-Policy': 'same-site',
  });
  if (obj.etag) headers.set('ETag', obj.etag);
  if (obj.lastModified) headers.set('Last-Modified', obj.lastModified.toUTCString());
  if (obj.status === 304) return new Response(null, { status: 304, headers });
  if (obj.contentLength !== undefined) headers.set('Content-Length', String(obj.contentLength));
  if (obj.contentRange) headers.set('Content-Range', obj.contentRange);
  if (headOnly) {
    await obj.body?.cancel().catch(() => null);
    return new Response(null, { status: obj.status, headers });
  }
  return new Response(obj.body, { status: obj.status, headers });
}

export function GET(req: Request, ctx: { params: Promise<{ key: string[] }> }) {
  return serve(req, ctx.params, false);
}

export function HEAD(req: Request, ctx: { params: Promise<{ key: string[] }> }) {
  return serve(req, ctx.params, true);
}
