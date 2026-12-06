import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BlogIndex } from '@/components/blog/blog-index';
import { decodeSlug, getBlogCategories, getBlogCategory, listPosts } from '@/lib/services/blog';

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const slug = decodeSlug((await params).slug);
  const cat = slug ? await getBlogCategory(slug) : null;
  if (!cat) return { title: 'دسته پیدا نشد' };
  return {
    title: cat.metaTitle || `${cat.name} | مجلهٔ الارادشاپ`,
    description: cat.metaDescription || cat.description || undefined,
    alternates: { canonical: `/blog/category/${cat.slug}` },
  };
}

export default async function BlogCategoryPage({ params, searchParams }: { params: Params; searchParams: Promise<{ page?: string }> }) {
  const slug = decodeSlug((await params).slug);
  const cat = slug ? await getBlogCategory(slug) : null;
  if (!cat) notFound();
  const page = Math.min(Math.max(1, Number.parseInt((await searchParams).page ?? '1', 10) || 1), 1000);
  const [categories, { posts, pages }] = await Promise.all([getBlogCategories(), listPosts({ categoryId: cat.id, page })]);
  return (
    <BlogIndex
      title={cat.name}
      description={cat.description || `همهٔ مطالب دستهٔ «${cat.name}» در مجلهٔ الارادشاپ.`}
      crumbs={[{ href: '/', label: 'خانه' }, { href: '/blog', label: 'مجله' }, { label: cat.name }]}
      categories={categories}
      activeCategory={cat.slug}
      featured={null}
      posts={posts}
      page={Math.min(page, pages)}
      pages={pages}
      basePath={`/blog/category/${cat.slug}`}
    />
  );
}
