'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Heart, MapPin, ReceiptText, Truck } from 'lucide-react';
import { OtpLogin } from '@/components/account/otp-login';
import { TrackForm } from '@/components/users/track-form';

const PERKS = [
  { icon: Truck, title: 'پیگیری مرسوله', text: 'وضعیت هر سفارش و کد رهگیری پست، همیشه در دسترس.' },
  { icon: MapPin, title: 'نشانی‌های ذخیره‌شده', text: 'خرید بعدی بدون پرکردن دوبارهٔ نشانی.' },
  { icon: ReceiptText, title: 'فاکتور رسمی', text: 'فاکتور هر خرید، آمادهٔ چاپ.' },
  { icon: Heart, title: 'علاقه‌مندی‌ها', text: 'محصولاتی که نشان می‌کنید، برای بعد می‌مانند.' },
];

export function LoginView({ next, expired }: { next: string; expired?: boolean }) {
  const router = useRouter();

  return (
    <div className="container-x py-6 sm:py-12">
      <div className="mx-auto grid max-w-[980px] overflow-hidden rounded-[28px] border border-line-soft bg-white shadow-lift lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <section className="px-5 py-8 sm:px-10 sm:py-12">
          <h1 className="text-h1 text-ink-900">ورود یا ثبت‌نام</h1>
          <p className="mt-2 max-w-[38ch] text-[0.8125rem] leading-[1.9] text-ink-500">
            شمارهٔ همراهتان را وارد کنید؛ یک کد یک‌بارمصرف برایتان می‌فرستیم. رمز عبوری لازم نیست.
          </p>
          {expired && (
            <p className="mt-4 rounded-xl bg-blush-100 px-3.5 py-2.5 text-[0.75rem] text-blush-500" role="alert">
              نشست شما به پایان رسیده است؛ دوباره وارد شوید.
            </p>
          )}
          <div className="mt-7">
            <OtpLogin
              onDone={() => {
                router.replace(next);
                router.refresh();
              }}
            />
          </div>
          <p className="mt-6 text-[0.6875rem] leading-relaxed text-ink-300">ورود شما به معنای پذیرش قوانین و سیاست حفظ حریم خصوصی الارادشاپ است.</p>
        </section>

        <aside className="member-tag relative hidden flex-col justify-between overflow-hidden p-10 text-cream-50 lg:flex">
          <span className="pointer-events-none absolute inset-3 rounded-[20px] border border-dashed border-cream-50/15" aria-hidden />
          <div className="relative">
            <p className="text-[1.375rem] font-semibold leading-[1.6]">حساب الارادشاپ</p>
            <p className="mt-2 max-w-[30ch] text-[0.8125rem] leading-[1.9] text-cream-300/80">همهٔ خریدها، فاکتورها و نشانی‌هایتان یک‌جا.</p>
          </div>
          <ul className="relative mt-10 space-y-5">
            {PERKS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/8 text-sage-300 ring-1 ring-white/10">
                  <Icon className="size-4" strokeWidth={1.6} />
                </span>
                <div>
                  <p className="text-[0.875rem] font-medium">{title}</p>
                  <p className="mt-0.5 text-[0.75rem] leading-relaxed text-cream-300/70">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <div id="track" className="mx-auto mt-6 max-w-[980px] scroll-mt-24 rounded-[22px] border border-line-soft bg-cream-100/60 p-5 sm:p-6">
        <TrackForm />
      </div>
    </div>
  );
}
