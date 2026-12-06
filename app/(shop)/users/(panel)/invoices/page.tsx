import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth/user';
import { userInvoices } from '@/lib/services/account';
import { EmptyState } from '@/components/ui/misc';
import { PageHeader } from '@/components/users/page-header';
import { InvoiceList } from '@/components/users/invoice-list';

export const metadata: Metadata = { title: 'فاکتورها' };

export default async function UsersInvoicesPage() {
  const user = await getUser();
  if (!user) redirect('/users/login?expired=1');
  const invoices = await userInvoices(user.id);
  return (
    <>
      <PageHeader title="فاکتورها" description="برای هر سفارش پرداخت‌شده یک فاکتور رسمی صادر می‌شود که می‌توانید چاپ یا به‌صورت PDF ذخیره کنید." />
      {invoices.length ? (
        <InvoiceList invoices={invoices} />
      ) : (
        <div className="rounded-[22px] border border-line-soft bg-white">
          <EmptyState
            variant="box"
            compact
            title="فاکتوری صادر نشده است"
            description="فاکتور هر سفارش پس از پرداخت، اینجا قرار می‌گیرد."
            action={
              <Link href="/users/orders" className="inline-flex h-11 items-center rounded-xl border border-line bg-white px-5 text-[0.8125rem] text-ink-800 hover:border-sage-400">
                مشاهدهٔ سفارش‌ها
              </Link>
            }
          />
        </div>
      )}
    </>
  );
}
