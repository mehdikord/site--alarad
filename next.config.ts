import type { NextConfig } from 'next';
import path from 'node:path';

const isProd = process.env.NODE_ENV === 'production';

/** extensions served from the media library (keep in sync with lib/media/sniff.ts → MIME_BY_EXT) */
const MEDIA_EXT = 'jpe?g|png|gif|webp|avif|mp4|m4v|mov|webm|mp3|m4a|wav|ogg|pdf';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
  ...(isProd ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }] : []),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: path.join(__dirname),
  poweredByHeader: false,
  images: {
    formats: ['image/webp'],
    qualities: [60, 70, 75, 80, 82, 85, 88],
    deviceSizes: [360, 420, 640, 768, 1024, 1280, 1600],
    imageSizes: [64, 96, 160, 240, 320, 480],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/admins/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ];
  },
  async redirects() {
    // the customer panel moved from /account to /users
    return [
      { source: '/account', destination: '/users', permanent: true },
      { source: '/account/orders/:code', destination: '/users/orders/:code', permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [],
      // runs after /public and app routes are matched — a media file
      // "products/images/sock.webp" is served at /products/images/sock.webp
      afterFiles: [
        { source: `/:file([^/]+\\.(?:${MEDIA_EXT}))`, destination: '/media-files/:file' },
        { source: `/:dir+/:file([^/]+\\.(?:${MEDIA_EXT}))`, destination: '/media-files/:dir+/:file' },
      ],
      fallback: [],
    };
  },
};

export default nextConfig;
