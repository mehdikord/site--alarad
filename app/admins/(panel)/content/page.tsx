import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/admin';
import { TourButton } from '@/components/admin/tour/tour-button';
import { getContentValues } from '@/lib/site-content';
import type { ContentTab } from '@/lib/site-content-shared';
import { AdminPageHeader } from '@/components/admin/ui';
import { ContentForm } from '@/components/admin/content/content-form';
import { saveContentAction } from './actions';

export const metadata: Metadata = { title: 'محتوای سایت' };

const TABS: ContentTab[] = ['about', 'terms', 'contact', 'social'];

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireAdmin();
  const [values, sp] = await Promise.all([getContentValues(), searchParams]);
  const tab = TABS.find((t) => t === sp.tab) ?? 'about';

  return (
    <>
      <AdminPageHeader
        eyebrow="محتوا"
        title="محتوای سایت"
        description="متن صفحه‌های «درباره ما»، «قوانین و مقررات» و «تماس با ما»، راه‌های ارتباطی، نقشهٔ فروشگاه و شبکه‌های اجتماعی. خانه‌های خالی در سایت نمایش داده نمی‌شوند."
        tour="page-header"
        action={<TourButton tour="content" />}
      />
      <ContentForm action={saveContentAction} values={values} initialTab={tab} />
    </>
  );
}
