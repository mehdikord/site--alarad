import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth/user';
import { userWishlist } from '@/lib/services/account';
import { num } from '@/lib/format';
import { PageHeader } from '@/components/users/page-header';
import { WishlistGrid } from '@/components/users/wishlist-grid';

export const metadata: Metadata = { title: 'علاقه‌مندی‌ها' };

export default async function UsersWishlistPage() {
  const user = await getUser();
  if (!user) redirect('/users/login?expired=1');
  const items = await userWishlist(user.id);
  return (
    <>
      <PageHeader
        title="علاقه‌مندی‌ها"
        description={items.length ? `${num(items.length)} محصول نشان کرده‌اید؛ قیمت و موجودی همیشه به‌روز است.` : undefined}
      />
      <WishlistGrid items={items} />
    </>
  );
}
