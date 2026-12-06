import type * as React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { num } from '@/lib/format';
import { FeaturedPostCard, PostCard } from '@/components/blog/post-card';
import type { PostCard as PostCardData } from '@/lib/services/blog';

interface Props {
  title: string;
  description: string;
  crumbs: { href?: string; label: string }[];
  categories: { slug: string; name: string; count: number }[];
  activeCategory: string | null;
  featured: PostCardData | null;
  posts: PostCardData[];
  page: number;
  pages: number;
  basePath: string;
}

export function BlogIndex({ title, description, crumbs, categories, activeCategory, featured, posts, page, pages, basePath }: Props) {
  const list = featured ? posts.filter((p) => p.id !== featured.id) : posts;
  return (
    <div className="container-x pb-16 pt-6 sm:pt-10">
      <nav aria-label="مسیر" className="mb-4 flex flex-wrap items-center gap-1.5 text-[0.6875rem] text-ink-300">
        {crumbs.map((c, i) => (
          <span key={i} className="contents">
            {i > 0 && <span>/</span>}
            {c.href ? (
              <Link href={c.href} className="transition-colors hover:text-ink-700">
                {c.label}
              </Link>
            ) : (
              <span className="text-ink-500">{c.label}</span>
            )}
          </span>
        ))}
      </nav>

      <header className="mb-8 max-w-2xl sm:mb-10">
        <p className="eyebrow mb-2.5">مجلهٔ الارادشاپ</p>
        <h1 className="text-[1.75rem] font-semibold leading-[1.4] text-ink-900 sm:text-[2.25rem]">{title}</h1>
        <p className="mt-3 text-[0.875rem] leading-8 text-ink-500">{description}</p>
      </header>

      {categories.length > 0 && (
        <nav aria-label="دسته‌های مجله" className="-mx-1 mb-8 flex gap-2 overflow-x-auto px-1 pb-1 sm:mb-10 [scrollbar-width:none]">
          <Chip href="/blog" active={!activeCategory}>
            همهٔ مطالب
          </Chip>
          {categories.map((c) => (
            <Chip key={c.slug} href={`/blog/category/${c.slug}`} active={activeCategory === c.slug}>
              {c.name}
              <span className="text-[0.625rem] opacity-60">{num(c.count)}</span>
            </Chip>
          ))}
        </nav>
      )}

      {featured && <div className="mb-12 sm:mb-16">{<FeaturedPostCard post={featured} />}</div>}

      {list.length > 0 ? (
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      ) : (
        !featured && (
          <div className="rounded-3xl border border-dashed border-line bg-white/60 px-6 py-20 text-center">
            <p className="text-[0.9375rem] font-medium text-ink-800">هنوز مطلبی منتشر نشده است.</p>
            <p className="mt-1.5 text-[0.8125rem] text-ink-400">به‌زودی با راهنماها و داستان‌های تازه برمی‌گردیم.</p>
          </div>
        )
      )}

      {pages > 1 && (
        <nav aria-label="صفحه‌بندی" className="mt-14 flex items-center justify-center gap-1.5">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link
              key={n}
              href={n === 1 ? basePath : `${basePath}?page=${n}`}
              aria-current={n === page ? 'page' : undefined}
              className={cn(
                'flex size-10 items-center justify-center rounded-full text-[0.8125rem] transition-colors',
                n === page ? 'bg-ink-900 text-cream-50' : 'text-ink-500 hover:bg-cream-200 hover:text-ink-900',
              )}
            >
              {num(n)}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-[0.8125rem] transition-colors duration-300',
        active ? 'border-ink-900 bg-ink-900 text-cream-50' : 'border-line bg-white text-ink-600 hover:border-ink-300 hover:text-ink-900',
      )}
    >
      {children}
    </Link>
  );
}
