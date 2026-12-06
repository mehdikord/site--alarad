import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic'; // reads the database — never built statically

const base = (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const url = (path: string) => `${base}${path.split('/').map(encodeURIComponent).join('/')}`;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [products, categories, posts, postCategories] = await Promise.all([
    db.product.findMany({ where: { status: 'active', category: { isActive: true } }, select: { slug: true, updatedAt: true } }),
    db.category.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    db.post.findMany({ where: { status: 'published', publishedAt: { lte: now } }, select: { slug: true, updatedAt: true } }),
    db.postCategory.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
  ]);
  return [
    { url: url('/'), changeFrequency: 'daily', priority: 1 },
    { url: url('/shop'), changeFrequency: 'daily', priority: 0.9 },
    { url: url('/blog'), changeFrequency: 'weekly', priority: 0.7 },
    { url: url('/about'), changeFrequency: 'yearly', priority: 0.3 },
    { url: url('/contact'), changeFrequency: 'yearly', priority: 0.3 },
    { url: url('/terms'), changeFrequency: 'yearly', priority: 0.2 },
    { url: url('/help'), changeFrequency: 'monthly', priority: 0.3 },
    ...categories.map((c) => ({ url: url(`/shop/${c.slug}`), lastModified: c.updatedAt, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...products.map((p) => ({ url: url(`/product/${p.slug}`), lastModified: p.updatedAt, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...postCategories.map((c) => ({ url: url(`/blog/category/${c.slug}`), lastModified: c.updatedAt, changeFrequency: 'weekly' as const, priority: 0.5 })),
    ...posts.map((p) => ({ url: url(`/blog/${p.slug}`), lastModified: p.updatedAt, changeFrequency: 'monthly' as const, priority: 0.6 })),
  ];
}
