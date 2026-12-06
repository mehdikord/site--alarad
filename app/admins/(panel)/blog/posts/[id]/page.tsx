import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Trash2 } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/admin';
import { db, toId } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/ui';
import { ConfirmAction } from '@/components/admin/form';
import { Badge, fa } from '@/components/admin/table';
import { PostEditor } from '@/components/admin/blog/post-editor';
import { POST_STATUS } from '@/lib/admin/blog/post-types';
import { mediaUrl } from '@/lib/media/types';
import { fDateTime } from '@/lib/admin/sales/shared';
import { deletePost, savePost } from '../actions';

export const metadata: Metadata = { title: 'ویرایش مطلب' };

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const postId = toId((await params).id);
  if (!postId) notFound();
  const [post, categories] = await Promise.all([
    db.post.findUnique({ where: { id: postId }, include: { cover: { select: { id: true, path: true, blurDataUrl: true } }, author: { select: { name: true } } } }),
    db.postCategory.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], select: { id: true, name: true, isActive: true } }),
  ]);
  if (!post) notFound();
  const st = POST_STATUS[post.status];

  return (
    <>
      <Link href="/admins/blog/posts" className="mb-3 inline-flex items-center gap-1 text-[0.75rem] text-ink-500 hover:text-sage-700">
        <ArrowRight className="size-3.5" />
        همهٔ مطالب
      </Link>
      <AdminPageHeader
        title={post.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge dot tone={st.tone}>
              {st.label}
            </Badge>
            <span>
              {post.author ? `نویسنده: ${post.author.name} · ` : ''}آخرین ویرایش {fDateTime(post.updatedAt)} · {fa(post.viewCount)} بازدید
            </span>
          </span>
        }
        action={
          <ConfirmAction
            action={deletePost}
            fields={{ id: String(post.id), back: '1' }}
            size="sm"
            confirm={{ title: 'این مطلب حذف شود؟', message: `«${post.title}» برای همیشه حذف می‌شود.` }}
          >
            <Trash2 className="size-3.5" />
            حذف مطلب
          </ConfirmAction>
        }
      />
      <PostEditor
        key={String(post.id)}
        categories={categories.map((c) => ({ id: Number(c.id), name: c.name, isActive: c.isActive }))}
        save={savePost}
        initial={{
          id: Number(post.id),
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt ?? '',
          content: post.content,
          status: post.status,
          isFeatured: post.isFeatured,
          postCategoryId: post.postCategoryId ? Number(post.postCategoryId) : null,
          coverId: post.cover ? Number(post.cover.id) : null,
          coverUrl: post.cover ? mediaUrl(post.cover.path) : null,
          coverBlur: post.cover?.blurDataUrl ?? null,
          publishedAt: post.publishedAt?.toISOString() ?? '',
          metaTitle: post.metaTitle ?? '',
          metaDescription: post.metaDescription ?? '',
        }}
      />
    </>
  );
}
