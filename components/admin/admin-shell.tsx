'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ExternalLink, KeyRound, LogOut, Menu, PanelRightClose, PanelRightOpen, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { num } from '@/lib/format';
import { ConfirmProvider } from '@/components/admin/confirm';
import { CommandPalette } from '@/components/admin/command-palette';
import { NAV, SEGMENT_LABEL, isActive, type ShellBadges } from '@/components/admin/nav';

export type { ShellBadges };

export function AdminShell({
  admin,
  badges,
  logout,
  initialCollapsed,
  children,
}: {
  admin: { name: string; phone: string };
  badges: ShellBadges;
  logout: () => Promise<void>;
  initialCollapsed: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawer, setDrawer] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(initialCollapsed);
  const [palette, setPalette] = React.useState(false);

  React.useEffect(() => setDrawer(false), [pathname]);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((v) => {
      document.cookie = `admin_sidebar=${v ? 'open' : 'collapsed'}; path=/admins; max-age=31536000; samesite=lax`;
      return !v;
    });
  };

  return (
    <ConfirmProvider>
      <div className="min-h-dvh bg-[#F6F2EE]">
        {/* desktop sidebar */}
        <aside
          className={cn(
            'fixed inset-y-0 start-0 z-40 hidden flex-col bg-ink-900 text-cream-200 transition-[width] duration-300 ease-silk lg:flex',
            collapsed ? 'w-[76px]' : 'w-[264px]',
          )}
        >
          <Sidebar badges={badges} pathname={pathname} collapsed={collapsed} admin={admin} logout={logout} onToggle={toggleCollapsed} />
        </aside>

        {/* mobile drawer */}
        <AnimatePresence>
          {drawer && (
            <div className="fixed inset-0 z-[90] lg:hidden">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-ink-900/40 backdrop-blur-[2px]" onClick={() => setDrawer(false)} />
              <motion.aside
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 320, damping: 34 }}
                className="absolute inset-y-0 start-0 flex w-[280px] flex-col bg-ink-900 text-cream-200 shadow-float"
              >
                <button
                  onClick={() => setDrawer(false)}
                  aria-label="بستن منو"
                  className="absolute end-3 top-5 z-10 flex size-8 items-center justify-center rounded-lg text-cream-200/60 hover:bg-white/10 hover:text-cream-50"
                >
                  <X className="size-4" strokeWidth={2} />
                </button>
                <Sidebar badges={badges} pathname={pathname} collapsed={false} admin={admin} logout={logout} />
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        <div className={cn('transition-[padding] duration-300 ease-silk', collapsed ? 'lg:ps-[76px]' : 'lg:ps-[264px]')}>
          <Topbar pathname={pathname} onMenu={() => setDrawer(true)} onSearch={() => setPalette(true)} admin={admin} />
          <main className="mx-auto w-full max-w-[1320px] px-4 pb-16 pt-5 sm:px-6 lg:px-8 lg:pt-7">{children}</main>
        </div>
        <CommandPalette open={palette} onClose={() => setPalette(false)} />
      </div>
    </ConfirmProvider>
  );
}

/* ───────────────────────── sidebar ───────────────────────── */

function Sidebar({
  badges,
  pathname,
  collapsed,
  admin,
  logout,
  onToggle,
}: {
  badges: ShellBadges;
  pathname: string;
  collapsed: boolean;
  admin: { name: string; phone: string };
  logout: () => Promise<void>;
  onToggle?: () => void;
}) {
  return (
    <>
      <div className={cn('flex items-center gap-3 px-4 pb-4 pt-5', collapsed && 'justify-center px-0')}>
        <Link href="/admins" data-tour="brand" className="flex items-center gap-3" aria-label="داشبورد">
          <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-cream-100 text-[1rem] font-bold text-ink-900">
            <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#dbe2d5,transparent_60%)]" />
            <span className="relative">ا</span>
          </span>
          {!collapsed && (
            <span className="min-w-0">
              <span className="block text-[0.875rem] font-semibold text-cream-50">الارادشاپ</span>
              <span className="block text-[0.625rem] text-cream-200/50">پنل مدیریت فروشگاه</span>
            </span>
          )}
        </Link>
      </div>

      <nav className="admin-scroll flex-1 overflow-y-auto px-3 pb-4" aria-label="منوی پنل">
        {NAV.map((group, gi) => (
          <div key={gi} data-tour={group.tour} className={cn(gi > 0 && 'mt-5')}>
            {group.title &&
              (collapsed ? (
                <div className="mx-auto mb-2 h-px w-6 bg-white/10" />
              ) : (
                <p className="mb-1.5 px-3 text-[0.625rem] font-medium tracking-wide text-cream-200/35">{group.title}</p>
              ))}
            <ul className="space-y-0.5">
              {group.items.map(({ href, label, icon: Icon, badge }) => {
                const active = isActive(pathname, href);
                const count = badge ? badges[badge] : 0;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      title={collapsed ? label : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'group relative flex items-center gap-3 rounded-xl text-[0.8125rem] transition-colors duration-200',
                        collapsed ? 'mx-auto size-11 justify-center' : 'px-3 py-2.5',
                        active ? 'bg-white/[0.09] text-cream-50' : 'text-cream-200/65 hover:bg-white/[0.05] hover:text-cream-50',
                      )}
                    >
                      {active && <span className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-sage-400" aria-hidden />}
                      <Icon className={cn('size-[18px] shrink-0 transition-colors', active ? 'text-sage-300' : 'text-cream-200/45 group-hover:text-cream-200/80')} strokeWidth={1.7} />
                      {!collapsed && <span className="flex-1 truncate">{label}</span>}
                      {count > 0 &&
                        (collapsed ? (
                          <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-blush-300 ring-2 ring-ink-900" />
                        ) : (
                          <span className="rounded-full bg-blush-300/20 px-2 py-0.5 text-[0.625rem] font-medium tabular-nums text-blush-200">{num(count)}</span>
                        ))}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={cn('border-t border-white/[0.07] p-3', collapsed && 'px-2')}>
        {!collapsed && (
          <div data-tour="admin-card" className="mb-2 flex items-center gap-2.5 rounded-xl bg-white/[0.04] px-2.5 py-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sage-600 text-[0.8125rem] font-semibold text-white">{admin.name.slice(0, 1)}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.75rem] font-medium text-cream-50">{admin.name}</p>
              <p className="text-[0.625rem] tabular-nums text-cream-200/45" dir="ltr">
                {admin.phone}
              </p>
            </div>
          </div>
        )}
        <div className={cn('flex gap-1', collapsed ? 'flex-col items-center' : '')}>
          <form action={logout} className={cn(!collapsed && 'flex-1')}>
            <button
              title="خروج"
              data-tour="logout"
              className={cn(
                'flex items-center justify-center gap-2 rounded-xl text-[0.75rem] text-cream-200/60 transition-colors hover:bg-blush-500/15 hover:text-blush-200',
                collapsed ? 'size-10' : 'h-9 w-full',
              )}
            >
              <LogOut className="size-4" strokeWidth={1.8} />
              {!collapsed && 'خروج از حساب'}
            </button>
          </form>
          {onToggle && (
            <button
              type="button"
              onClick={onToggle}
              data-tour="sidebar-toggle"
              title={collapsed ? 'باز کردن منو' : 'جمع کردن منو'}
              aria-label={collapsed ? 'باز کردن منو' : 'جمع کردن منو'}
              className="flex size-9 shrink-0 items-center justify-center rounded-xl text-cream-200/50 transition-colors hover:bg-white/[0.06] hover:text-cream-50"
            >
              {collapsed ? <PanelRightOpen className="size-4" strokeWidth={1.8} /> : <PanelRightClose className="size-4" strokeWidth={1.8} />}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/* ───────────────────────── topbar ───────────────────────── */

function Topbar({ pathname, onMenu, onSearch, admin }: { pathname: string; onMenu: () => void; onSearch: () => void; admin: { name: string } }) {
  const crumbs = React.useMemo(() => {
    const parts = pathname.split('/').filter(Boolean).slice(1); // drop "admins"
    const out: { href: string; label: string }[] = [{ href: '/admins', label: 'داشبورد' }];
    let acc = '/admins';
    for (const p of parts) {
      acc += `/${p}`;
      const label = SEGMENT_LABEL[p] ?? (/^\d+$/.test(p) ? `#${num(Number(p))}` : decodeURIComponent(p));
      out.push({ href: acc, label });
    }
    return out;
  }, [pathname]);

  return (
    <header className="sticky top-0 z-30 border-b border-line-soft/80 bg-[#F6F2EE]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1320px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button onClick={onMenu} aria-label="منو" data-tour="menu-toggle" className="flex size-10 items-center justify-center rounded-xl text-ink-700 hover:bg-white lg:hidden">
          <Menu className="size-5" strokeWidth={1.8} />
        </button>

        <nav aria-label="مسیر صفحه" data-tour="breadcrumb" className="hidden min-w-0 flex-1 md:block">
          <ol className="flex items-center gap-1 text-[0.75rem]">
            {crumbs.map((c, i) => (
              <li key={c.href} className="flex min-w-0 items-center gap-1">
                {i > 0 && <ChevronLeft className="size-3.5 shrink-0 text-ink-200" />}
                {i === crumbs.length - 1 ? (
                  <span className="truncate font-medium text-ink-900">{c.label}</span>
                ) : (
                  <Link href={c.href} className="truncate text-ink-400 transition-colors hover:text-ink-900">
                    {c.label}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <p className="flex-1 truncate text-[0.875rem] font-semibold text-ink-900 md:hidden">{crumbs[crumbs.length - 1]?.label}</p>

        <button
          type="button"
          onClick={onSearch}
          data-tour="search"
          className="group hidden h-10 w-64 items-center gap-2 rounded-xl border border-line bg-white/80 px-3 text-[0.75rem] text-ink-300 transition-colors hover:border-ink-200 hover:text-ink-500 sm:flex"
        >
          <Search className="size-4" strokeWidth={1.8} />
          <span className="flex-1 text-start">جست‌وجو در پنل…</span>
          <kbd className="rounded-md border border-line bg-cream-50 px-1.5 font-sans text-[0.625rem] text-ink-400" dir="ltr">
            Ctrl K
          </kbd>
        </button>
        <button type="button" onClick={onSearch} aria-label="جست‌وجو" data-tour="search" className="flex size-10 items-center justify-center rounded-xl text-ink-600 hover:bg-white sm:hidden">
          <Search className="size-[18px]" strokeWidth={1.8} />
        </button>

        <Link
          href="/"
          target="_blank"
          data-tour="view-store"
          className="hidden h-10 items-center gap-1.5 rounded-xl px-3 text-[0.75rem] text-ink-500 transition-colors hover:bg-white hover:text-ink-900 sm:flex"
        >
          <ExternalLink className="size-3.5" strokeWidth={1.8} />
          مشاهدهٔ فروشگاه
        </Link>
        <Link
          href="/admins/admins#password"
          data-tour="change-password"
          title={`${admin.name} — تغییر رمز عبور`}
          className="flex size-10 items-center justify-center rounded-xl text-ink-500 transition-colors hover:bg-white hover:text-ink-900"
        >
          <KeyRound className="size-4" strokeWidth={1.8} />
          <span className="sr-only">تغییر رمز عبور</span>
        </Link>
      </div>
    </header>
  );
}
