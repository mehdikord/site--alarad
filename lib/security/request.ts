import 'server-only';
import { headers } from 'next/headers';

const trustProxy = () => process.env.TRUST_PROXY !== 'false';

function ipFrom(h: Headers) {
  // behind a reverse proxy (nginx / ArvanCloud CDN) the left-most X-Forwarded-For
  // entry is the client; set TRUST_PROXY=false when the app is exposed directly.
  const fwd = trustProxy() ? h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip')?.trim() : null;
  const ip = fwd || 'unknown';
  return /^[0-9a-fA-F:.]{2,45}$/.test(ip) ? ip : 'unknown';
}

/** client IP inside server actions / server components */
export async function clientIp() {
  return ipFrom(await headers());
}

/** client IP inside route handlers */
export const requestIp = (req: Request) => ipFrom(req.headers);

/**
 * CSRF guard for cookie-authenticated JSON/multipart route handlers.
 * (Server Actions already get an Origin check from Next.js.)
 */
export function isSameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (origin) {
    const host = (trustProxy() && req.headers.get('x-forwarded-host')?.split(',')[0]?.trim()) || req.headers.get('host');
    try {
      return !!host && new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  const site = req.headers.get('sec-fetch-site');
  return !site || site === 'same-origin' || site === 'none';
}
