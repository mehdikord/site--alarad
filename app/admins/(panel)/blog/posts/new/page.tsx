import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/admin';
import { TourButton } from '@/components/admin/tour/tour-button';
import { db } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/ui';
import { PostEditor } from '@/components/admin/blog/post-editor';
import { emptyPost } from '@/lib/admin/blog/post-types';
import { savePost } from '../actions';

export const metadata: Metadata = { title: 'مطلب جدید' };

export default async function NewPostPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  await requireAdmin();
  const categories = await db.postCategory.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], select: { id: true, name: true, isActive: true } });
  const options = categories.map((c) => ({ id: Number(c.id), name: c.name, isActive: c.isActive }));
  const initial = emptyPost();
  const { category } = await searchParams;
  if (options.some((c) => c.id === Number(category))) initial.postCategoryId = Number(category);
  return (
    <>
      <AdminPageHeader eyebrow="وبلاگ" title="مطلب جدید" description="تا زمان انتشار، مطلب فقط در پنل مدیریت دیده می‌شود." tour="page-header" action={<TourButton tour="blog-post-new" />} />
      <PostEditor initial={initial} categories={options} save={savePost} />
    </>
  );
}
