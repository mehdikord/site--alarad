import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser, publicUser } from '@/lib/auth/user';
import { accountCounts, accountOverview } from '@/lib/services/account';
import { formatJalaliInstant } from '@/lib/jalali';
import { MemberTag } from '@/components/users/member-tag';
import { LogoutButton } from '@/components/users/logout-button';
import {
  ActiveOrder,
  AwaitingReview,
  FirstOrderPrompt,
  MobileHub,
  ProfileCompletion,
  RecentOrders,
  Section,
  StatsStrip,
  WishlistRail,
} from '@/components/users/dashboard';

export const metadata: Metadata = { title: 'پیشخوان' };

export default async function UsersDashboardPage() {
  const current = await getUser();
  if (!current) redirect('/users/login?expired=1');
  const user = publicUser(current);
  const [overview, counts] = await Promise.all([accountOverview(current.id), accountCounts(current.id)]);
  const firstName = user.name.split(' ')[0];
  const hasOrders = overview.stats.orders > 0;

  return (
    <div className="space-y-7 sm:space-y-9">
      {/* mobile identity — on desktop the tag lives in the sidebar */}
      <MemberTag name={user.name} phone={user.phone} memberSince={user.memberSince} size="lg" className="mx-auto max-w-md lg:hidden" />

      <header className="hidden lg:block">
        <h1 className="text-h1 text-ink-900">{firstName ? `سلام ${firstName}، خوش آمدید` : 'خوش آمدید'}</h1>
        <p className="mt-1 text-[0.8125rem] text-ink-400">{formatJalaliInstant(new Date(), { weekday: true })}</p>
      </header>

      {overview.activeOrder ? <ActiveOrder order={overview.activeOrder} /> : !hasOrders ? <FirstOrderPrompt /> : null}

      <MobileHub counts={counts} />

      {hasOrders && <StatsStrip stats={overview.stats} />}

      <ProfileCompletion user={user} addresses={counts.addresses} />

      {hasOrders && (
        <div className="grid gap-7 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] xl:gap-6">
          <Section title="سفارش‌های اخیر" href="/users/orders">
            <RecentOrders orders={overview.recentOrders} />
          </Section>
          {overview.reviewable.length > 0 && (
            <Section title="منتظر نظر شما" href="/users/reviews">
              <AwaitingReview items={overview.reviewable} total={counts.awaitingReview} />
            </Section>
          )}
        </div>
      )}

      {overview.wishlist.length > 0 && (
        <Section title="علاقه‌مندی‌ها" href="/users/wishlist">
          <WishlistRail items={overview.wishlist} />
        </Section>
      )}

      <div className="border-t border-line-soft pt-3 lg:hidden">
        <LogoutButton className="justify-center" />
      </div>
    </div>
  );
}
