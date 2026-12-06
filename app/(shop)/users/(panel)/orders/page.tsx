import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth/user';
import { userOrders } from '@/lib/services/account';
import { PageHeader } from '@/components/users/page-header';
import { OrdersView } from '@/components/users/orders-view';

export const metadata: Metadata = { title: 'سفارش‌ها' };

export default async function UsersOrdersPage() {
  const user = await getUser();
  if (!user) redirect('/users/login?expired=1');
  const orders = await userOrders(user.id);
  return (
    <>
      <PageHeader title="سفارش‌ها" description="تاریخچهٔ خرید، وضعیت ارسال و کد رهگیری مرسوله‌ها." />
      <OrdersView orders={orders} />
    </>
  );
}
