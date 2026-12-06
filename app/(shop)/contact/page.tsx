import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowLeft, ArrowUpLeft, Clapperboard, Clock, Instagram, LifeBuoy, Mail, MapPin, MessageCircle, MessagesSquare, Phone, ScrollText, Send, Sparkles,
} from 'lucide-react';
import { getSiteContent } from '@/lib/site-content';
import type { SocialKey } from '@/lib/site-content-shared';
import { cn } from '@/lib/utils';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal';
import { Rise, WordsReveal } from '@/components/marketing/motion-kit';
import { CopyButton, RouteButtons, StoreMap } from '@/components/marketing/contact-bits';
import { latin, persian, socialHandle, telHref } from '@/components/marketing/contact-utils';

export async function generateMetadata(): Promise<Metadata> {
  const { contact } = await getSiteContent();
  return {
    title: 'تماس با ما',
    description: contact.intro.slice(0, 180) || 'راه‌های ارتباط با پشتیبانی الارادشاپ، نشانی و مسیریابی.',
  };
}

/** Bale has no lucide glyph: a simple rounded speech bubble with a check */
function BaleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M12 3a9 9 0 1 1-4.6 16.7L3 21l1.3-4.4A9 9 0 0 1 12 3Z" />
      <path d="m8.5 12.2 2.3 2.3 4.7-4.7" />
    </svg>
  );
}

const SOCIAL_ICON: Record<SocialKey, React.ElementType> = {
  instagram: Instagram,
  telegram: Send,
  whatsapp: MessageCircle,
  eitaa: MessagesSquare,
  bale: BaleIcon,
  aparat: Clapperboard,
};

const SOON: { key: SocialKey; label: string }[] = [
  { key: 'instagram', label: 'اینستاگرام' },
  { key: 'telegram', label: 'تلگرام' },
  { key: 'whatsapp', label: 'واتساپ' },
  { key: 'eitaa', label: 'ایتا' },
  { key: 'bale', label: 'بله' },
  { key: 'aparat', label: 'آپارات' },
];

const postal = (raw: string) => {
  const d = latin(raw).replace(/\D/g, '');
  return persian(d.length === 10 ? `${d.slice(0, 5)}-${d.slice(5)}` : raw);
};

export default async function ContactPage() {
  const { contact, socials } = await getSiteContent();
  const phones = contact.phones.filter((p) => latin(p.number).replace(/\D/g, '').length >= 3);
  const hasChannels = phones.length > 0 || !!contact.email || !!contact.hours || !!contact.address;

  return (
    <div className="overflow-x-clip">
      {/* ───────────── hero ───────────── */}
      <section className="relative">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[460px] overflow-hidden">
          <span className="absolute -end-28 -top-28 size-[28rem] rounded-full bg-blush-100/90 blur-[100px]" />
          <span className="absolute -start-24 top-32 size-[20rem] rounded-full bg-sage-100/80 blur-[90px]" />
        </div>
        <div className="container-x relative pt-6 sm:pt-10">
          <div className="flex items-center justify-between gap-4">
            <nav aria-label="مسیر" className="flex items-center gap-1.5 text-[0.6875rem] text-ink-300">
              <Link href="/" className="transition-colors hover:text-ink-700">
                خانه
              </Link>
              <span aria-hidden>/</span>
              <span className="text-ink-500">تماس با ما</span>
            </nav>
            <span dir="ltr" aria-hidden className="hidden text-[0.625rem] font-medium tracking-[0.45em] text-ink-300 sm:block">
              CONTACT — ELARAD
            </span>
          </div>

          <div className="mt-10 grid gap-6 sm:mt-14 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <Rise>
                <p className="kicker mb-5">تماس با ما</p>
              </Rise>
              <WordsReveal text="هر سؤالی دارید، ما اینجا هستیم." className="display-lg max-w-[14ch] text-ink-900" delay={0.1} />
            </div>
            <div className="lg:col-span-5 lg:pb-3">
              <Rise delay={0.4} as="p" className="max-w-[46ch] text-[0.9375rem] leading-[2.05] text-ink-500">
                {contact.intro}
              </Rise>
              {contact.hours && (
                <Rise delay={0.5} className="mt-5 inline-flex items-center gap-2.5 rounded-full border border-line bg-cream-50/80 py-2 pe-4 ps-3 text-[0.75rem] text-ink-700 backdrop-blur">
                  <span className="relative flex size-2.5">
                    <span className="absolute inset-0 rounded-full bg-sage-500/60 motion-safe:animate-ping" />
                    <span className="relative size-2.5 rounded-full bg-sage-500" />
                  </span>
                  پاسخ‌گویی: {contact.hours}
                </Rise>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── channels ───────────── */}
      <section className="container-x mt-10 sm:mt-14" aria-label="راه‌های ارتباط">
        {hasChannels ? (
          <Stagger className="grid gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
            {phones.length > 0 && (
              <StaggerItem className="md:col-span-2 lg:col-span-1 lg:row-span-2">
                <div className="grain relative flex h-full flex-col overflow-hidden rounded-[28px] bg-night-900 p-6 text-cream-50 sm:p-8">
                  <span aria-hidden className="pointer-events-none absolute -end-16 -top-16 size-56 rounded-full bg-sage-500/25 blur-[70px]" />
                  <div className="relative flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-full bg-cream-50/10 text-sage-300">
                      <Phone className="size-[18px]" strokeWidth={1.7} />
                    </span>
                    <span dir="ltr" aria-hidden className="text-[0.625rem] tracking-[0.4em] text-cream-50/40">
                      CALL
                    </span>
                  </div>
                  <h2 className="relative mt-8 text-[1.25rem] font-bold sm:text-[1.5rem]">تماس تلفنی</h2>
                  <p className="relative mt-1.5 text-[0.75rem] leading-6 text-cream-50/55">روی شماره بزنید تا مستقیم تماس بگیرید.</p>
                  <ul className="relative mt-auto space-y-2 pt-8">
                    {phones.map((p, i) => (
                      <li key={`${p.number}-${i}`} className="group relative flex items-center gap-2 rounded-2xl border border-cream-50/10 bg-cream-50/[0.04] p-1.5 ps-4 transition-colors duration-300 hover:border-cream-50/25 hover:bg-cream-50/[0.08]">
                        <a href={telHref(p.number)} className="min-w-0 flex-1 py-1.5 after:absolute after:inset-0 after:rounded-2xl after:content-['']">
                          {p.label && <span className="block text-[0.6875rem] text-cream-50/50">{p.label}</span>}
                          <span dir="ltr" className="block text-right text-[1.125rem] font-bold tabular-nums tracking-wide sm:text-[1.25rem]">
                            {persian(p.number)}
                          </span>
                        </a>
                        <CopyButton value={latin(p.number)} label={`شمارهٔ ${p.label || 'تلفن'}`} className="text-cream-50/60 hover:bg-cream-50/10 hover:text-cream-50" />
                      </li>
                    ))}
                  </ul>
                </div>
              </StaggerItem>
            )}

            {contact.email && (
              <StaggerItem>
                <ChannelCard icon={Mail} tag="MAIL" title="ایمیل" note="برای همکاری، خرید سازمانی و پیشنهادها">
                  <div className="flex items-center gap-2">
                    <a href={`mailto:${contact.email}`} dir="ltr" className="min-w-0 flex-1 truncate text-[1rem] font-semibold text-ink-900 underline decoration-line underline-offset-[6px] transition-colors hover:decoration-sage-500 sm:text-[1.0625rem]">
                      {contact.email}
                    </a>
                    <CopyButton value={contact.email} label="ایمیل" className="text-ink-400 hover:bg-cream-200 hover:text-ink-900" />
                  </div>
                </ChannelCard>
              </StaggerItem>
            )}

            {contact.hours && (
              <StaggerItem>
                <ChannelCard icon={Clock} tag="HOURS" title="ساعات پاسخ‌گویی" note="خارج از این ساعت پیام بگذارید؛ اول وقت پاسخ می‌دهیم.">
                  <p className="text-[1rem] font-semibold leading-8 text-ink-900 sm:text-[1.0625rem]">{contact.hours}</p>
                </ChannelCard>
              </StaggerItem>
            )}

            {contact.address && (
              <StaggerItem className="md:col-span-2">
                <ChannelCard icon={MapPin} tag="VISIT" title="نشانی" tone="sage">
                  <p className="max-w-[60ch] text-[0.9375rem] font-medium leading-8 text-ink-900">{contact.address}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.75rem] text-ink-500">
                    {contact.postalCode && (
                      <span className="inline-flex items-center gap-2">
                        کد پستی
                        <span dir="ltr" className="font-semibold tabular-nums tracking-wider text-ink-800">
                          {postal(contact.postalCode)}
                        </span>
                      </span>
                    )}
                    <a href="#map" className="group inline-flex items-center gap-1 font-medium text-sage-700 hover:text-sage-600">
                      مشاهده روی نقشه
                      <ArrowLeft className="size-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
                    </a>
                  </div>
                </ChannelCard>
              </StaggerItem>
            )}
          </Stagger>
        ) : (
          <Reveal>
            <div className="flex flex-col items-start gap-3 rounded-[28px] border border-dashed border-line bg-cream-50 p-8 sm:p-10">
              <Sparkles className="size-5 text-sage-500" strokeWidth={1.6} />
              <p className="text-[1rem] font-semibold text-ink-900">راه‌های ارتباطی به‌زودی اینجا قرار می‌گیرند.</p>
              <p className="text-[0.8125rem] leading-7 text-ink-500">تا آن زمان، پاسخ بیشتر سؤال‌ها را در راهنمای خرید پیدا می‌کنید.</p>
            </div>
          </Reveal>
        )}
      </section>

      {/* ───────────── socials ───────────── */}
      <section className="container-x mt-16 sm:mt-24" aria-labelledby="socials-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Reveal>
            <span dir="ltr" aria-hidden className="block text-[0.625rem] font-medium tracking-[0.4em] text-ink-300">
              FOLLOW
            </span>
            <p className="kicker mt-4">شبکه‌های اجتماعی</p>
            <h2 id="socials-title" className="display-md mt-3 text-ink-900">
              {socials.length ? 'هر روز، کمی نزدیک‌تر' : 'به‌زودی در شبکه‌های اجتماعی'}
            </h2>
          </Reveal>
          {socials.length > 0 && (
            <Reveal delay={0.1}>
              <p className="max-w-[40ch] text-[0.8125rem] leading-7 text-ink-500">کالکشن‌های تازه، پشت صحنهٔ کارگاه‌ها و پیشنهادهای ویژه را زودتر از همه ببینید.</p>
            </Reveal>
          )}
        </div>

        {socials.length > 0 ? (
          <Stagger className={cn('mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4', socials.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2', socials.length >= 5 && 'lg:grid-cols-6')}>
            {socials.map((s) => {
              const Icon = SOCIAL_ICON[s.key];
              return (
                <StaggerItem key={s.key}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative flex h-full min-h-[150px] flex-col justify-between overflow-hidden rounded-[24px] border border-line-soft bg-cream-50 p-5 shadow-soft transition-[background-color,border-color,box-shadow,transform] duration-500 ease-silk hover:-translate-y-1 hover:border-ink-900 hover:bg-ink-900 hover:shadow-lift active:scale-[0.985] sm:min-h-[170px]"
                  >
                    <span className="sheen" aria-hidden />
                    <div className="flex items-start justify-between">
                      <span className="flex size-11 items-center justify-center rounded-full bg-cream-200 text-ink-800 transition-colors duration-500 group-hover:bg-cream-50/10 group-hover:text-sage-300">
                        <Icon className="size-[18px]" strokeWidth={1.7} />
                      </span>
                      <ArrowUpLeft className="size-4 text-ink-300 transition-[transform,color] duration-500 ease-silk group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-cream-50" strokeWidth={1.8} />
                    </div>
                    <div className="mt-6 min-w-0">
                      <p className="text-[0.9375rem] font-bold text-ink-900 transition-colors duration-500 group-hover:text-cream-50">{s.label}</p>
                      <p dir="ltr" className="mt-0.5 truncate text-right text-[0.6875rem] text-ink-400 transition-colors duration-500 group-hover:text-cream-50/60">
                        {socialHandle(s.url)}
                      </p>
                    </div>
                  </a>
                </StaggerItem>
              );
            })}
          </Stagger>
        ) : (
          <Reveal>
            <div className="mt-8 flex flex-wrap items-center gap-2 rounded-[24px] border border-dashed border-line bg-cream-50/60 p-5 sm:p-6">
              {SOON.map((s) => {
                const Icon = SOCIAL_ICON[s.key];
                return (
                  <span key={s.key} className="inline-flex items-center gap-2 rounded-full border border-line-soft bg-cream-50 px-3.5 py-2 text-[0.75rem] text-ink-400">
                    <Icon className="size-3.5" strokeWidth={1.7} />
                    {s.label}
                  </span>
                );
              })}
              <span className="ms-auto text-[0.6875rem] text-ink-300">به‌زودی</span>
            </div>
          </Reveal>
        )}
      </section>

      {/* ───────────── map ───────────── */}
      <section id="map" className="container-x mt-16 scroll-mt-24 sm:mt-24" aria-labelledby="map-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Reveal>
            <span dir="ltr" aria-hidden className="block text-[0.625rem] font-medium tracking-[0.4em] text-ink-300">
              LOCATION
            </span>
            <p className="kicker mt-4">نشانی روی نقشه</p>
            <h2 id="map-title" className="display-md mt-3 text-ink-900">
              ما را روی نقشه پیدا کنید
            </h2>
          </Reveal>
        </div>

        <Reveal className="mt-8 sm:mt-10">
          <div className="relative">
            <StoreMap
              lat={contact.lat}
              lng={contact.lng}
              label="فروشگاه الارادشاپ"
              className="aspect-[4/5] rounded-[28px] shadow-lift sm:aspect-[16/9] sm:rounded-[36px] lg:aspect-[21/9]"
            />
            {/* route card — floats over the map on large screens, stacks below on phones */}
            <div className="relative z-30 -mt-10 mx-3 rounded-[24px] bg-cream-50 p-5 shadow-float sm:mx-6 sm:p-6 lg:absolute lg:bottom-6 lg:end-6 lg:m-0 lg:w-[380px]">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sage-100 text-sage-700">
                  <MapPin className="size-[18px]" strokeWidth={1.7} />
                </span>
                <div className="min-w-0">
                  <p className="text-[0.875rem] font-bold text-ink-900">فروشگاه الارادشاپ</p>
                  <p className="mt-1 text-[0.75rem] leading-6 text-ink-500">{contact.address || 'نشانی دقیق به‌زودی اعلام می‌شود.'}</p>
                </div>
              </div>
              <p className="mb-2.5 mt-5 text-[0.6875rem] font-medium text-ink-400">مسیریابی با</p>
              <RouteButtons lat={contact.lat} lng={contact.lng} />
            </div>
          </div>
        </Reveal>
      </section>

      {/* ───────────── before you call ───────────── */}
      <section className="container-x py-16 sm:py-24" aria-label="پیوندهای مفید">
        <Stagger className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {[
            { href: '/help', icon: LifeBuoy, title: 'راهنمای خرید و سایز', body: 'پاسخ پرتکرارترین سؤال‌ها دربارهٔ سایز، ارسال و بازگشت کالا.' },
            { href: '/terms', icon: ScrollText, title: 'قوانین و مقررات', body: 'شرایط خرید، ارسال، بازگشت کالا و حریم خصوصی به زبان ساده.' },
          ].map((l) => (
            <StaggerItem key={l.href}>
              <Link
                href={l.href}
                className="group flex items-center gap-4 rounded-[24px] border border-line-soft bg-cream-100 p-5 transition-colors duration-500 hover:border-sage-300 hover:bg-sage-50 sm:p-6"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-cream-50 text-sage-700 shadow-soft">
                  <l.icon className="size-5" strokeWidth={1.6} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.9375rem] font-bold text-ink-900">{l.title}</span>
                  <span className="mt-0.5 block text-[0.75rem] leading-6 text-ink-500">{l.body}</span>
                </span>
                <ArrowLeft className="size-4 shrink-0 text-ink-300 transition-[transform,color] duration-500 ease-silk group-hover:-translate-x-1 group-hover:text-ink-900" />
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </section>
    </div>
  );
}

function ChannelCard({
  icon: Icon,
  tag,
  title,
  note,
  tone = 'cream',
  children,
}: {
  icon: React.ElementType;
  tag: string;
  title: string;
  note?: string;
  tone?: 'cream' | 'sage';
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-[28px] border p-6 shadow-soft transition-shadow duration-500 hover:shadow-lift sm:p-7',
        tone === 'sage' ? 'border-sage-200 bg-sage-50' : 'border-line-soft bg-cream-50',
      )}
    >
      <div className="flex items-center justify-between">
        <span className={cn('flex size-11 items-center justify-center rounded-full', tone === 'sage' ? 'bg-cream-50 text-sage-700' : 'bg-cream-200 text-ink-800')}>
          <Icon className="size-[18px]" strokeWidth={1.7} />
        </span>
        <span dir="ltr" aria-hidden className="text-[0.625rem] tracking-[0.4em] text-ink-300">
          {tag}
        </span>
      </div>
      <h2 className="mt-6 text-[0.8125rem] font-medium text-ink-500">{title}</h2>
      <div className="mt-2">{children}</div>
      {note && <p className="mt-auto pt-4 text-[0.6875rem] leading-6 text-ink-400">{note}</p>}
    </div>
  );
}
