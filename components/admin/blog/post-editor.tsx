'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ExternalLink, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUi } from '@/lib/store';
import { Panel } from '@/components/admin/ui';
import { adminBtn, adminInput, FieldShell, Toggle } from '@/components/admin/form';
import { MediaField } from '@/components/admin/media/media-picker';
import { RichEditor } from '@/components/admin/editor/rich-editor';
import { JalaliDatePicker } from '@/components/admin/date-picker';
import { POST_STATUS, type PostPayload, type PostStatus, type SavePostResult } from '@/lib/admin/blog/post-types';

const faNum = new Intl.NumberFormat('fa-IR');

export function PostEditor({
  initial,
  categories,
  save,
}: {
  initial: PostPayload;
  categories: { id: number; name: string; isActive: boolean }[];
  save: (p: PostPayload) => Promise<SavePostResult>;
}) {
  const router = useRouter();
  const notify = useUi((s) => s.notify);
  const [p, setP] = React.useState<PostPayload>(initial);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const set = <K extends keyof PostPayload>(k: K, v: PostPayload[K]) => {
    setP((prev) => ({ ...prev, [k]: v }));
    setDirty(true);
  };

  React.useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  // Ctrl/⌘+S saves
  const saveRef = React.useRef<() => void>(() => {});
  React.useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const onSave = async (statusOverride?: PostStatus) => {
    if (saving) return;
    setSaving(true);
    setErrors({});
    const status = statusOverride ?? p.status;
    const publishedAt = p.publishedAt;
    try {
      const res = await save({ ...p, status, publishedAt, coverUrl: undefined, coverBlur: undefined });
      notify(res.message, res.ok ? 'success' : 'error');
      if (!res.ok) {
        setErrors(res.errors ?? {});
        return;
      }
      setDirty(false);
      setP((prev) => ({ ...prev, status, slug: res.slug ?? prev.slug }));
      if (!p.id && res.id) router.replace(`/admins/blog/posts/${res.id}`);
      else router.refresh();
    } catch {
      notify('ارتباط با سرور برقرار نشد.', 'error');
    } finally {
      setSaving(false);
    }
  };
  saveRef.current = () => void onSave();

  const err = (k: string) => errors[k];
  const generalErrors = Object.entries(errors);
  const isPublished = p.status === 'published';

  return (
    <div className="pb-24 lg:pb-0">
      {generalErrors.length > 0 && (
        <div role="alert" className="mb-4 rounded-xl border border-blush-300 bg-blush-100/60 p-3 text-[0.75rem] text-blush-500">
          <ul className="list-inside list-disc space-y-0.5">
            {generalErrors.map(([k, m]) => (
              <li key={k}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-2xl border border-line-soft bg-white">
            <div data-tour="post-title" className="border-b border-line-soft px-4 pb-3 pt-5 sm:px-6">
              <label htmlFor="post-title" className="sr-only">
                عنوان مطلب
              </label>
              <input
                id="post-title"
                value={p.title}
                onChange={(e) => set('title', e.target.value)}
                maxLength={255}
                placeholder="عنوان مطلب…"
                aria-invalid={!!err('title') || undefined}
                className="w-full bg-transparent text-[1.5rem] font-bold leading-10 text-ink-900 outline-none placeholder:text-ink-200"
              />
              {err('title') && <p className="mt-1 text-[0.6875rem] text-blush-500">{err('title')}</p>}
              <div data-tour="post-slug" className="mt-2 flex flex-wrap items-center gap-1.5 text-[0.6875rem] text-ink-400">
                <span>نشانی:</span>
                <span dir="ltr" className="font-mono text-ink-500">
                  /blog/
                </span>
                <input
                  dir="auto"
                  value={p.slug}
                  onChange={(e) => set('slug', e.target.value)}
                  placeholder="از روی عنوان ساخته می‌شود"
                  maxLength={191}
                  aria-label="نامک"
                  className={cn('min-w-0 flex-1 rounded-md border border-transparent bg-cream-50 px-2 py-1 text-[0.75rem] text-ink-700 outline-none focus:border-line', err('slug') && 'border-blush-300')}
                />
              </div>
              {err('slug') && <p className="mt-1 text-[0.6875rem] text-blush-500">{err('slug')}</p>}
            </div>
            <div data-tour="post-content" className="p-3 sm:p-4">
              <RichEditor
                value={initial.content}
                onChange={(html) => set('content', html)}
                minHeight={480}
                error={err('content')}
                placeholder="متن مطلب را بنویسید… از نوار ابزار برای تیتر، تصویر، ویدیو، جدول و پیوند استفاده کنید."
              />
            </div>
          </section>

          <Panel tour="post-excerpt" title="خلاصه" description="در فهرست مطالب و کارت‌ها نمایش داده می‌شود؛ خالی بگذارید تا از ابتدای متن ساخته شود.">
            <FieldShell error={err('excerpt')} aside={`${faNum.format(p.excerpt.length)} / ۱۰۰۰`}>
              <textarea maxLength={1000} className={cn(adminInput, 'h-auto min-h-24 py-2.5 leading-7')} value={p.excerpt} onChange={(e) => set('excerpt', e.target.value)} />
            </FieldShell>
          </Panel>

          <Panel tour="post-seo" title="سئو" description="عنوان و توضیحی که در نتایج جست‌وجو دیده می‌شود.">
            <div className="grid gap-3">
              <FieldShell label="عنوان متا" hint="خالی = عنوان مطلب" aside={`${faNum.format(p.metaTitle.length)} / ۶۰`}>
                <input className={adminInput} maxLength={255} value={p.metaTitle} onChange={(e) => set('metaTitle', e.target.value)} />
              </FieldShell>
              <FieldShell label="توضیح متا" aside={`${faNum.format(p.metaDescription.length)} / ۱۶۰`}>
                <textarea className={cn(adminInput, 'h-auto min-h-20 py-2.5 leading-7')} maxLength={500} value={p.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} />
              </FieldShell>
              <div className="rounded-xl border border-line-soft bg-cream-50 p-3">
                <p className="text-[0.625rem] text-ink-400">پیش‌نمایش در گوگل</p>
                <p className="mt-1 truncate text-[0.875rem] text-[#1a0dab]">{p.metaTitle || p.title || 'عنوان مطلب'}</p>
                <p className="truncate font-mono text-[0.6875rem] text-[#006621]" dir="ltr">
                  /blog/{p.slug || '…'}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[0.75rem] leading-5 text-ink-500">{p.metaDescription || p.excerpt || 'توضیح مطلب…'}</p>
              </div>
            </div>
          </Panel>
        </div>

        {/* ── sidebar ── */}
        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Panel
            tour="post-publish"
            title="انتشار"
            action={
              isPublished && initial.id && initial.slug ? (
                <Link href={`/blog/${initial.slug}`} target="_blank" className="inline-flex items-center gap-1 text-[0.6875rem] text-sage-700 hover:underline">
                  مشاهده
                  <ExternalLink className="size-3" />
                </Link>
              ) : undefined
            }
          >
            <div className="space-y-3">
              <FieldShell label="وضعیت" tour="post-status">
                <select className={adminInput} value={p.status} onChange={(e) => set('status', e.target.value as PostStatus)}>
                  {Object.entries(POST_STATUS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </FieldShell>
              <FieldShell
                tour="post-date"
                label="تاریخ انتشار"
                error={err('publishedAt')}
                hint={p.publishedAt && new Date(p.publishedAt) > new Date() ? 'تاریخ آینده: مطلب در این زمان منتشر می‌شود (زمان‌بندی‌شده).' : 'خالی = هنگام انتشار؛ تاریخ آینده یعنی زمان‌بندی‌شده'}
              >
                <JalaliDatePicker mode="datetime" value={p.publishedAt} onChange={(v) => set('publishedAt', v)} defaultTime="now" placeholder="هنگام انتشار" aria-label="تاریخ انتشار" />
              </FieldShell>
              <Toggle tour="post-featured" label="مطلب ویژه" hint="در بالای صفحهٔ وبلاگ برجسته می‌شود" checked={p.isFeatured} onChange={(v) => set('isFeatured', v)} />
              <div data-tour="post-save" className="flex gap-2 pt-1">
                <button type="button" disabled={saving} onClick={() => onSave()} className={cn(adminBtn(isPublished ? 'primary' : 'outline'), 'flex-1')}>
                  {saving && <Loader2 className="size-3.5 animate-spin" />}
                  {p.id ? 'ذخیره' : isPublished ? 'انتشار' : 'ذخیرهٔ پیش‌نویس'}
                </button>
                {!isPublished && (
                  <button type="button" disabled={saving} onClick={() => onSave('published')} className={cn(adminBtn('primary'), 'flex-1')}>
                    انتشار
                  </button>
                )}
              </div>
              <p className={cn('text-[0.6875rem]', dirty ? 'text-blush-500' : 'text-ink-300')}>{dirty ? 'تغییرات ذخیره نشده دارید.' : 'Ctrl + S برای ذخیرهٔ سریع'}</p>
            </div>
          </Panel>

          <Panel tour="post-category" title="دسته‌بندی">
            <FieldShell error={err('postCategoryId')} hint={categories.length === 0 ? undefined : 'اختیاری'}>
              {categories.length === 0 ? (
                <p className="text-[0.75rem] text-ink-400">
                  هنوز دسته‌ای ساخته نشده؛{' '}
                  <Link href="/admins/blog/categories" className="text-sage-700 hover:underline">
                    ساخت دسته
                  </Link>
                </p>
              ) : (
                <select className={adminInput} value={p.postCategoryId ?? ''} onChange={(e) => set('postCategoryId', e.target.value ? Number(e.target.value) : null)}>
                  <option value="">— بدون دسته —</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.isActive ? '' : ' (غیرفعال)'}
                    </option>
                  ))}
                </select>
              )}
            </FieldShell>
          </Panel>

          <Panel tour="post-cover" title="تصویر شاخص" description="در بالای مطلب و کارت‌های وبلاگ؛ نسبت ۱۶:۹ پیشنهاد می‌شود.">
            <MediaField
              value={p.coverId && p.coverUrl ? { id: p.coverId, url: p.coverUrl, blur: p.coverBlur, type: 'image' } : null}
              onChange={(m) => {
                setP((prev) => ({ ...prev, coverId: m?.id ?? null, coverUrl: m?.url ?? null, coverBlur: m?.blur ?? null }));
                setDirty(true);
              }}
              error={err('coverId')}
              aspect="aspect-video"
            />
          </Panel>
        </div>
      </div>

      {/* sticky save bar (mobile) */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line-soft bg-cream-50/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <button type="button" disabled={saving} onClick={() => onSave()} className={cn(adminBtn('outline'), 'flex-1')}>
          {saving && <Loader2 className="size-3.5 animate-spin" />}
          ذخیره
        </button>
        {!isPublished && (
          <button type="button" disabled={saving} onClick={() => onSave('published')} className={cn(adminBtn('primary'), 'flex-1')}>
            انتشار
          </button>
        )}
      </div>
    </div>
  );
}
