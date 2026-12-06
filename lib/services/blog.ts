import 'server-only';
import { cache } from 'react';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { mediaUrl } from '@/lib/media/types';
import { excerptOf } from '@/lib/content/sanitize';

export interface PostCard {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover: { src: string; blur: string | null; alt: string } | null;
  category: { slug: string; name: string } | null;
  author: string | null;
  readingTime: number;
  publishedAt: string;
  isFeatured: boolean;
}

/** a post is public when published and its publish time has passed (future = scheduled) */
const visible = (): Prisma.PostWhereInput => ({ status: 'published', publishedAt: { lte: new Date() } });

const cardSelect = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  content: true,
  readingTime: true,
  publishedAt: true,
  isFeatured: true,
  category: { select: { slug: true, name: true, isActive: true } },
  author: { select: { name: true } },
  cover: { select: { path: true, blurDataUrl: true, alt: true } },
} satisfies Prisma.PostSelect;

type CardRow = Prisma.PostGetPayload<{ select: typeof cardSelect }>;

function toCard(p: CardRow): PostCard {
  return {
    id: String(p.id),
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt || excerptOf(p.content, 200),
    cover: p.cover ? { src: mediaUrl(p.cover.path), blur: p.cover.blurDataUrl, alt: p.cover.alt || p.title } : null,
    category: p.category && p.category.isActive ? { slug: p.category.slug, name: p.category.name } : null,
    author: p.author?.name ?? null,
    readingTime: p.readingTime,
    publishedAt: (p.publishedAt ?? new Date()).toISOString(),
    isFeatured: p.isFeatured,
  };
}

/** active blog categories that have at least one visible post */
export const getBlogCategories = cache(async () => {
  const rows = await db.postCategory.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    select: { id: true, slug: true, name: true, description: true, metaTitle: true, metaDescription: true, _count: { select: { posts: { where: visible() } } } },
  });
  return rows.filter((c) => c._count.posts > 0).map((c) => ({ ...c, id: String(c.id), count: c._count.posts }));
});

export async function getBlogCategory(slug: string) {
  return db.postCategory.findFirst({ where: { slug, isActive: true } });
}

export const PER_PAGE = 9;

export async function listPosts({ categoryId, page = 1 }: { categoryId?: bigint; page?: number }) {
  const where: Prisma.PostWhereInput = { ...visible(), ...(categoryId ? { postCategoryId: categoryId } : {}) };
  const [rows, total] = await Promise.all([
    db.post.findMany({ where, orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * PER_PAGE, take: PER_PAGE, select: cardSelect }),
    db.post.count({ where }),
  ]);
  return { posts: rows.map(toCard), total, pages: Math.max(1, Math.ceil(total / PER_PAGE)) };
}

/** most recent featured post (shown large on the first blog page) */
export async function featuredPost() {
  const row = await db.post.findFirst({ where: { ...visible(), isFeatured: true }, orderBy: { publishedAt: 'desc' }, select: cardSelect });
  return row ? toCard(row) : null;
}

export async function latestPosts(take = 3) {
  const rows = await db.post.findMany({ where: visible(), orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }], take, select: cardSelect });
  return rows.map(toCard);
}

export const getPost = cache(async (slug: string) => {
  const p = await db.post.findFirst({
    where: { ...visible(), slug },
    include: {
      category: { select: { id: true, slug: true, name: true, isActive: true } },
      author: { select: { name: true } },
      cover: { select: { path: true, blurDataUrl: true, alt: true, width: true, height: true } },
    },
  });
  if (!p) return null;
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt || excerptOf(p.content, 200),
    content: p.content,
    readingTime: p.readingTime,
    publishedAt: (p.publishedAt ?? p.createdAt).toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    author: p.author?.name ?? null,
    category: p.category && p.category.isActive ? p.category : null,
    cover: p.cover ? { src: mediaUrl(p.cover.path), blur: p.cover.blurDataUrl, alt: p.cover.alt || p.title, width: p.cover.width, height: p.cover.height } : null,
  };
});

export async function relatedPosts(post: { id: bigint; category: { id: bigint } | null }, take = 3) {
  const rows = await db.post.findMany({
    where: { ...visible(), id: { not: post.id }, ...(post.category ? { postCategoryId: post.category.id } : {}) },
    orderBy: { publishedAt: 'desc' },
    take,
    select: cardSelect,
  });
  if (rows.length < take && post.category) {
    const more = await db.post.findMany({
      where: { ...visible(), id: { notIn: [post.id, ...rows.map((r) => r.id)] } },
      orderBy: { publishedAt: 'desc' },
      take: take - rows.length,
      select: cardSelect,
    });
    rows.push(...more);
  }
  return rows.map(toCard);
}

export async function countView(id: bigint) {
  await db.post.update({ where: { id }, data: { viewCount: { increment: 1 } }, select: { id: true } }).catch(() => null);
}

/** safe decode of a dynamic route segment (Persian slugs arrive percent-encoded) */
export function decodeSlug(raw: string) {
  try {
    return decodeURIComponent(raw).slice(0, 191);
  } catch {
    return null;
  }
}
