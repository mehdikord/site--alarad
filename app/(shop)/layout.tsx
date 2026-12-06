import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter } from '@/components/layout/site-footer';
import { CartDrawer } from '@/components/cart/cart-drawer';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
import { SearchProvider } from '@/components/layout/search-modal';
import { getCategoryTree } from '@/lib/services/catalog';
import { getSettings } from '@/lib/settings';
import { getSiteContent } from '@/lib/site-content';
import { StoreConfigProvider } from '@/components/layout/store-config';

// storefront reads live data from MySQL
export const dynamic = 'force-dynamic';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [categories, settings, content] = await Promise.all([getCategoryTree(), getSettings(), getSiteContent()]);
  const contact = { contact: content.contact, socials: content.socials };
  return (
    <StoreConfigProvider value={{ freeShippingThreshold: settings.freeShippingThreshold, taxRate: settings.taxRate }}>
      <SearchProvider categories={categories}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-ink-900 focus:px-4 focus:py-2 focus:text-sm focus:text-cream-50"
        >
          رفتن به محتوای اصلی
        </a>
        <SiteHeader categories={categories} freeShippingThreshold={settings.freeShippingThreshold} contact={contact} />
        <main id="main" className="min-h-[60vh] pb-24 sm:pb-0">
          {children}
        </main>
        <SiteFooter categories={categories} contact={contact} />
        <MobileTabBar />
        <CartDrawer />
      </SearchProvider>
    </StoreConfigProvider>
  );
}
