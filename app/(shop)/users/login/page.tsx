import type { Metadata } from 'next';
import { LoginView } from '@/components/users/login-view';

export const metadata: Metadata = {
  title: 'ورود یا ثبت‌نام',
  description: 'ورود به حساب کاربری الارادشاپ با شمارهٔ همراه و کد یک‌بارمصرف.',
  robots: { index: false, follow: false },
};

export default async function UsersLoginPage({ searchParams }: { searchParams: Promise<{ next?: string; expired?: string }> }) {
  const { next, expired } = await searchParams;
  // only same-site panel paths — never an open redirect
  const safeNext = next && /^\/(?![/\\])/.test(next) ? next : '/users';
  return <LoginView next={safeNext} expired={expired !== undefined} />;
}
