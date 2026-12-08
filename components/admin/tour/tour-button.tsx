'use client';

import 'driver.js/dist/driver.css';
import * as React from 'react';
import { Compass } from 'lucide-react';
import { cn } from '@/lib/utils';
import { runTour, type TourStep } from './engine';
import { dashboardTour } from './tours/dashboard';
import { ordersTour, paymentsTour, shipmentsTour } from './tours/sales';
import { couponsTour, newsletterTour, reviewsTour, usersTour } from './tours/customers';
import { productNewTour, productsTour } from './tours/catalog-products';
import { attributesTour, categoriesTour, inventoryTour, specsTour } from './tours/catalog';
import { blogCategoriesTour, blogPostNewTour, blogPostsTour, contentTour, mediaTour } from './tours/content';
import { adminsTour, locationsTour, settingsTour, shippingTour } from './tours/settings';

/** one entry per page; add a tour here and drop a <TourButton tour="…" /> on that page */
const TOURS = {
  dashboard: dashboardTour,
  orders: ordersTour,
  shipments: shipmentsTour,
  payments: paymentsTour,
  // catalog
  products: productsTour,
  'product-new': productNewTour,
  categories: categoriesTour,
  specs: specsTour,
  attributes: attributesTour,
  inventory: inventoryTour,
  // content
  'blog-posts': blogPostsTour,
  'blog-post-new': blogPostNewTour,
  'blog-categories': blogCategoriesTour,
  media: mediaTour,
  content: contentTour,
  // customers & marketing
  users: usersTour,
  reviews: reviewsTour,
  coupons: couponsTour,
  newsletter: newsletterTour,
  // settings
  shipping: shippingTour,
  locations: locationsTour,
  admins: adminsTour,
  settings: settingsTour,
} satisfies Record<string, TourStep[]>;

export type TourId = keyof typeof TOURS;

/** "مشاهدهٔ راهنما" — tours never start on their own; only this button runs them */
export function TourButton({ tour, className }: { tour: TourId; className?: string }) {
  const [loading, setLoading] = React.useState(false);

  const start = async () => {
    setLoading(true);
    try {
      await runTour(TOURS[tour]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={start}
      disabled={loading}
      data-tour="tour-button"
      aria-label="مشاهدهٔ راهنمای این صفحه"
      className={cn(
        'group relative inline-flex h-10 select-none items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-xl px-4 text-[0.8125rem] font-medium text-white',
        'bg-[linear-gradient(135deg,#5B8DF6_0%,#2F62E6_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,.28),0_8px_20px_-10px_rgba(47,98,230,.85)]',
        'transition-[box-shadow,filter,transform] duration-200 hover:brightness-[1.08] hover:shadow-[inset_0_1px_0_rgba(255,255,255,.28),0_10px_24px_-10px_rgba(47,98,230,.95)] active:scale-[0.98]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B8DF6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F2EE] disabled:opacity-70',
        className,
      )}
    >
      <Compass className="size-4 text-white/90 transition-transform duration-500 ease-silk group-hover:rotate-[60deg]" strokeWidth={1.9} />
      مشاهدهٔ راهنما
    </button>
  );
}
