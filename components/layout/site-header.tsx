'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { ArrowLeft, ChevronDown, Menu, Phone, Search, ShoppingBag, User, X } from 'lucide-react';
import type { CategoryNode } from '@/lib/types';
import type { PublicContact } from '@/lib/site-content-shared';
import { useAuth, useCart, useHydrated } from '@/lib/store';
import { cn } from '@/lib/utils';
import { num, toman } from '@/lib/format';
import { Sheet } from '@/components/ui/misc';
import { useSearchModal } from '@/components/layout/search-modal';
import { SocialIcon, telHref } from '@/components/layout/social-icons';

const EASE = [0.22, 1, 0.36, 1] as const;

const NAV = [
  { href: '/', label: 'خانه' },
  { href: '/shop', label: 'فروشگاه', mega: true },
  { href: '/shop?sort=newest', label: 'تازه‌ها' },
  { href: '/blog', label: 'مجله' },
  { href: '/about', label: 'درباره ما' },
  { href: '/contact', label: 'تماس با ما' },
] as const;

const isActive = (pathname: string, href: string) => {
  const path = href.split('?')[0];
  if (href.includes('?')) return false;
  return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);
};

export function SiteHeader({
  categories,
  freeShippingThreshold,
  contact,
}: {
  categories: CategoryNode[];
  freeShippingThreshold: number;
  contact: PublicContact;
}) {
  const pathname = usePathname();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [mega, setMega] = React.useState(false);
  const [hoverNav, setHoverNav] = React.useState<string | null>(null);
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const headerRef = React.useRef<HTMLElement>(null);
  const search = useSearchModal();
  const cartCount = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const openCart = useCart((s) => s.open);
  const user = useAuth((s) => s.user);
  const hydrated = useHydrated();
  const phone = contact.contact.phones[0]?.number;

  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 16));

  const announcements = React.useMemo(
    () => [
      `ارسال رایگان برای خریدهای بالای ${toman(freeShippingThreshold)}`,
      'بازگشت آسان تا ۷ روز پس از دریافت',
      'بسته‌بندی محرمانه و پرداخت امن بانکی',
    ],
    [freeShippingThreshold],
  );

  React.useEffect(() => {
    setMenuOpen(false);
    setMega(false);
  }, [pathname]);

  // mega panel: hover-intent open, delayed close, Esc / outside click
  const openMega = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMega(true);
  };
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMega(false), 220);
  };
  React.useEffect(() => {
    if (!mega) return;
    const onDown = (e: PointerEvent) => !headerRef.current?.contains(e.target as Node) && setMega(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMega(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [mega]);

  const transparent = pathname === '/' && !scrolled && !mega;

  return (
    <>
      <AnnouncementBar items={announcements} phone={phone} />

      <header
        ref={headerRef}
        onMouseLeave={scheduleClose}
        className={cn(
          'sticky top-0 z-50 transition-[background-color,box-shadow,border-color] duration-500 ease-silk',
          transparent
            ? 'border-b border-transparent bg-transparent'
            : 'border-b border-line-soft/80 bg-cream-50/80 shadow-[0_10px_30px_-24px_rgba(48,44,41,.35)] backdrop-blur-xl backdrop-saturate-150',
        )}
      >
        <div className="container-x">
          <div className={cn('grid grid-cols-[1fr_auto_1fr] items-center gap-3 transition-[height] duration-500 ease-silk', scrolled ? 'h-14 sm:h-16' : 'h-16 sm:h-[76px]')}>
            {/* ── start ── */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="-ms-1.5 flex size-11 items-center justify-center rounded-full text-ink-800 transition-colors hover:bg-cream-200 lg:hidden"
                aria-label="منوی اصلی"
                aria-expanded={menuOpen}
              >
                <Menu className="size-[1.3rem]" strokeWidth={1.6} />
              </button>
              <Logo className="hidden lg:flex" />
            </div>

            {/* ── center: logo on mobile, nav on desktop ── */}
            <Logo className="lg:hidden" />
            <nav aria-label="ناوبری اصلی" className="hidden lg:block" onMouseLeave={() => setHoverNav(null)}>
              <ul className="flex items-center gap-0.5 rounded-full border border-line/70 bg-white/50 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,.8)] backdrop-blur-md">
                {NAV.map((item) => {
                  const active = isActive(pathname, item.href) || ('mega' in item && mega);
                  const highlighted = hoverNav === item.href;
                  return (
                    <li
                      key={item.href}
                      className="relative"
                      onMouseEnter={() => {
                        setHoverNav(item.href);
                        if ('mega' in item) openMega();
                        else scheduleClose();
                      }}
                    >
                      {highlighted && (
                        <motion.span
                          layoutId="nav-hover"
                          className="absolute inset-0 rounded-full bg-white shadow-[0_4px_14px_-6px_rgba(48,44,41,.25)]"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        />
                      )}
                      <Link
                        href={item.href}
                        onClick={(e) => {
                          if ('mega' in item && !mega) {
                            e.preventDefault();
                            openMega();
                          } else setMega(false);
                        }}
                        aria-expanded={'mega' in item ? mega : undefined}
                        aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                        className={cn(
                          'relative z-10 flex h-9 items-center gap-1 whitespace-nowrap rounded-full px-4 text-[0.8125rem] transition-colors duration-300',
                          active ? 'font-semibold text-ink-900' : 'text-ink-500 hover:text-ink-900',
                        )}
                      >
                        {item.label}
                        {'mega' in item && <ChevronDown className={cn('size-3.5 text-ink-300 transition-transform duration-300', mega && 'rotate-180')} strokeWidth={2} />}
                        {isActive(pathname, item.href) && (
                          <motion.span layoutId="nav-active" className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-sage-500" />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* ── end: actions ── */}
            <div className="flex items-center justify-end gap-1 sm:gap-1.5">
              {/* desktop: obvious search field */}
              <button
                type="button"
                onClick={search.open}
                className="group hidden h-10 w-[13.5rem] items-center gap-2.5 rounded-full border border-line bg-white/70 pe-1.5 ps-3.5 text-ink-400 shadow-[inset_0_1px_0_rgba(255,255,255,.9)] transition-all duration-300 hover:border-sage-300 hover:bg-white hover:shadow-soft xl:flex xl:w-[16rem]"
                aria-label="جست‌وجو در محصولات"
              >
                <Search className="size-4 text-ink-700 transition-transform duration-300 group-hover:scale-110" strokeWidth={1.9} />
                <span className="flex-1 truncate text-start text-[0.75rem]">جست‌وجو در محصولات…</span>
                <kbd className="flex h-7 items-center gap-0.5 rounded-full bg-cream-200 px-2 font-sans text-[0.625rem] text-ink-500" dir="ltr">
                  Ctrl K
                </kbd>
              </button>
              {/* compact search (mobile + lg) */}
              <button
                type="button"
                onClick={search.open}
                className="flex size-11 items-center justify-center rounded-full bg-cream-200/80 text-ink-800 transition-colors hover:bg-cream-300 sm:size-10 xl:hidden"
                aria-label="جست‌وجو"
              >
                <Search className="size-[1.1rem]" strokeWidth={1.9} />
              </button>

              <Link
                href="/users"
                className="hidden size-10 items-center justify-center rounded-full text-ink-700 transition-colors hover:bg-cream-200 sm:flex"
                aria-label={user ? `حساب کاربری ${user.name}` : 'ورود به حساب'}
              >
                {hydrated && user ? (
                  <span className="flex size-8 items-center justify-center rounded-full bg-sage-100 text-[0.75rem] font-semibold text-sage-700 ring-1 ring-sage-200">
                    {(user.name || 'م').trim().charAt(0)}
                  </span>
                ) : (
                  <User className="size-[1.15rem]" strokeWidth={1.7} />
                )}
              </Link>

              <button
                type="button"
                onClick={openCart}
                className="group relative flex h-11 items-center gap-2 rounded-full bg-ink-900 pe-2 ps-3 text-cream-50 shadow-[0_10px_24px_-14px_rgba(48,44,41,.8)] transition-all duration-300 hover:bg-ink-800 active:scale-95 sm:h-10 sm:pe-3.5 sm:ps-3"
                aria-label={`سبد خرید${hydrated && cartCount ? `، ${num(cartCount)} کالا` : ''}`}
              >
                <ShoppingBag className="size-[1.05rem] transition-transform duration-300 group-hover:-rotate-6" strokeWidth={1.8} />
                <span className="hidden text-[0.75rem] font-medium sm:inline">سبد</span>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={hydrated ? cartCount : 'x'}
                    initial={{ y: -10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 10, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className={cn(
                      'flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[0.625rem] font-semibold',
                      hydrated && cartCount > 0 ? 'bg-sage-400 text-ink-900' : 'bg-white/15 text-cream-200',
                    )}
                  >
                    {hydrated ? num(cartCount) : num(0)}
                  </motion.span>
                </AnimatePresence>
              </button>
            </div>
          </div>
        </div>

        {/* ── desktop mega panel ── */}
        <AnimatePresence>
          {mega && (
            <motion.div
              initial={{ opacity: 0, y: -8, clipPath: 'inset(0 0 100% 0)' }}
              animate={{ opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' }}
              exit={{ opacity: 0, y: -6, clipPath: 'inset(0 0 100% 0)' }}
              transition={{ duration: 0.45, ease: EASE }}
              onMouseEnter={openMega}
              onClickCapture={(e) => (e.target as HTMLElement).closest('a') && setMega(false)}
              className="absolute inset-x-0 top-full hidden border-b border-line-soft bg-cream-50/95 shadow-[0_30px_60px_-40px_rgba(48,44,41,.45)] backdrop-blur-2xl lg:block"
            >
              <MegaPanel categories={categories} />
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} categories={categories} contact={contact} onSearch={search.open} pathname={pathname} />
    </>
  );
}

/* ─────────────────────────────── logo ─────────────────────────────── */
function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn('group flex items-center gap-2.5', className)} aria-label="الاردشاپ، صفحهٔ اصلی">
      <span className="relative flex size-9 items-center justify-center overflow-hidden rounded-full bg-ink-900 text-cream-50 shadow-[0_8px_18px_-10px_rgba(48,44,41,.8)] transition-transform duration-500 ease-silk group-hover:rotate-[-8deg] sm:size-10">
        <svg viewBox="0 0 40 40" className="size-full" aria-hidden>
          <path d="M20 9.5 11.8 30.5M20 9.5l8.2 21M14.6 23.4h10.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="20" cy="9.5" r="1.6" className="fill-sage-300" />
        </svg>
        <span className="sheen" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[1.0625rem] font-extrabold tracking-tight text-ink-900 sm:text-[1.125rem]">الاردشاپ</span>
        <span className="mt-1 hidden text-[0.5rem] font-medium tracking-[0.42em] text-ink-300 sm:block" dir="ltr">
          ALARAD
        </span>
      </span>
    </Link>
  );
}

/* ─────────────────────────── announcement bar ─────────────────────────── */
function AnnouncementBar({ items, phone }: { items: string[]; phone?: string }) {
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % items.length), 4800);
    return () => clearInterval(t);
  }, [items.length]);
  return (
    <div className="relative z-[51] overflow-hidden bg-night-900 text-cream-100">
      <div aria-hidden className="pointer-events-none absolute -top-10 left-1/2 h-20 w-[60%] -translate-x-1/2 rounded-full bg-sage-500/25 blur-3xl" />
      <div className="container-x relative flex h-9 items-center justify-between gap-4">
        <span className="hidden items-center gap-1.5 text-[0.6875rem] text-cream-200/70 md:flex">
          {phone && (
            <a href={telHref(phone)} className="flex items-center gap-1.5 transition-colors hover:text-cream-50">
              <Phone className="size-3" strokeWidth={2} />
              <span dir="ltr">{phone}</span>
            </a>
          )}
        </span>
        <div className="relative h-5 flex-1 overflow-hidden text-center md:flex-none" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={i}
              initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(4px)' }}
              transition={{ duration: 0.5, ease: EASE }}
              className="flex items-center justify-center gap-2 text-[0.6875rem] leading-5 tracking-wide"
            >
              <span className="size-1 rounded-full bg-sage-300" />
              {items[i]}
            </motion.p>
          </AnimatePresence>
        </div>
        <span className="hidden items-center gap-4 text-[0.6875rem] text-cream-200/70 md:flex">
          <Link href="/users/orders" className="transition-colors hover:text-cream-50">
            پیگیری سفارش
          </Link>
          <Link href="/help" className="transition-colors hover:text-cream-50">
            راهنمای خرید
          </Link>
        </span>
      </div>
    </div>
  );
}

/* ─────────────────────────────── mega panel ─────────────────────────────── */
function MegaPanel({ categories }: { categories: CategoryNode[] }) {
  const cards = categories.slice(0, 4);
  return (
    <div className="container-x grid grid-cols-[15rem_1fr] gap-10 py-8">
      <div className="flex flex-col">
        <p className="kicker">فروشگاه الاردشاپ</p>
        <p className="mt-3 text-[1.375rem] font-extrabold leading-snug text-ink-900">هر چیزی که هر روز لمسش می‌کنید.</p>
        <ul className="mt-5 space-y-0.5">
          {[
            { href: '/shop', label: 'همهٔ محصولات' },
            { href: '/shop?sort=newest', label: 'تازه‌ترین‌ها' },
            { href: '/shop?sort=popular', label: 'پرفروش‌ترین‌ها' },
            { href: '/shop?tag=winter', label: 'کالکشن زمستان' },
            { href: '/shop?tag=gift', label: 'پیشنهاد هدیه' },
          ].map((l, i) => (
            <motion.li key={l.href} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + i * 0.04, duration: 0.4, ease: EASE }}>
              <Link href={l.href} className="group flex items-center justify-between rounded-xl px-2 py-2 text-[0.8125rem] text-ink-600 transition-colors hover:bg-cream-200/70 hover:text-ink-900">
                {l.label}
                <ArrowLeft className="size-3.5 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" strokeWidth={2} />
              </Link>
            </motion.li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {cards.map((c, i) => (
          <motion.div key={c.slug} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 + i * 0.06, duration: 0.5, ease: EASE }}>
            <Link href={`/shop/${c.slug}`} className="group relative block aspect-[4/3] overflow-hidden rounded-[22px] bg-cream-200">
              {c.image && (
                <Image src={c.image} alt="" fill sizes="240px" className="object-cover transition-transform duration-[900ms] ease-silk group-hover:scale-110" />
              )}
              <span className="absolute inset-0 bg-gradient-to-t from-night-950/70 via-night-950/10 to-transparent" />
              <span className="absolute inset-x-3 bottom-3 flex items-end justify-between">
                <span>
                  <span className="block text-[0.9375rem] font-bold text-cream-50">{c.name}</span>
                  <span className="text-[0.625rem] text-cream-200/80">{num(c.productCount)} محصول</span>
                </span>
                <span className="flex size-8 items-center justify-center rounded-full bg-cream-50/90 text-ink-900 transition-transform duration-500 ease-silk group-hover:-rotate-45">
                  <ArrowLeft className="size-3.5" strokeWidth={2} />
                </span>
              </span>
            </Link>
            {c.children.length > 0 && (
              <ul className="mt-3 space-y-1 px-1">
                {c.children.slice(0, 5).map((ch) => (
                  <li key={ch.slug}>
                    <Link href={`/shop/${ch.slug}`} className="text-[0.75rem] text-ink-500 transition-colors hover:text-sage-700">
                      {ch.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────── mobile menu ─────────────────────────────── */
function MobileMenu({
  open,
  onClose,
  categories,
  contact,
  onSearch,
  pathname,
}: {
  open: boolean;
  onClose: () => void;
  categories: CategoryNode[];
  contact: PublicContact;
  onSearch: () => void;
  pathname: string;
}) {
  const [group, setGroup] = React.useState<string | null>(null);
  const phone = contact.contact.phones[0]?.number;
  return (
    <Sheet open={open} onClose={onClose} side="end" className="!w-[min(440px,94vw)]">
      <div className="flex min-h-full flex-col">
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <Logo />
          <button onClick={onClose} aria-label="بستن منو" className="flex size-10 items-center justify-center rounded-full bg-cream-200/80 text-ink-700">
            <X className="size-4" strokeWidth={1.8} />
          </button>
        </div>

        <div className="px-5">
          <button
            type="button"
            onClick={() => {
              onClose();
              setTimeout(onSearch, 250);
            }}
            className="mt-3 flex h-12 w-full items-center gap-3 rounded-2xl border border-line bg-white px-4 text-[0.8125rem] text-ink-400 shadow-soft"
          >
            <Search className="size-4 text-ink-800" strokeWidth={1.9} />
            جست‌وجو در محصولات…
          </button>

          <nav className="mt-5" aria-label="منوی موبایل">
            <ul>
              {NAV.map((item, i) => (
                <motion.li
                  key={item.href}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 + i * 0.045, duration: 0.5, ease: EASE }}
                  className="border-b border-line-soft"
                >
                  <Link href={item.href} onClick={onClose} className="group flex items-center gap-4 py-3.5">
                    <span className="w-6 font-mono text-[0.6875rem] text-ink-300" dir="ltr">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className={cn('flex-1 text-[1.1875rem] font-bold', isActive(pathname, item.href) ? 'text-ink-900' : 'text-ink-700')}>{item.label}</span>
                    <ArrowLeft className="size-4 text-ink-300 transition-transform duration-300 group-active:-translate-x-1" strokeWidth={1.8} />
                  </Link>
                </motion.li>
              ))}
            </ul>
          </nav>
        </div>

        {/* categories */}
        <div className="mt-7">
          <p className="kicker px-5">دسته‌بندی‌ها</p>
          <div className="rail no-scrollbar mt-3 flex gap-2.5 overflow-x-auto px-5 pb-1">
            {categories.map((c) => (
              <Link key={c.slug} href={`/shop/${c.slug}`} onClick={onClose} className="relative aspect-[3/4] w-[30%] min-w-[112px] shrink-0 overflow-hidden rounded-2xl bg-cream-200">
                {c.image && <Image src={c.image} alt="" fill sizes="140px" className="object-cover" />}
                <span className="absolute inset-0 bg-gradient-to-t from-night-950/65 to-transparent" />
                <span className="absolute inset-x-2.5 bottom-2.5 text-[0.75rem] font-semibold text-cream-50">{c.name}</span>
              </Link>
            ))}
          </div>
          <div className="mt-3 px-5">
            {categories
              .filter((c) => c.children.length > 0)
              .map((c) => (
                <div key={c.slug} className="border-b border-line-soft">
                  <button
                    type="button"
                    onClick={() => setGroup((g) => (g === c.slug ? null : c.slug))}
                    aria-expanded={group === c.slug}
                    className="flex w-full items-center justify-between py-3 text-[0.875rem] text-ink-800"
                  >
                    {c.name}
                    <ChevronDown className={cn('size-4 text-ink-300 transition-transform duration-300', group === c.slug && 'rotate-180')} strokeWidth={1.6} />
                  </button>
                  <AnimatePresence initial={false}>
                    {group === c.slug && (
                      <motion.ul
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: EASE }}
                        className="overflow-hidden ps-3"
                      >
                        <li>
                          <Link href={`/shop/${c.slug}`} onClick={onClose} className="block py-2 text-[0.8125rem] font-medium text-sage-700">
                            همهٔ {c.name}
                          </Link>
                        </li>
                        {c.children.map((ch) => (
                          <li key={ch.slug}>
                            <Link href={`/shop/${ch.slug}`} onClick={onClose} className="block py-2 text-[0.8125rem] text-ink-600">
                              {ch.name}
                            </Link>
                            {ch.children.length > 0 && (
                              <ul className="ps-3">
                                {ch.children.map((g) => (
                                  <li key={g.slug}>
                                    <Link href={`/shop/${g.slug}`} onClick={onClose} className="block py-1.5 text-[0.75rem] text-ink-500">
                                      {g.name}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </li>
                        ))}
                        <li className="h-2" />
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </div>
              ))}
          </div>
        </div>

        {/* account + contact */}
        <div className="mt-auto space-y-3 p-5 pt-8">
          <Link href="/users" onClick={onClose} className="flex items-center justify-between rounded-2xl bg-ink-900 px-4 py-3.5 text-cream-50">
            <span className="flex items-center gap-3">
              <User className="size-4" strokeWidth={1.8} />
              <span className="text-[0.8125rem] font-medium">حساب کاربری و سفارش‌ها</span>
            </span>
            <ArrowLeft className="size-4" strokeWidth={1.8} />
          </Link>
          {(phone || contact.socials.length > 0) && (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-sage-50 px-4 py-3">
              {phone ? (
                <a href={telHref(phone)} className="flex items-center gap-2 text-[0.75rem] text-sage-700">
                  <Phone className="size-3.5" strokeWidth={2} />
                  <span dir="ltr">{phone}</span>
                </a>
              ) : (
                <span className="text-[0.75rem] text-sage-700">ما را دنبال کنید</span>
              )}
              <span className="flex items-center gap-1">
                {contact.socials.slice(0, 4).map((s) => (
                  <a
                    key={s.key}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="flex size-9 items-center justify-center rounded-full bg-white text-ink-700"
                  >
                    <SocialIcon name={s.key} className="size-4" />
                  </a>
                ))}
              </span>
            </div>
          )}
        </div>
      </div>
    </Sheet>
  );
}
