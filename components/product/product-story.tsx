import { sanitizeRichText } from '@/lib/content/sanitize';

/**
 * Full product description (rich HTML from the admin editor) + optional video.
 * The HTML is sanitised when saved; it is sanitised again here as defence in depth.
 */
export function ProductStory({ html, video, name }: { html: string | null; video: { src: string; poster: string | null } | null; name: string }) {
  if (!html && !video) return null;
  return (
    <section aria-labelledby="product-story" className="mt-16 border-t border-line-soft pt-12 sm:mt-24 sm:pt-16">
      <div className="grid gap-7 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:gap-16">
        <header className="lg:sticky lg:top-28 lg:self-start">
          <p className="kicker">داستان محصول</p>
          <h2 id="product-story" className="display-md mt-3 text-ink-900">
            دربارهٔ {name}
          </h2>
          <span dir="ltr" className="mt-5 hidden text-[0.625rem] font-semibold uppercase tracking-[0.42em] text-ink-300 lg:inline-block">
            Alarad · Notes
          </span>
        </header>

        <div className="min-w-0">
          {video && (
            <div className="overflow-hidden rounded-[28px] bg-night-900 shadow-lift">
              <video
                src={video.src}
                poster={video.poster ?? undefined}
                controls
                preload="metadata"
                playsInline
                className="aspect-video w-full object-contain"
              >
                مرورگر شما از پخش ویدیو پشتیبانی نمی‌کند.
              </video>
            </div>
          )}
          {html && (
            <div
              className={`rich-content max-w-[68ch] ${video ? 'mt-8' : ''}`}
              dangerouslySetInnerHTML={{ __html: sanitizeRichText(html) }}
            />
          )}
        </div>
      </div>
    </section>
  );
}
