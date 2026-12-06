import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { countView, decodeSlug, getPost, relatedPosts } from '@/lib/services/blog';
import { sanitizeRichText } from '@/lib/content/sanitize';
import { date, num } from '@/lib/format';
import { PostCard } from '@/components/blog/post-card';
import { ShareButton } from '@/components/blog/share-button';

type Params = Promise<{ slug: string }>;

async function load(params: Params) {
  const slug = decodeSlug((await params).slug);
  return slug ? getPost(slug) : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const post = await load(params);
  if (!post) return { title: 'مطلب پیدا نشد' };
  const description = post.metaDescription || post.excerpt;
  return {
    title: post.metaTitle || post.title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      images: post.cover ? [post.cover.src] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const post = await load(params);
  if (!post) notFound();
  const related = await relatedPosts(post, 3);
  after(() => countView(post.id));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    image: post.cover ? [post.cover.src] : undefined,
    author: post.author ? { '@type': 'Person', name: post.author } : { '@type': 'Organization', name: 'الارادشاپ' },
    publisher: { '@type': 'Organization', name: 'الارادشاپ' },
  };

  return (
    <article className="pb-16 pt-6 sm:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <div className="container-x">
        <nav aria-label="مسیر" className="mx-auto mb-6 flex max-w-3xl flex-wrap items-center gap-1.5 text-[0.6875rem] text-ink-300">
          <Link href="/" className="transition-colors hover:text-ink-700">
            خانه
          </Link>
          <span>/</span>
          <Link href="/blog" className="transition-colors hover:text-ink-700">
            مجله
          </Link>
          {post.category && (
            <>
              <span>/</span>
              <Link href={`/blog/category/${post.category.slug}`} className="transition-colors hover:text-ink-700">
                {post.category.name}
              </Link>
            </>
          )}
        </nav>

        <header className="mx-auto max-w-3xl">
          {post.category && (
            <Link href={`/blog/category/${post.category.slug}`} className="eyebrow mb-3 inline-flex">
              {post.category.name}
            </Link>
          )}
          <h1 className="text-[1.75rem] font-semibold leading-[1.45] text-ink-900 sm:text-[2.375rem]">{post.title}</h1>
          {post.excerpt && <p className="mt-4 text-[0.9375rem] leading-8 text-ink-500">{post.excerpt}</p>}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-y border-line-soft py-3.5">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.75rem] text-ink-400">
              {post.author && (
                <>
                  <span className="text-ink-700">{post.author}</span>
                  <span aria-hidden>·</span>
                </>
              )}
              <time dateTime={post.publishedAt}>{date(post.publishedAt)}</time>
              <span aria-hidden>·</span>
              <span>{num(post.readingTime)} دقیقه مطالعه</span>
            </p>
            <ShareButton title={post.title} />
          </div>
        </header>

        {post.cover && (
          <div className="mx-auto mt-8 max-w-5xl">
            <div className="relative aspect-[16/9] overflow-hidden rounded-3xl bg-cream-200 shadow-soft">
              <Image
                src={post.cover.src}
                alt={post.cover.alt}
                fill
                priority
                sizes="(max-width: 1100px) 100vw, 1024px"
                placeholder={post.cover.blur ? 'blur' : 'empty'}
                blurDataURL={post.cover.blur ?? undefined}
                className="object-cover"
              />
            </div>
          </div>
        )}

        {/* content is sanitised on save and again here (defence in depth) */}
        <div className="rich-content mx-auto mt-10 max-w-3xl" dangerouslySetInnerHTML={{ __html: sanitizeRichText(post.content) }} />

        <footer className="mx-auto mt-12 flex max-w-3xl flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-6">
          <Link href="/blog" className="text-[0.8125rem] text-ink-500 transition-colors hover:text-ink-900">
            → بازگشت به مجله
          </Link>
          <ShareButton title={post.title} />
        </footer>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-posts" className="container-x mt-20">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-2">ادامهٔ مطالعه</p>
              <h2 id="related-posts" className="text-[1.375rem] font-semibold text-ink-900">
                مطالب مرتبط
              </h2>
            </div>
            <Link href="/blog" className="text-[0.8125rem] text-sage-700 hover:underline">
              همهٔ مطالب
            </Link>
          </div>
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
