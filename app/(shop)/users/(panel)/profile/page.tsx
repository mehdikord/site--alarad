import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser, publicUser } from '@/lib/auth/user';
import { PageHeader } from '@/components/users/page-header';
import { ProfileForm } from '@/components/users/profile-form';

export const metadata: Metadata = { title: 'اطلاعات حساب' };

export default async function UsersProfilePage() {
  const user = await getUser();
  if (!user) redirect('/users/login?expired=1');
  return (
    <>
      <PageHeader title="اطلاعات حساب" description="مشخصاتی که برای صدور فاکتور و ارسال سفارش لازم است." />
      <ProfileForm user={publicUser(user)} />
    </>
  );
}
