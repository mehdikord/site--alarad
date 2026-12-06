'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Home, LayoutGrid, Search, ShoppingBag, User } from 'lucide-react';
import { useCart, useHydrated, useAuth } from '@/lib/store';
import { useSearchModal } from '@/components/layout/search-modal';
import { cn } from '@/lib/utils';
import { num } from '@/lib/format';

const TABS = [
  { href: '/', label: 'خانه', icon: Home },
  { href: '/shop', label: 'فروشگاه', icon: LayoutGrid },
  { href: '__search', label: 'جست‌وجو', icon: Search },
  { href: '__cart', label: 'سبد خرید', icon: ShoppingBag },
  { href: '/users', label: 'حساب من', icon: User },
];

/** Instagram-driven mobile users get persistent, thumb-reachable navigation. */
export function MobileTabBar() {
  const pathname = usePathname();
  const openCart = useCart((s) => s.open);
  const count = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);
  const search = useSearchModal();

  const hidden = pathname.startsWith('/admin') || pathname.startsWith('/checkout') || pathname.startsWith('/product') || pathname.startsWith('/cart');
  if (hidden) return null;

  return (
    <nav
      className="fixed inset-x-2 bottom-2 z-40 rounded-[22px] border border-white/70 bg-cream-50/85 shadow-[0_18px_40px_-18px_rgba(48,44,41,.45)] backdrop-blur-xl backdrop-saturate-150 sm:hidden"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="ناوبری اصلی موبایل"
    >
      <ul className="grid grid-cols-5">
        {TABS.map(({ href, label, icon: Icon }) => {
          const action = href === '__cart' ? openCart : href === '__search' ? search.open : null;
          const active = !action && (href === '/' ? pathname === '/' : pathname.startsWith(href));
          const content = (
            <>
              {active && <motion.span layoutId="tab-active" className="absolute inset-x-2 inset-y-1.5 rounded-2xl bg-ink-900" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span className="relative">
                <Icon className="size-[1.15rem]" strokeWidth={active ? 2 : 1.6} />
                {href === '__cart' && hydrated && count > 0 && (
                  <span className="absolute -end-2 -top-1.5 flex min-w-[15px] items-center justify-center rounded-full bg-sage-500 px-1 text-[0.5625rem] leading-[15px] text-white">
                    {num(count)}
                  </span>
                )}
              </span>
              <span className={cn('relative max-w-full truncate px-1 text-[0.625rem]', active && 'font-medium')}>
                {label === 'حساب من' && user ? user.name.split(' ')[0] : label}
              </span>
            </>
          );
          const cls = cn(
            'relative flex h-[3.6rem] w-full flex-col items-center justify-center gap-1 transition-colors',
            active ? 'text-cream-50' : 'text-ink-500 active:text-ink-900',
          );
          return (
            <li key={href}>
              {action ? (
                <button type="button" onClick={action} className={cls}>
                  {content}
                </button>
              ) : (
                <Link href={href} className={cls} aria-current={active ? 'page' : undefined}>
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
