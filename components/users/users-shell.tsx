'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/lib/store';
import type { User } from '@/lib/types';
import type { AccountCounts } from '@/lib/services/account';
import { num } from '@/lib/format';
import { cn } from '@/lib/utils';
import { USER_NAV, isActiveNav } from '@/components/users/nav';
import { MemberTag } from '@/components/users/member-tag';
import { LogoutButton } from '@/components/users/logout-button';

export function UsersShell({ user, counts, children }: { user: User; counts: AccountCounts; children: React.ReactNode }) {
  const pathname = usePathname();
  const setUser = useAuth((s) => s.setUser);
  const live = useAuth((s) => s.user);

  // server already knows who is signed in — seed the client store so header/tab bar agree instantly
  React.useEffect(() => {
    if (!live || live.id !== user.id) setUser(user);
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const me = live && live.id === user.id ? live : user;
  const current = USER_NAV.find((i) => isActiveNav(i.href, pathname));
  const isHome = pathname === '/users';

  return (
    <div className="container-x pb-10 pt-4 sm:pt-8 lg:pb-16">
      <div className="lg:grid lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:gap-10 xl:gap-14">
        {/* desktop sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-5">
            <MemberTag name={me.name} phone={me.phone} memberSince={me.memberSince} />
            <nav aria-label="حساب کاربری">
              <ul className="space-y-0.5">
                {USER_NAV.map((item) => {
                  const active = isActiveNav(item.href, pathname);
                  const count = item.count ? counts[item.count] : 0;
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'relative flex items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-[0.875rem] transition-colors',
                          active ? 'text-ink-900' : 'text-ink-500 hover:bg-cream-200/60 hover:text-ink-900',
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="users-nav-active"
                            className="absolute inset-0 rounded-[14px] bg-white shadow-soft ring-1 ring-line-soft"
                            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                          />
                        )}
                        <Icon className={cn('relative size-[1.05rem] shrink-0', active ? 'text-sage-600' : 'text-ink-300')} strokeWidth={1.7} />
                        <span className={cn('relative flex-1', active && 'font-medium')}>{item.label}</span>
                        {count > 0 && (
                          <span
                            className={cn(
                              'relative min-w-6 rounded-full px-1.5 py-px text-center text-[0.6875rem] fa-num',
                              item.alert ? 'bg-blush-200 text-ink-800' : 'bg-cream-200 text-ink-600',
                            )}
                          >
                            {num(count)}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="border-t border-line-soft pt-3">
              <LogoutButton />
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          {/* mobile: way back to the hub from any section */}
          {!isHome && (
            <Link
              href="/users"
              className="mb-3 inline-flex items-center gap-1.5 rounded-full py-1 text-[0.8125rem] text-ink-500 transition-colors hover:text-ink-900 lg:hidden"
            >
              <ArrowRight className="size-4" strokeWidth={1.7} />
              حساب کاربری
              {current && current.href !== '/users' && <span className="text-ink-300">/ {current.label}</span>}
            </Link>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
