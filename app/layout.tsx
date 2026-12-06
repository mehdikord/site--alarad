import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from '@/components/layout/providers';
import { ToastHost } from '@/components/layout/toast-host';

export const metadata: Metadata = {
  metadataBase: new URL('https://alarad.shop'),
  title: {
    default: 'الارادشاپ — جوراب، جوراب‌شلواری و اکسسوری مو',
    template: '%s | الارادشاپ',
  },
  description:
    'الارادشاپ؛ فروشگاه آنلاین جوراب، جوراب‌شلواری، اکسسوری مو و پوشاک زیرهٔ زنانه، مردانه و کودکان. الیاف نخی نرم، رنگ‌های آرام و ارسال سریع به سراسر ایران.',
  keywords: ['جوراب زنانه', 'جوراب شلواری', 'اکسسوری مو', 'شورت زنانه', 'الارادشاپ', 'فروشگاه اینترنتی'],
  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    siteName: 'الارادشاپ',
    title: 'الارادشاپ — لطافت در هر قدم',
    description: 'جوراب، جوراب‌شلواری، اکسسوری مو و پوشاک زیره با الیاف نخی نرم و رنگ‌های آرام.',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'الارادشاپ' }],
  },
  twitter: { card: 'summary_large_image', title: 'الارادشاپ', images: ['/og.jpg'] },
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#F8F4F0',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <link
          rel="preload"
          href="/fonts/vazirmatn-arabic-wght-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-dvh antialiased">
        <Providers>
          {children}
          <ToastHost />
        </Providers>
      </body>
    </html>
  );
}
