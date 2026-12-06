import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth/user';
import { orderForUser } from '@/lib/services/order-view';
import { EmptyState } from '@/components/ui/misc';
import { OrderDetail } from '@/components/users/order-detail';

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  return { title: `سفارش ${decodeURIComponent((await params).code)}` };
}

export default async function UsersOrderPage({ params }: { params: Promise<{ code: string }> }) {
  const user = await getUser();
  if (!user) redirect('/users/login?expired=1');
  const code = decodeURIComponent((await params).code);
  const order = await orderForUser(code, user.id);
  if (!order) {
    return (
      <div className="rounded-[22px] border border-line-soft bg-white">
        <EmptyState
          variant="box"
          compact
          title="این سفارش پیدا نشد"
          description="شمارهٔ سفارش اشتباه است یا سفارش با حساب دیگری ثبت شده است."
          action={
            <Link href="/users/orders" className="inline-flex h-11 items-center rounded-xl bg-ink-900 px-5 text-[0.8125rem] font-medium text-cream-50">
              بازگشت به سفارش‌ها
            </Link>
          }
        />
      </div>
    );
  }
  return <OrderDetail order={order} />;
}
