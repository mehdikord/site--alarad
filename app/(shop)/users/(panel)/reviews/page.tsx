import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth/user';
import { userReviews } from '@/lib/services/account';
import { PageHeader } from '@/components/users/page-header';
import { ReviewsView } from '@/components/users/reviews-view';

export const metadata: Metadata = { title: 'دیدگاه‌ها' };

export default async function UsersReviewsPage({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  const user = await getUser();
  if (!user) redirect('/users/login?expired=1');
  const [{ reviews, reviewable }, { product }] = await Promise.all([userReviews(user.id), searchParams]);
  return (
    <>
      <PageHeader title="دیدگاه‌ها" description="نظرهایی که ثبت کرده‌اید و کالاهای تحویل‌شده‌ای که هنوز امتیاز نگرفته‌اند." />
      <ReviewsView reviews={reviews} reviewable={reviewable} focusProduct={Number(product) || undefined} />
    </>
  );
}
