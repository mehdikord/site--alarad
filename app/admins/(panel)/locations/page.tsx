import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft, MapPin } from 'lucide-react';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/admin';
import { TourButton } from '@/components/admin/tour/tour-button';
import { AdminPageHeader } from '@/components/admin/ui';
import { fa } from '@/components/admin/table';
import { NameModalButton } from '@/components/admin/system/name-modal';
import { saveProvinceAction } from './actions';

export const metadata: Metadata = { title: 'استان‌ها و شهرها' };

export default async function LocationsPage() {
  await requireAdmin();
  const provinces = await db.province.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { cities: true, orders: true } } },
  });
  const totalCities = provinces.reduce((s, p) => s + p._count.cities, 0);
  return (
    <>
      <AdminPageHeader
        title="استان‌ها و شهرها"
        description={`${fa(provinces.length)} استان · ${fa(totalCities)} شهر — در فرم نشانی مشتری و محدودهٔ ارسال استفاده می‌شوند`}
        tour="page-header"
        action={
          <>
            <TourButton tour="locations" />
            <NameModalButton
              tour="new-province"
              fieldTour="province-name"
              action={saveProvinceAction}
              createLabel="استان جدید"
              title="استان جدید"
              fieldLabel="نام استان"
              placeholder="تهران"
            />
          </>
        }
      />
      {provinces.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-[0.8125rem] text-ink-400">هنوز استانی ثبت نشده است.</p>
      ) : (
        <div data-tour="province-grid" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {provinces.map((p, i) => (
            <Link
              key={String(p.id)}
              href={`/admins/locations/${p.id}`}
              data-tour={i === 0 ? 'province-card' : undefined}
              className="group flex items-center gap-3 rounded-2xl border border-line-soft bg-white px-4 py-3 transition-[border-color,box-shadow] duration-200 hover:border-sage-300 hover:shadow-soft"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-cream-100 text-ink-400 transition-colors group-hover:bg-sage-50 group-hover:text-sage-700">
                <MapPin className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.8125rem] font-medium text-ink-900">{p.name}</span>
                <span className="text-[0.6875rem] text-ink-400">
                  {fa(p._count.cities)} شهر{p._count.orders ? ` · ${fa(p._count.orders)} سفارش` : ''}
                </span>
              </span>
              <ChevronLeft className="size-4 text-ink-200 transition-transform group-hover:-translate-x-0.5 group-hover:text-sage-600" />
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
