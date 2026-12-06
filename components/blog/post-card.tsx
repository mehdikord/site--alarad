import Image from 'next/image';
import Link from 'next/link';
import { date, num } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { PostCard as PostCardData } from '@/lib/services/blog';

function Meta({ post, className }: { post: PostCardData; className?: string }) {
  return (
    <p className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.6875rem] text-ink-400', className)}>
      {post.category && <span className="font-medium text-sage-700">{post.category.name}</span>}
      {post.category && <span aria-hidden>·</span>}
      <time dateTime={post.publishedAt}>{date(post.publishedAt)}</time>
      <span aria-hidden>·</span>
      <span>{num(post.readingTime)} دقیقه مطالعه</span>
    </p>
  );
}

function Cover({ post, sizes, className, priority }: { post: PostCardData; sizes: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn('relative overflow-hidden rounded-2xl bg-cream-200', className)}>
      {post.cover ? (
        <Image
          src={post.cover.src}
          alt={post.cover.alt}
          fill
          sizes={sizes}
          priority={priority}
          placeholder={post.cover.blur ? 'blur' : 'empty'}
          blurDataURL={post.cover.blur ?? undefined}
          className="object-cover transition-transform duration-[900ms] ease-silk group-hover:scale-[1.035]"
        />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_100%_0%,var(--color-sage-100),transparent_60%),radial-gradient(90%_80%_at_0%_100%,var(--color-blush-100),transparent_60%)]" />
      )}
    </div>
  );
}

export function PostCard({ post }: { post: PostCardData }) {
  return (
    <article className="group relative flex flex-col">
      <Cover post={post} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="aspect-[16/10]" />
      <div className="mt-4 flex flex-1 flex-col">
        <Meta post={post} />
        <h3 className="mt-2 text-[1.0625rem] font-semibold leading-8 text-ink-900">
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0 after:content-['']">
            <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:100%_100%] bg-no-repeat transition-[background-size] duration-500 ease-silk group-hover:bg-[length:100%_1px]">
              {post.title}
            </span>
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-3 text-[0.8125rem] leading-7 text-ink-500">{post.excerpt}</p>
      </div>
    </article>
  );
}

/** wide card for the featured post on the first blog page */
export function FeaturedPostCard({ post }: { post: PostCardData }) {
  return (
    <article className="group relative grid items-center gap-6 rounded-3xl border border-line-soft bg-white p-3 shadow-soft sm:p-4 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
      <Cover post={post} sizes="(max-width: 1024px) 100vw, 55vw" className="aspect-[16/10] lg:aspect-[4/3]" priority />
      <div className="px-2 pb-4 lg:px-0 lg:pb-0 lg:pe-6">
        <p className="eyebrow mb-3">مطلب ویژه</p>
        <h2 className="text-[1.5rem] font-semibold leading-[1.5] text-ink-900 sm:text-[1.875rem]">
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {post.title}
          </Link>
        </h2>
        <p className="mt-3 line-clamp-4 text-[0.875rem] leading-8 text-ink-500">{post.excerpt}</p>
        <Meta post={post} className="mt-5" />
        <span className="mt-6 inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-ink-900">
          ادامهٔ مطلب
          <span aria-hidden className="transition-transform duration-300 ease-silk group-hover:-translate-x-1">
            ←
          </span>
        </span>
      </div>
    </article>
  );
}
