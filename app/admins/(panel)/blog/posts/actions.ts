'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/admin';
import { fail, ok, type ActionState } from '@/lib/admin/action';
import { id as fdId, slugify } from '@/lib/admin/form-data';
import { isEmptyHtml, readingTime, sanitizeRichText } from '@/lib/content/sanitize';
import type { PostPayload, SavePostResult } from '@/lib/admin/blog/post-types';

const idNum = z.coerce.number().int().positive();

const schema = z.object({
  id: idNum.nullable(),
  title: z.string().trim().min(3, 'عنوان مطلب را وارد کنید.').max(255, 'عنوان طولانی است.'),
  slug: z.string().trim().max(191),
  excerpt: z.string().trim().max(1000, 'خلاصه حداکثر ۱۰۰۰ نویسه باشد.'),
  content: z.string().max(1_000_000, 'متن مطلب بیش از حد بزرگ است.'),
  status: z.enum(['draft', 'published', 'archived']),
  isFeatured: z.boolean(),
  postCategoryId: idNum.nullable(),
  coverId: idNum.nullable(),
  publishedAt: z.string().max(40),
  metaTitle: z.string().trim().max(255),
  metaDescription: z.string().trim().max(500),
});

function revalidateBlog(slug?: string) {
  revalidatePath('/admins/blog/posts');
  revalidatePath('/blog');
  if (slug) revalidatePath(`/blog/${slug}`);
  revalidatePath('/');
}

export async function savePost(input: PostPayload): Promise<SavePostResult> {
  const admin = await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[i.path.join('.')] ??= i.message;
    return { ok: false, message: 'لطفاً خطاهای فرم را برطرف کنید.', errors };
  }
  const d = parsed.data;
  const errors: Record<string, string> = {};
  const postId = d.id ? BigInt(d.id) : null;

  const existing = postId ? await db.post.findUnique({ where: { id: postId }, select: { id: true, slug: true, publishedAt: true } }) : null;
  if (postId && !existing) return { ok: false, message: 'مطلب پیدا نشد.' };

  // slug — Persian letters are allowed (pretty URLs like /blog/راهنمای-سایز)
  let slug = slugify(d.slug || d.title).slice(0, 191);
  if (!slug) errors.slug = 'نامک معتبر نیست.';
  else {
    const clash = await db.post.findUnique({ where: { slug }, select: { id: true } });
    if (clash && clash.id !== postId) {
      if (d.slug) errors.slug = 'این نامک برای مطلب دیگری استفاده شده است.';
      else slug = `${slug.slice(0, 180)}-${Date.now().toString(36)}`;
    }
  }

  if (d.postCategoryId && !(await db.postCategory.findUnique({ where: { id: BigInt(d.postCategoryId) }, select: { id: true } })))
    errors.postCategoryId = 'دستهٔ انتخاب‌شده پیدا نشد.';
  if (d.coverId) {
    const m = await db.media.findUnique({ where: { id: BigInt(d.coverId) }, select: { type: true } });
    if (!m) errors.coverId = 'تصویر شاخص پیدا نشد.';
    else if (m.type !== 'image') errors.coverId = 'تصویر شاخص باید فایل تصویری باشد.';
  }

  const content = isEmptyHtml(d.content) ? '' : sanitizeRichText(d.content);
  if (d.status === 'published' && !content) errors.content = 'برای انتشار، متن مطلب را بنویسید.';

  let publishedAt: Date | null = null;
  if (d.publishedAt) {
    const t = new Date(d.publishedAt);
    if (Number.isNaN(t.getTime())) errors.publishedAt = 'تاریخ انتشار نامعتبر است.';
    else publishedAt = t;
  }
  if (Object.keys(errors).length) return { ok: false, message: 'لطفاً خطاهای فرم را برطرف کنید.', errors };

  if (d.status === 'published' && !publishedAt) publishedAt = existing?.publishedAt ?? new Date();

  const data = {
    title: d.title,
    slug,
    excerpt: d.excerpt || null, // empty → derived from the content when rendered
    content,
    status: d.status,
    isFeatured: d.isFeatured,
    postCategoryId: d.postCategoryId ? BigInt(d.postCategoryId) : null,
    coverId: d.coverId ? BigInt(d.coverId) : null,
    readingTime: Math.min(readingTime(content || ' '), 600),
    publishedAt,
    metaTitle: d.metaTitle || null,
    metaDescription: d.metaDescription || null,
  };

  const saved = postId
    ? await db.post.update({ where: { id: postId }, data, select: { id: true } })
    : await db.post.create({ data: { ...data, adminId: admin.id }, select: { id: true } });

  revalidateBlog(slug);
  if (existing && existing.slug !== slug) revalidatePath(`/blog/${existing.slug}`);
  return {
    ok: true,
    message: postId ? 'مطلب ذخیره شد.' : d.status === 'published' ? 'مطلب منتشر شد.' : 'پیش‌نویس ساخته شد.',
    id: Number(saved.id),
    slug,
  };
}

export async function deletePost(_p: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const postId = fdId(fd, 'id');
  if (!postId) return fail('مطلب نامعتبر است.');
  const post = await db.post.findUnique({ where: { id: postId }, select: { slug: true } });
  if (!post) return fail('مطلب پیدا نشد.');
  await db.post.delete({ where: { id: postId } });
  revalidateBlog(post.slug);
  return ok('مطلب حذف شد.', { redirect: fd.get('back') === '1' ? '/admins/blog/posts' : undefined });
}
