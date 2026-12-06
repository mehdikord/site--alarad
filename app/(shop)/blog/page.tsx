import type { Metadata } from 'next';
import { BlogIndex } from '@/components/blog/blog-index';
import { featuredPost, getBlogCategories, listPosts } from '@/lib/services/blog';

export const metadata: Metadata = {
  title: 'مجلهٔ الارادشاپ',
  description: 'راهنمای انتخاب سایز، نگهداری از الیاف طبیعی و داستان‌های پشت هر محصول الارادشاپ.',
  alternates: { canonical: '/blog' },
};

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.min(Math.max(1, Number.parseInt((await searchParams).page ?? '1', 10) || 1), 1000);
  const [categories, { posts, pages }, featured] = await Promise.all([getBlogCategories(), listPosts({ page }), page === 1 ? featuredPost() : null]);
  return (
    <BlogIndex
      title="نوشته‌هایی برای انتخاب آگاهانه‌تر"
      description="راهنمای انتخاب سایز، نگهداری از الیاف طبیعی و داستان‌های پشت هر محصول الارادشاپ."
      crumbs={[{ href: '/', label: 'خانه' }, { label: 'مجله' }]}
      categories={categories}
      activeCategory={null}
      featured={featured}
      posts={posts}
      page={Math.min(page, pages)}
      pages={pages}
      basePath="/blog"
    />
  );
}
