import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getUser, publicUser } from '@/lib/auth/user';
import { addressesOf } from '@/lib/services/addresses';
import { PageHeader } from '@/components/users/page-header';
import { AddressBook } from '@/components/users/address-book';

export const metadata: Metadata = { title: 'نشانی‌ها' };

export default async function UsersAddressesPage() {
  const user = await getUser();
  if (!user) redirect('/users/login?expired=1');
  const [addresses, provinces] = await Promise.all([addressesOf(user.id), db.province.findMany({ orderBy: { name: 'asc' } })]);
  return (
    <>
      <PageHeader title="نشانی‌ها" description="نشانی پیش‌فرض هنگام ثبت سفارش خودکار انتخاب می‌شود؛ هر وقت خواستید می‌توانید نشانی دیگری انتخاب کنید." />
      <AddressBook initial={addresses} provinces={provinces.map((p) => ({ id: Number(p.id), name: p.name }))} user={publicUser(user)} />
    </>
  );
}
