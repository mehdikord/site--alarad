import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser, publicUser } from '@/lib/auth/user';
import { accountCounts } from '@/lib/services/account';
import { UsersShell } from '@/components/users/users-shell';

export const metadata: Metadata = {
  title: { default: 'حساب کاربری', template: '%s | حساب کاربری الارادشاپ' },
  robots: { index: false, follow: false },
};

export default async function UsersPanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  // middleware already checked the token; this catches deleted / deactivated accounts
  if (!user) redirect('/users/login?expired=1');
  const counts = await accountCounts(user.id);
  return (
    <UsersShell user={publicUser(user)} counts={counts}>
      {children}
    </UsersShell>
  );
}
