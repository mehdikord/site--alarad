/** client-safe types shared by the post editor and its server action */

export type PostStatus = 'draft' | 'published' | 'archived';

export const POST_STATUS: Record<PostStatus, { label: string; tone: string }> = {
  draft: { label: 'پیش‌نویس', tone: 'bg-cream-200 text-ink-600' },
  published: { label: 'منتشرشده', tone: 'bg-sage-100 text-sage-700' },
  archived: { label: 'بایگانی', tone: 'bg-cream-300 text-ink-500' },
};

export interface PostPayload {
  id: number | null;
  title: string;
  slug: string;
  excerpt: string;
  content: string; // HTML
  status: PostStatus;
  isFeatured: boolean;
  postCategoryId: number | null;
  coverId: number | null;
  /** ISO string or '' — when empty and published, "now" is used */
  publishedAt: string;
  metaTitle: string;
  metaDescription: string;
  /** display only */
  coverUrl?: string | null;
  coverBlur?: string | null;
}

export interface SavePostResult {
  ok: boolean;
  message: string;
  id?: number;
  slug?: string;
  errors?: Record<string, string>;
}

export const emptyPost = (): PostPayload => ({
  id: null,
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  status: 'draft',
  isFeatured: false,
  postCategoryId: null,
  coverId: null,
  publishedAt: '',
  metaTitle: '',
  metaDescription: '',
  coverUrl: null,
  coverBlur: null,
});
