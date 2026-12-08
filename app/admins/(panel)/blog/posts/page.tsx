import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import type { Prisma } from '@prisma/client';
import { ExternalLink, FileText, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/admin';
import { TourButton } from '@/components/admin/tour/tour-button';
import { AdminPageHeader } from '@/components/admin/ui';
import { ConfirmAction } from '@/components/admin/form';
import { adminBtn } from '@/components/admin/styles';
import { Badge, EmptyRow, FilterTabs, Pagination, SearchBar, Table, Td, Th, THead, Tr, fa, paging } from '@/components/admin/table';
import { POST_STATUS, type PostStatus } from '@/lib/admin/blog/post-types';
import { mediaUrl } from '@/lib/media/types';
import { fDate } from '@/lib/admin/sales/shared';
import { deletePost } from './actions';

export const metadata: Metadata = { title: 'مطالب وبلاگ' };

type SP = { q?: string; status?: string; category?: string; page?: string };
const STATUSES = Object.keys(POST_STATUS) as PostStatus[];

export default async function PostsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 100);
  const status = STATUSES.includes(sp.status as PostStatus) ? (sp.status as PostStatus) : undefined;
  const categories = await db.postCategory.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], select: { id: true, name: true } });
  const categoryId = categories.find((c) => String(c.id) === sp.category)?.id ?? null;
  const { page, skip, take } = paging(sp.page, 20);

  const base: Prisma.PostWhereInput = {
    ...(q ? { OR: [{ title: { contains: q } }, { slug: { contains: q } }] } : {}),
    ...(categoryId ? { postCategoryId: categoryId } : {}),
  };
  const where: Prisma.PostWhereInput = { ...base, ...(status ? { status } : {}) };
  const [rows, total, counts] = await Promise.all([
    db.post.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      skip,
      take,
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        isFeatured: true,
        readingTime: true,
        viewCount: true,
        publishedAt: true,
        updatedAt: true,
        category: { select: { name: true } },
        author: { select: { name: true } },
        cover: { select: { path: true, blurDataUrl: true } },
      },
    }),
    db.post.count({ where }),
    db.post.groupBy({ by: ['status'], where: base, _count: { _all: true } }),
  ]);
  const countOf = (s?: PostStatus) => (s ? counts.find((c) => c.status === s)?._count._all ?? 0 : counts.reduce((a, c) => a + c._count._all, 0));
  const tabHref = (s?: string) => {
    const u = new URLSearchParams();
    if (q) u.set('q', q);
    if (categoryId) u.set('category', String(categoryId));
    if (s) u.set('status', s);
    const qs = u.toString();
    return `/admins/blog/posts${qs ? `?${qs}` : ''}`;
  };
  const now = new Date();

  return (
    <>
      <AdminPageHeader
        eyebrow="وبلاگ"
        title="مطالب"
        description="نوشتن، زمان‌بندی و انتشار مطالب وبلاگ فروشگاه"
        tour="page-header"
        action={
          <>
            <TourButton tour="blog-posts" />
            <Link href="/admins/blog/posts/new" data-tour="new-post" className={adminBtn('primary')}>
              <Plus className="size-4" />
              مطلب جدید
            </Link>
          </>
        }
      />
      <FilterTabs
        tour="status-tabs"
        active={status ?? 'all'}
        items={[
          { value: 'all', label: 'همه', count: countOf(), href: tabHref() },
          ...STATUSES.map((s) => ({ value: s, label: POST_STATUS[s].label, count: countOf(s), href: tabHref(s) })),
        ]}
      />
      <SearchBar tour="post-search" action="/admins/blog/posts" defaultValue={q} placeholder="عنوان یا نامک…" hidden={{ status }}>
        <select name="category" data-tour="post-category-filter" defaultValue={categoryId ? String(categoryId) : ''} className="h-10 rounded-lg border border-line bg-white px-3 text-[0.8125rem] outline-none focus:border-sage-400" aria-label="دسته">
          <option value="">همهٔ دسته‌ها</option>
          {categories.map((c) => (
            <option key={String(c.id)} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
      </SearchBar>

      <Table tour="posts-table">
        <THead>
          <Th>مطلب</Th>
          <Th>دسته</Th>
          <Th>وضعیت</Th>
          <Th>انتشار</Th>
          <Th className="text-center">بازدید</Th>
          <Th className="text-end">عملیات</Th>
        </THead>
        <tbody>
          {rows.length === 0 && (
            <EmptyRow colSpan={6}>
              {q || status || categoryId ? 'مطلبی با این فیلترها پیدا نشد.' : (
                <span>
                  هنوز مطلبی ننوشته‌اید.{' '}
                  <Link href="/admins/blog/posts/new" className="text-sage-700 hover:underline">
                    نوشتن اولین مطلب
                  </Link>
                </span>
              )}
            </EmptyRow>
          )}
          {rows.map((p, i) => {
            const st = POST_STATUS[p.status];
            const scheduled = p.status === 'published' && p.publishedAt && p.publishedAt > now;
            return (
              <Tr key={String(p.id)}>
                <Td tour={i === 0 ? 'post-row-title' : undefined}>
                  <div className="flex items-center gap-3">
                    <span className="relative flex aspect-video w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-cream-200 text-ink-300">
                      {p.cover ? (
                        <Image
                          src={mediaUrl(p.cover.path)}
                          alt=""
                          fill
                          sizes="64px"
                          className="object-cover"
                          placeholder={p.cover.blurDataUrl ? 'blur' : 'empty'}
                          blurDataURL={p.cover.blurDataUrl ?? undefined}
                        />
                      ) : (
                        <FileText className="size-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <Link href={`/admins/blog/posts/${p.id}`} className="line-clamp-1 font-medium text-ink-900 hover:text-sage-700">
                        {p.isFeatured && <Star className="me-1 inline size-3 -translate-y-px fill-current text-[#C9A227]" aria-label="ویژه" />}
                        {p.title}
                      </Link>
                      <p className="text-[0.625rem] text-ink-400">
                        {p.author?.name ?? '—'} · {fa(p.readingTime)} دقیقه · ویرایش {fDate(p.updatedAt)}
                      </p>
                    </div>
                  </div>
                </Td>
                <Td className="text-[0.75rem] text-ink-500">{p.category?.name ?? '—'}</Td>
                <Td tour={i === 0 ? 'post-row-status' : undefined}>
                  {scheduled ? (
                    <Badge dot tone="bg-cream-200 text-ink-600">
                      زمان‌بندی‌شده
                    </Badge>
                  ) : (
                    <Badge dot tone={st.tone}>
                      {st.label}
                    </Badge>
                  )}
                </Td>
                <Td className="whitespace-nowrap text-[0.75rem] text-ink-500">{fDate(p.publishedAt)}</Td>
                <Td tour={i === 0 ? 'post-row-views' : undefined} className="text-center tabular-nums">{fa(p.viewCount)}</Td>
                <Td tour={i === 0 ? 'post-row-actions' : undefined} className="text-end">
                  <div className="flex justify-end gap-1">
                    {p.status === 'published' && !scheduled && (
                      <Link href={`/blog/${p.slug}`} target="_blank" className={adminBtn('ghost', 'icon-sm')} title="مشاهده در سایت">
                        <ExternalLink className="size-3.5" />
                      </Link>
                    )}
                    <Link href={`/admins/blog/posts/${p.id}`} className={adminBtn('outline', 'xs')}>
                      <Pencil className="size-3.5" />
                      ویرایش
                    </Link>
                    <ConfirmAction
                      action={deletePost}
                      fields={{ id: String(p.id) }}
                      size="icon-sm"
                      title="حذف"
                      confirm={{ title: 'این مطلب حذف شود؟', message: `«${p.title}» برای همیشه حذف می‌شود.` }}
                    >
                      <Trash2 className="size-3.5" />
                    </ConfirmAction>
                  </div>
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </Table>
      <div data-tour="pagination">
        <Pagination page={page} pages={Math.ceil(total / take)} total={total} basePath="/admins/blog/posts" params={{ q: sp.q, status: sp.status, category: sp.category }} />
      </div>
    </>
  );
}
