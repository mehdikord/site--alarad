import type { Metadata } from 'next';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/admin';
import { TourButton } from '@/components/admin/tour/tour-button';
import { AdminPageHeader } from '@/components/admin/ui';
import { ConfirmAction } from '@/components/admin/form';
import { Badge, EmptyRow, Table, Td, Th, THead, Tr, fa } from '@/components/admin/table';
import { PostCategoryModalButton } from '@/components/admin/blog/post-category-form';
import { deletePostCategory, savePostCategory } from './actions';

export const metadata: Metadata = { title: 'دسته‌های وبلاگ' };

export default async function PostCategoriesPage() {
  await requireAdmin();
  const rows = await db.postCategory.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], include: { _count: { select: { posts: true } } } });
  return (
    <>
      <AdminPageHeader eyebrow="وبلاگ" title="دسته‌ها" description="دسته‌بندی مطالب وبلاگ؛ در فیلتر صفحهٔ وبلاگ نمایش داده می‌شوند."
        tour="page-header"
        action={
          <>
            <TourButton tour="blog-categories" />
            <PostCategoryModalButton tour="new-blog-category" save={savePostCategory} />
          </>
        }
      />
      <Table tour="blog-categories-table">
        <THead>
          <Th>نام</Th>
          <Th>نامک</Th>
          <Th className="text-center">مطالب</Th>
          <Th className="text-center">ترتیب</Th>
          <Th>وضعیت</Th>
          <Th className="text-end">عملیات</Th>
        </THead>
        <tbody>
          {rows.length === 0 && <EmptyRow colSpan={6}>هنوز دسته‌ای برای وبلاگ ساخته نشده است.</EmptyRow>}
          {rows.map((c, i) => (
            <Tr key={String(c.id)}>
              <Td>
                <p className="font-medium text-ink-900">{c.name}</p>
                {c.description && <p className="line-clamp-1 max-w-[40ch] text-[0.6875rem] text-ink-400">{c.description}</p>}
              </Td>
              <Td>
                <code className="text-[0.75rem] text-ink-500">{c.slug}</code>
              </Td>
              <Td tour={i === 0 ? 'blog-cat-posts' : undefined} className="text-center tabular-nums">
                {c._count.posts ? (
                  <Link href={`/admins/blog/posts?category=${c.id}`} className="text-sage-700 hover:underline">
                    {fa(c._count.posts)}
                  </Link>
                ) : (
                  fa(0)
                )}
              </Td>
              <Td className="text-center tabular-nums">{fa(c.sortOrder)}</Td>
              <Td>
                {c.isActive ? (
                  <Badge dot tone="bg-sage-100 text-sage-700">
                    فعال
                  </Badge>
                ) : (
                  <Badge dot>غیرفعال</Badge>
                )}
              </Td>
              <Td tour={i === 0 ? 'blog-cat-actions' : undefined} className="text-end">
                <div className="flex justify-end gap-1">
                  <PostCategoryModalButton
                    save={savePostCategory}
                    value={{
                      id: Number(c.id),
                      name: c.name,
                      slug: c.slug,
                      description: c.description ?? '',
                      sortOrder: c.sortOrder,
                      isActive: c.isActive,
                      metaTitle: c.metaTitle ?? '',
                      metaDescription: c.metaDescription ?? '',
                    }}
                  />
                  <ConfirmAction
                    action={deletePostCategory}
                    fields={{ id: String(c.id) }}
                    size="icon-sm"
                    title="حذف"
                    confirm={{ title: `دستهٔ «${c.name}» حذف شود؟`, message: c._count.posts ? `${fa(c._count.posts)} مطلب این دسته بدون دسته می‌شوند (حذف نمی‌شوند).` : 'این عمل قابل بازگشت نیست.' }}
                  >
                    <Trash2 className="size-3.5" />
                  </ConfirmAction>
                </div>
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
