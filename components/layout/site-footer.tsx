import Link from 'next/link';
import { ArrowLeft, Clock3, Mail, MapPin, Phone } from 'lucide-react';
import type { CategoryNode } from '@/lib/types';
import type { PublicContact } from '@/lib/site-content-shared';
import { NewsletterForm } from '@/components/layout/newsletter-form';
import { SocialIcon, telHref } from '@/components/layout/social-icons';
import { BackToTop, FooterWordmark } from '@/components/layout/footer-motion';

const TICKER = ['لطافت در هر قدم', 'الیاف طبیعی و نرم', 'ارسال به سراسر ایران', 'بازگشت ۷ روزه بدون پرسش', 'بسته‌بندی محرمانه', 'پرداخت امن بانکی'];

export function SiteFooter({ categories, contact }: { categories: CategoryNode[]; contact: PublicContact }) {
  const { phones, email, hours, address } = contact.contact;
  const year = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric' }).format(new Date());

  return (
    <footer className="grain relative mt-10 overflow-hidden rounded-t-[36px] bg-night-900 text-cream-100 sm:mt-16 sm:rounded-t-[56px]">
      {/* ── animated background ── */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <span className="absolute -top-40 start-[-10%] size-[34rem] rounded-full bg-sage-600/30 blur-[110px] animate-drift" />
        <span className="absolute top-1/3 end-[-12%] size-[30rem] rounded-full bg-blush-500/20 blur-[120px] animate-drift-slow" />
        <span className="absolute bottom-[-10rem] left-1/3 size-[26rem] rounded-full bg-cream-300/10 blur-[100px] animate-drift" style={{ animationDelay: '-9s' }} />
        {/* fine grid */}
        <span className="absolute inset-0 opacity-[0.05] [background-image:linear-gradient(rgba(255,252,249,.9)_1px,transparent_1px),linear-gradient(90deg,rgba(255,252,249,.9)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(ellipse_at_top,#000_20%,transparent_70%)]" />
        {/* drifting thread */}
        <svg className="absolute inset-x-0 top-24 h-40 w-full opacity-40 sm:top-28" viewBox="0 0 1440 160" preserveAspectRatio="none" fill="none">
          <path
            d="M-20 110 C 180 20, 360 150, 560 80 S 920 10, 1100 90 S 1380 140, 1460 60"
            stroke="url(#thread)"
            strokeWidth="1.2"
            strokeDasharray="6 10"
            className="[animation:thread-flow_18s_linear_infinite]"
          />
          <defs>
            <linearGradient id="thread" x1="0" x2="1">
              <stop offset="0" stopColor="#c3cebb" stopOpacity="0" />
              <stop offset=".4" stopColor="#c3cebb" />
              <stop offset=".75" stopColor="#e9d2cb" />
              <stop offset="1" stopColor="#e9d2cb" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="relative">
        {/* ── ticker ── */}
        <div className="mask-x overflow-hidden border-b border-white/[0.07] py-4">
          <div className="marquee-track flex w-max animate-marquee gap-10 whitespace-nowrap text-[0.8125rem] text-cream-200/55">
            {[...TICKER, ...TICKER, ...TICKER, ...TICKER].map((t, i) => (
              <span key={i} className="flex items-center gap-10">
                {t}
                <svg viewBox="0 0 12 12" className="size-2.5 text-sage-300/70" aria-hidden>
                  <path d="M6 0 7.4 4.6 12 6 7.4 7.4 6 12 4.6 7.4 0 6 4.6 4.6Z" fill="currentColor" />
                </svg>
              </span>
            ))}
          </div>
        </div>

        <div className="container-x">
          {/* ── newsletter / CTA ── */}
          <div className="grid gap-8 py-12 sm:py-16 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16">
            <div>
              <p className="kicker !text-sage-300">خبرنامهٔ الاردشاپ</p>
              <h2 className="display-md mt-4 max-w-[18ch] text-cream-50">
                اولین نفری باشید که <span className="text-sage-300">کالکشن تازه</span> را می‌بیند.
              </h2>
            </div>
            <div>
              <p className="mb-4 max-w-md text-[0.8125rem] leading-7 text-cream-200/60">
                ماهی یک یا دو پیام، بدون شلوغی: کالکشن‌های جدید، تخفیف‌های محدود و نکته‌های نگهداری از الیاف طبیعی.
              </p>
              <NewsletterForm tone="dark" />
            </div>
          </div>

          <div className="h-px bg-gradient-to-l from-transparent via-white/15 to-transparent" />

          {/* ── link columns ── */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:py-14 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1.35fr]">
            <div className="col-span-2 lg:col-span-1">
              <Link href="/" className="inline-flex items-center gap-2.5" aria-label="الاردشاپ">
                <span className="flex size-10 items-center justify-center rounded-full bg-cream-50 text-ink-900">
                  <svg viewBox="0 0 40 40" className="size-full" aria-hidden>
                    <path d="M20 9.5 11.8 30.5M20 9.5l8.2 21M14.6 23.4h10.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
                    <circle cx="20" cy="9.5" r="1.6" className="fill-sage-500" />
                  </svg>
                </span>
                <span className="text-lg font-extrabold text-cream-50">الاردشاپ</span>
              </Link>
              <p className="mt-4 max-w-xs text-[0.8125rem] leading-7 text-cream-200/60">
                پوشاک زیره و اکسسوری‌هایی که لطافت را به روزمرگی می‌آورند — الیاف نخی، رنگ‌های آرام و دوخت تمیز.
              </p>
              {contact.socials.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  {contact.socials.map((s) => (
                    <a
                      key={s.key}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${s.label} الاردشاپ`}
                      title={s.label}
                      className="group flex size-10 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-cream-200 transition-all duration-300 hover:-translate-y-1 hover:border-sage-300/50 hover:bg-sage-300 hover:text-ink-900"
                    >
                      <SocialIcon name={s.key} className="size-[1.05rem]" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <FooterCol
              title="فروشگاه"
              links={[
                ...categories.slice(0, 5).map((c) => ({ label: c.name, href: `/shop/${c.slug}` })),
                { label: 'همهٔ محصولات', href: '/shop' },
                { label: 'تازه‌ترین‌ها', href: '/shop?sort=newest' },
              ]}
            />
            <FooterCol
              title="حساب کاربری"
              links={[
                { label: 'ورود و ثبت‌نام', href: '/users/login' },
                { label: 'سفارش‌های من', href: '/users/orders' },
                { label: 'علاقه‌مندی‌ها', href: '/users/wishlist' },
                { label: 'پیگیری مرسوله', href: '/users/login#track' },
                { label: 'سبد خرید', href: '/cart' },
              ]}
            />
            <FooterCol
              title="الاردشاپ"
              links={[
                { label: 'دربارهٔ ما', href: '/about' },
                { label: 'تماس با ما', href: '/contact' },
                { label: 'قوانین و مقررات', href: '/terms' },
                { label: 'راهنمای سایزبندی', href: '/help#sizes' },
                { label: 'بازگشت و تعویض', href: '/help#returns' },
                { label: 'مجلهٔ الاردشاپ', href: '/blog' },
              ]}
            />

            <div className="col-span-2 lg:col-span-1">
              <p className="mb-4 text-[0.75rem] font-semibold tracking-wide text-cream-50">ارتباط با ما</p>
              <ul className="space-y-3 text-[0.8125rem] text-cream-200/70">
                {phones.slice(0, 2).map((p) => (
                  <li key={p.number}>
                    <a href={telHref(p.number)} className="group flex items-center gap-3 transition-colors hover:text-cream-50">
                      <ContactIcon>
                        <Phone className="size-3.5" strokeWidth={1.8} />
                      </ContactIcon>
                      <span>
                        {p.label && <span className="block text-[0.625rem] text-cream-200/45">{p.label}</span>}
                        <span dir="ltr">{p.number}</span>
                      </span>
                    </a>
                  </li>
                ))}
                {email && (
                  <li>
                    <a href={`mailto:${email}`} className="flex items-center gap-3 transition-colors hover:text-cream-50">
                      <ContactIcon>
                        <Mail className="size-3.5" strokeWidth={1.8} />
                      </ContactIcon>
                      <span dir="ltr">{email}</span>
                    </a>
                  </li>
                )}
                {hours && (
                  <li className="flex items-center gap-3">
                    <ContactIcon>
                      <Clock3 className="size-3.5" strokeWidth={1.8} />
                    </ContactIcon>
                    {hours}
                  </li>
                )}
                {address && (
                  <li>
                    <Link href="/contact" className="flex items-start gap-3 leading-6 transition-colors hover:text-cream-50">
                      <ContactIcon>
                        <MapPin className="size-3.5" strokeWidth={1.8} />
                      </ContactIcon>
                      <span className="line-clamp-3">{address}</span>
                    </Link>
                  </li>
                )}
              </ul>
              <Link
                href="/contact"
                className="group mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-cream-50 px-4 text-[0.75rem] font-medium text-ink-900 transition-all duration-300 hover:gap-3 hover:bg-white"
              >
                صفحهٔ تماس و نقشه
                <ArrowLeft className="size-3.5" strokeWidth={2} />
              </Link>
            </div>
          </div>

          {/* ── bottom bar ── */}
          <div className="flex flex-col-reverse items-center justify-between gap-4 border-t border-white/[0.08] py-6 sm:flex-row">
            <p className="text-[0.6875rem] text-cream-200/45">
              © {year} الاردشاپ — تمام حقوق محفوظ است.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[0.6875rem] text-cream-200/55">
              <Link href="/terms" className="transition-colors hover:text-cream-50">
                قوانین و مقررات
              </Link>
              <Link href="/terms#privacy" className="transition-colors hover:text-cream-50">
                حریم خصوصی
              </Link>
              <Link href="/help" className="transition-colors hover:text-cream-50">
                سؤالات پرتکرار
              </Link>
              <BackToTop />
            </div>
          </div>
        </div>

        <FooterWordmark />
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <p className="mb-4 text-[0.75rem] font-semibold tracking-wide text-cream-50">{title}</p>
      <ul className="space-y-2.5 text-[0.8125rem] text-cream-200/60">
        {links.map((l) => (
          <li key={l.href + l.label}>
            <Link href={l.href} className="group relative inline-flex items-center gap-1.5 transition-colors duration-300 hover:text-cream-50">
              <span className="h-px w-0 bg-sage-300 transition-all duration-500 ease-silk group-hover:w-3" />
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ContactIcon({ children }: { children: React.ReactNode }) {
  return <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-sage-300">{children}</span>;
}
