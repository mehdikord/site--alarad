import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/admin';
import { TourButton } from '@/components/admin/tour/tour-button';
import { db } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/ui';
import { MediaManager } from '@/components/admin/media/media-manager';
import { formatBytes } from '@/lib/media/types';

export const metadata: Metadata = { title: 'رسانه' };

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ upload?: string }> }) {
  await requireAdmin();
  const [{ upload }, agg] = await Promise.all([searchParams, db.media.aggregate({ _count: { _all: true }, _sum: { size: true } })]);
  const fa = new Intl.NumberFormat('fa-IR');
  return (
    <>
      <AdminPageHeader
        title="رسانه"
        description={`مدیریت همهٔ تصاویر، ویدیوها و فایل‌های سایت در پوشه‌ها · ${fa.format(agg._count._all)} فایل · ${formatBytes(Number(agg._sum.size ?? 0))} در فضای ابری`}
        tour="page-header"
        action={<TourButton tour="media" />}
      />
      <MediaManager mode="page" autoUpload={upload === '1'} />
    </>
  );
}
