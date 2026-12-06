'use client';

import * as React from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  Clock,
  CreditCard,
  HandCoins,
  Lock,
  MapPin,
  Package,
  PencilLine,
  Plus,
  ShieldCheck,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import type { Address } from '@/lib/types';
import { num, toman, isValidIranPhone, isValidPostal, toLatinDigits, normalizePhone } from '@/lib/format';
import { subtotalOf } from '@/lib/pricing';
import { cn } from '@/lib/utils';
import { useCart, useHydrated, useAuth, useUi, api } from '@/lib/store';
import { Button, ButtonLink } from '@/components/ui/button';
import { Input, Textarea, Checkbox, Select } from '@/components/ui/field';
import { EmptyState } from '@/components/ui/misc';
import { OrderSummary, TrustRow } from '@/components/cart/order-summary';
import { OtpLogin } from '@/components/account/otp-login';
import { ActionBar, CheckoutHeader, ChoiceCard, EASE, GatewayArt, GroupLabel, StepHeading, Stepper, shippingIcon, type StepDef } from '@/components/checkout/checkout-ui';

const STEPS: StepDef[] = [
  { id: 1, title: 'اطلاعات ارسال', icon: MapPin },
  { id: 2, title: 'روش ارسال', icon: Package },
  { id: 3, title: 'پرداخت', icon: CreditCard },
];

const EMPTY: Address = { fullName: '', phone: '', provinceId: null, cityId: null, postalCode: '', line1: '', line2: '', notes: '' };

interface Option {
  id: number;
  name: string;
}

interface SavedAddress {
  id: number;
  title: string;
  receiverName: string;
  receiverPhone: string;
  provinceId: number;
  provinceName: string;
  cityId: number;
  cityName: string;
  postalCode: string;
  address: string;
  unit: string;
  isDefault: boolean;
}

interface QuoteMethod {
  id: number;
  code: string;
  title: string;
  description: string;
  eta: string;
  baseCost: number;
  cost: number;
  supportsCod: boolean;
}

interface Quote {
  shippingMethods: QuoteMethod[];
  selectedShippingId: number | null;
  totals: { subtotal: number; discount: number; shipping: number; tax: number; total: number; itemCount: number };
  coupon: { code: string; amount: number; message: string } | null;
  couponError: string | null;
  codAvailable: boolean;
  lines: { variantId: string; unitPrice: number; qty: number; maxStock: number }[];
  removed: string[];
  issues: string[];
}

export function CheckoutFlow() {
  const hydrated = useHydrated();
  const { items, clear, sync } = useCart();
  const user = useAuth((s) => s.user);
  const authReady = useAuth((s) => s.ready);
  const notify = useUi((s) => s.notify);
  const reduce = useReducedMotion();

  const [step, setStepState] = React.useState(1);
  const [direction, setDirection] = React.useState(1);
  const [address, setAddress] = React.useState<Address>(EMPTY);
  const [errors, setErrors] = React.useState<Partial<Record<keyof Address, string>>>({});
  const [provinces, setProvinces] = React.useState<Option[]>([]);
  const [cities, setCities] = React.useState<Option[]>([]);
  const [saved, setSaved] = React.useState<SavedAddress[]>([]);
  const [addressId, setAddressId] = React.useState<number | null>(null); // selected saved address (null = new)
  const [saveAddress, setSaveAddress] = React.useState(true);
  const [shippingId, setShippingId] = React.useState<number | null>(null);
  const [coupon, setCoupon] = React.useState<{ code: string; amount: number; label?: string } | null>(null);
  const [payMethod, setPayMethod] = React.useState<'online' | 'cod'>('online');
  const [quote, setQuote] = React.useState<Quote | null>(null);
  const [quoting, setQuoting] = React.useState(false);
  const [paying, setPaying] = React.useState(false);
  const [summaryOpen, setSummaryOpen] = React.useState(false);

  const stepsRef = React.useRef<HTMLElement>(null);
  const firstStepRun = React.useRef(true);

  const lines = React.useMemo(() => items.map((i) => ({ variantId: i.variantId, qty: i.qty })), [items]);

  /** step change that remembers the direction (for the slide) */
  const setStep = (n: number) => {
    setDirection(n >= step ? 1 : -1);
    setStepState(n);
  };

  /* ── reference data ── */
  React.useEffect(() => {
    void api<{ provinces: Option[] }>('/api/geo/provinces').then((r) => r.ok && setProvinces(r.provinces));
  }, []);

  React.useEffect(() => {
    if (!user) return;
    setAddress((a) => ({ ...a, fullName: a.fullName || user.name, phone: a.phone || user.phone }));
    void api<{ addresses: SavedAddress[] }>('/api/account/addresses').then((r) => {
      if (!r.ok) return;
      setSaved(r.addresses);
      const def = r.addresses.find((a) => a.isDefault) ?? r.addresses[0];
      if (def) pickSaved(def);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  React.useEffect(() => {
    if (!address.provinceId) {
      setCities([]);
      return;
    }
    let alive = true;
    void api<{ cities: Option[] }>(`/api/geo/cities?province=${address.provinceId}`).then((r) => alive && r.ok && setCities(r.cities));
    return () => {
      alive = false;
    };
  }, [address.provinceId]);

  /* ── live server quote ── */
  React.useEffect(() => {
    if (!lines.length) return;
    let alive = true;
    setQuoting(true);
    const t = setTimeout(async () => {
      const r = await api<Quote>('/api/checkout/quote', {
        lines,
        provinceId: address.provinceId,
        shippingMethodId: shippingId,
        couponCode: coupon?.code ?? null,
      });
      if (!alive) return;
      setQuoting(false);
      if (!r.ok) return;
      setQuote(r);
      if (r.selectedShippingId !== shippingId) setShippingId(r.selectedShippingId);
      if (coupon && r.couponError) {
        notify(r.couponError, 'error');
        setCoupon(null);
      }
      if (!r.codAvailable) setPayMethod('online');
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, address.provinceId, shippingId, coupon?.code]);

  /* ── bring the new step into view when the user was scrolled past its top (phones) ── */
  React.useEffect(() => {
    if (firstStepRun.current) {
      firstStepRun.current = false;
      return;
    }
    const el = stepsRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, [step, reduce]);

  function pickSaved(a: SavedAddress) {
    setAddressId(a.id);
    setAddress((cur) => ({
      ...cur,
      fullName: a.receiverName,
      phone: a.receiverPhone,
      provinceId: a.provinceId,
      cityId: a.cityId,
      postalCode: a.postalCode,
      line1: a.address,
      line2: a.unit,
    }));
    setErrors({});
  }

  if (!hydrated || !authReady) {
    return (
      <div className="container-x pb-16 pt-5 sm:pt-9" aria-busy="true" aria-label="در حال بارگذاری">
        <div className="skeleton h-3 w-28 rounded-full" />
        <div className="skeleton mt-6 h-2.5 w-24 rounded-full" />
        <div className="skeleton mt-3 h-10 w-52 rounded-full" />
        <div className="skeleton mt-3 h-3.5 w-full max-w-sm rounded-full" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
          <div>
            <div className="skeleton h-[72px] rounded-[22px] sm:rounded-full" />
            <div className="skeleton mt-4 h-[30rem] rounded-[28px]" />
          </div>
          <div className="skeleton hidden h-[26rem] rounded-[28px] lg:block" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-x pb-16 pt-5 sm:pt-9">
        <CheckoutHeader />
        <div className="relative overflow-hidden rounded-[32px] border border-line-soft bg-white px-5 shadow-soft">
          <span
            className="text-outline pointer-events-none absolute inset-x-0 -bottom-6 select-none whitespace-nowrap text-center text-[6rem] font-extrabold leading-none text-cream-300 sm:-bottom-10 sm:text-[11rem]"
            dir="ltr"
            aria-hidden
          >
            ELARAD
          </span>
          <div className="relative">
            <EmptyState
              variant="bag"
              title="برای پرداخت، سبد شما باید کالا داشته باشد"
              description="یک قدم تا سفارش فاصله دارید؛ محصولی را انتخاب کنید و به این صفحه برگردید."
              action={
                <ButtonLink href="/shop" variant="primary" size="lg">
                  مشاهدهٔ محصولات
                  <ArrowLeft className="size-4" strokeWidth={2} />
                </ButtonLink>
              }
            />
            <TrustRow className="mx-auto max-w-sm pb-12 sm:pb-16" />
          </div>
        </div>
      </div>
    );
  }

  const provinceName = provinces.find((p) => p.id === address.provinceId)?.name ?? '';
  const cityName = cities.find((c) => c.id === address.cityId)?.name ?? saved.find((s) => s.cityId === address.cityId)?.cityName ?? '';
  const methods = quote?.shippingMethods ?? [];
  const method = methods.find((m) => m.id === shippingId) ?? null;
  const MethodIcon = method ? shippingIcon(method.code) : Package;
  const itemCount = items.reduce((s, i) => s + i.qty, 0);
  const payable = quote?.totals.total ?? subtotalOf(items);

  const validateAddress = () => {
    const e: Partial<Record<keyof Address, string>> = {};
    if (address.fullName.trim().length < 3) e.fullName = 'نام و نام خانوادگی را کامل وارد کنید.';
    if (!isValidIranPhone(address.phone)) e.phone = 'شمارهٔ همراه معتبر نیست (مثال: ۰۹۱۲۱۲۳۴۵۶۷).';
    if (!address.provinceId) e.provinceId = 'استان را انتخاب کنید.';
    if (!address.cityId) e.cityId = 'شهر را انتخاب کنید.';
    if (!isValidPostal(address.postalCode)) e.postalCode = 'کد پستی باید ۱۰ رقم باشد.';
    if (address.line1.trim().length < 10) e.line1 = 'نشانی را کامل‌تر بنویسید (خیابان، کوچه، پلاک).';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handlePay = async () => {
    if (!method) {
      notify('روش ارسال را انتخاب کنید.', 'error');
      setStep(2);
      return;
    }
    setPaying(true);
    const res = await api<{ redirectUrl?: string; code?: string; errors?: Record<string, string>; cartChanged?: boolean; lines?: Quote['lines']; removed?: string[] }>(
      '/api/checkout',
      {
        lines,
        receiver: {
          fullName: address.fullName,
          phone: normalizePhone(address.phone),
          provinceId: address.provinceId,
          cityId: address.cityId,
          postalCode: toLatinDigits(address.postalCode),
          line1: address.line1,
          line2: address.line2,
          notes: address.notes,
        },
        addressId,
        saveAddress: addressId === null && saveAddress,
        shippingMethodId: method.id,
        couponCode: coupon?.code ?? null,
        paymentMethod: payMethod,
      },
    );
    if (!res.ok) {
      setPaying(false);
      notify(res.message ?? 'ثبت سفارش ناموفق بود.', 'error');
      if (res.errors) {
        setErrors(res.errors as typeof errors);
        setStep(1);
      }
      if (res.cartChanged && res.lines) sync(res.lines.map((l) => ({ variantId: l.variantId, price: l.unitPrice, maxStock: l.maxStock })), res.removed ?? []);
      return;
    }
    clear();
    if (res.message) notify(res.message, 'error');
    window.location.href = res.redirectUrl ?? `/checkout/success/${res.code}`;
  };

  const slide = {
    enter: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * -18 }),
    center: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * 18 }),
  };
  const stepMotion = {
    custom: direction,
    variants: slide,
    initial: 'enter',
    animate: 'center',
    exit: 'exit',
    transition: { duration: 0.32, ease: EASE },
    className: 'px-4 pt-5 sm:p-8',
  } as const;

  const backLabel = (label: string) => <span className="max-sm:sr-only">{label}</span>;
  const backClass = 'max-sm:h-[52px] max-sm:w-[52px] max-sm:shrink-0 max-sm:rounded-2xl max-sm:border max-sm:border-line max-sm:px-0';

  return (
    <div className="container-x pb-10 sm:pb-16">
      <CheckoutHeader />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-10">
        {/* ───────────── summary (collapsible on phones, sticky on desktop) ───────────── */}
        <aside className="lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1" aria-label="خلاصهٔ سفارش">
          <button
            type="button"
            onClick={() => setSummaryOpen((o) => !o)}
            aria-expanded={summaryOpen}
            aria-controls="checkout-summary"
            className="flex w-full items-center justify-between gap-3 rounded-[22px] border border-line-soft bg-white p-2.5 pe-4 text-start shadow-soft lg:hidden"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex shrink-0 ps-1.5" aria-hidden>
                {items.slice(0, 3).map((i, idx) => (
                  <span
                    key={i.key}
                    className={cn('relative size-10 overflow-hidden rounded-full bg-cream-100 ring-2 ring-white', idx > 0 && '-ms-3.5', idx > 1 && 'max-[379px]:hidden')}
                    style={{ zIndex: 3 - idx }}
                  >
                    {i.image && <Image src={i.image} alt="" fill sizes="40px" className="object-cover" />}
                  </span>
                ))}
              </span>
              <span className="min-w-0 leading-tight">
                <span className="flex items-center gap-1 whitespace-nowrap text-[0.8125rem] font-semibold text-ink-900">
                  خلاصهٔ سفارش
                  <ChevronDown className={cn('size-4 text-ink-400 transition-transform duration-300 ease-silk', summaryOpen && 'rotate-180')} strokeWidth={2} />
                </span>
                <span className="mt-0.5 block whitespace-nowrap text-[0.6875rem] text-ink-400">
                  {num(itemCount)} کالا · <span className="text-sage-700">{summaryOpen ? 'بستن' : 'نمایش جزئیات'}</span>
                </span>
              </span>
            </span>
            <span className="shrink-0 text-end leading-tight">
              <span className="block text-[0.625rem] text-ink-400">قابل پرداخت</span>
              <span className="mt-0.5 block text-[0.9375rem] font-extrabold text-ink-900">{toman(payable)}</span>
            </span>
          </button>

          <div
            id="checkout-summary"
            className={cn('grid transition-[grid-template-rows] duration-500 ease-silk lg:grid-rows-[1fr]', summaryOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}
          >
            <div
              className={cn(
                'min-h-0 overflow-hidden transition-[visibility] duration-500 lg:visible lg:overflow-visible',
                summaryOpen ? 'visible' : 'invisible',
              )}
            >
              <div className="pb-1 pt-3 lg:p-0">
                <OrderSummary
                  items={items}
                  shippingCost={method?.cost ?? 0}
                  shippingTitle={method?.title}
                  coupon={coupon}
                  onCoupon={setCoupon}
                  serverTotals={quote?.totals ?? null}
                  showItems
                  compact
                  showCoupon
                  showTrust
                  headingClassName="max-lg:hidden"
                />
              </div>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {quote && quote.issues.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
                role="alert"
                className="mt-3 rounded-[18px] border border-blush-300 bg-blush-100 px-4 py-3 text-[0.75rem] leading-relaxed text-blush-500"
              >
                {quote.issues.map((i) => (
                  <p key={i}>{i}</p>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    sync(
                      quote.lines.map((l) => ({ variantId: l.variantId, price: l.unitPrice, maxStock: l.maxStock })),
                      quote.removed,
                    )
                  }
                  className="mt-1.5 font-semibold underline underline-offset-4"
                >
                  به‌روزرسانی سبد
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="mt-3 hidden items-center justify-center gap-1.5 text-[0.6875rem] text-ink-300 lg:flex">
            <Lock className="size-3" strokeWidth={2} />
            اطلاعات شما رمزنگاری می‌شود
          </p>
        </aside>

        {/* ───────────── steps ───────────── */}
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <Stepper steps={STEPS} step={step} onStep={setStep} />

          <section
            ref={stepsRef}
            aria-label="مراحل خرید"
            className="mt-4 scroll-mt-24 overflow-clip rounded-[28px] border border-line-soft bg-white shadow-soft"
          >
            {!user ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, ease: EASE }} className="p-5 sm:p-8">
                <div className="grid gap-7 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:gap-10">
                  <div>
                    <StepHeading
                      kicker="ACCOUNT"
                      title="ورود برای ثبت سفارش"
                      description="برای ثبت سفارش و پیگیری مرسوله، با شمارهٔ همراه وارد شوید. اگر حساب ندارید، همین‌جا ساخته می‌شود."
                    />
                    <ul className="-mt-2 space-y-3 sm:-mt-3">
                      {[
                        { icon: Package, text: 'پیگیری لحظه‌به‌لحظهٔ سفارش و کد رهگیری' },
                        { icon: MapPin, text: 'نشانی‌های ذخیره‌شده برای خریدهای بعدی' },
                        { icon: BadgeCheck, text: 'بدون رمز عبور؛ فقط با کد یک‌بارمصرف' },
                      ].map(({ icon: Icon, text }) => (
                        <li key={text} className="flex items-center gap-3 text-[0.8125rem] text-ink-600">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sage-100 text-sage-700">
                            <Icon className="size-3.5" strokeWidth={1.9} />
                          </span>
                          {text}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-[22px] border border-line-soft bg-cream-50 p-4 sm:p-5">
                    <p className="mb-4 flex items-center gap-2 text-[0.8125rem] font-semibold text-ink-900">
                      <UserIcon className="size-4 text-sage-600" strokeWidth={1.8} />
                      ورود یا ثبت‌نام
                    </p>
                    <OtpLogin compact />
                  </div>
                </div>
              </motion.div>
            ) : (
              <AnimatePresence mode="wait" initial={false} custom={direction}>
                {/* ───────────── step 1: address ───────────── */}
                {step === 1 && (
                  <motion.div key="step1" {...stepMotion}>
                    <StepHeading index={1} kicker="DELIVERY" title="گیرنده و نشانی" description="سفارش را برای چه کسی و به کجا بفرستیم؟" />

                    {saved.length > 0 && (
                      <div className="mb-7">
                        <GroupLabel icon={MapPin}>نشانی‌های ذخیره‌شده</GroupLabel>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {saved.map((a) => (
                            <ChoiceCard key={a.id} active={addressId === a.id} onClick={() => pickSaved(a)} icon={<MapPin className="size-[1.0625rem]" strokeWidth={1.7} />}>
                              <span className="flex flex-wrap items-center gap-1.5 text-[0.8125rem] font-semibold text-ink-900">
                                {a.title || a.receiverName}
                                {a.isDefault && <span className="rounded-full bg-sage-100 px-2 py-0.5 text-[0.625rem] font-medium text-sage-700">پیش‌فرض</span>}
                              </span>
                              <span className="mt-1 line-clamp-2 block text-[0.75rem] leading-relaxed text-ink-500">
                                {a.provinceName}، {a.cityName}، {a.address}
                              </span>
                            </ChoiceCard>
                          ))}
                          <ChoiceCard
                            dashed
                            active={addressId === null}
                            onClick={() => {
                              setAddressId(null);
                              setAddress({ ...EMPTY, fullName: user.name, phone: user.phone });
                            }}
                            icon={<Plus className="size-[1.0625rem]" strokeWidth={1.9} />}
                          >
                            <span className="block text-[0.8125rem] font-semibold text-ink-900">نشانی جدید</span>
                            <span className="mt-1 block text-[0.75rem] text-ink-500">ارسال به نشانی دیگری</span>
                          </ChoiceCard>
                        </div>
                      </div>
                    )}

                    <GroupLabel icon={UserIcon}>گیرنده</GroupLabel>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input
                        label="نام و نام خانوادگی گیرنده"
                        value={address.fullName}
                        onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                        error={errors.fullName}
                        autoComplete="name"
                      />
                      <Input
                        label="شمارهٔ همراه گیرنده"
                        value={address.phone}
                        onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                        error={errors.phone}
                        ltr
                        inputMode="tel"
                        autoComplete="tel"
                        hint="برای هماهنگی ارسال و پیگیری سفارش"
                      />
                    </div>

                    <div className="mt-7">
                      <GroupLabel icon={MapPin}>نشانی تحویل</GroupLabel>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Select
                        label="استان"
                        value={address.provinceId ? String(address.provinceId) : ''}
                        onChange={(e) => {
                          setAddressId(null);
                          setAddress({ ...address, provinceId: Number(e.target.value) || null, cityId: null });
                        }}
                        options={provinces.map((p) => ({ value: String(p.id), label: p.name }))}
                        error={errors.provinceId}
                      />
                      <Select
                        label={address.provinceId ? 'شهر' : 'شهر (ابتدا استان را انتخاب کنید)'}
                        value={address.cityId ? String(address.cityId) : ''}
                        onChange={(e) => {
                          setAddressId(null);
                          setAddress({ ...address, cityId: Number(e.target.value) || null });
                        }}
                        options={cities.map((c) => ({ value: String(c.id), label: c.name }))}
                        error={errors.cityId}
                        disabled={!address.provinceId}
                      />
                      <div className="sm:col-span-2">
                        <Input
                          label="نشانی کامل"
                          value={address.line1}
                          onChange={(e) => {
                            setAddressId(null);
                            setAddress({ ...address, line1: e.target.value });
                          }}
                          error={errors.line1}
                          autoComplete="street-address"
                        />
                      </div>
                      <Input label="پلاک، واحد، طبقه (اختیاری)" value={address.line2 ?? ''} onChange={(e) => setAddress({ ...address, line2: e.target.value })} />
                      <Input
                        label="کد پستی (۱۰ رقم)"
                        value={address.postalCode}
                        onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                        error={errors.postalCode}
                        ltr
                        inputMode="numeric"
                        autoComplete="postal-code"
                      />
                      <div className="sm:col-span-2">
                        <Textarea
                          label="توضیح برای پیک (اختیاری)"
                          value={address.notes ?? ''}
                          onChange={(e) => setAddress({ ...address, notes: e.target.value })}
                          rows={2}
                        />
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {addressId === null && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.25, ease: EASE }}
                          className="mt-4 rounded-[18px] border border-line-soft bg-cream-100/70 px-4 py-3.5"
                        >
                          <Checkbox checked={saveAddress} onChange={setSaveAddress}>
                            این نشانی را برای سفارش‌های بعدی نگه دار
                          </Checkbox>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <ActionBar>
                      <ButtonLink href="/cart" variant="ghost" size="md" className={backClass}>
                        <ArrowRight className="size-4" strokeWidth={2} />
                        {backLabel('بازگشت به سبد')}
                      </ButtonLink>
                      <Button onClick={() => validateAddress() && setStep(2)} size="lg" className="flex-1 sm:min-w-[220px] sm:flex-none">
                        ادامه و انتخاب ارسال
                        <ArrowLeft className="size-4" strokeWidth={2} />
                      </Button>
                    </ActionBar>
                  </motion.div>
                )}

                {/* ───────────── step 2: shipping ───────────── */}
                {step === 2 && (
                  <motion.div key="step2" {...stepMotion}>
                    <StepHeading index={2} kicker="SHIPPING" title="شیوهٔ ارسال" description="سرعت و هزینهٔ ارسال را متناسب با نیازتان انتخاب کنید." />

                    {/* where it goes */}
                    <div className="mb-6 flex items-start gap-3 rounded-[22px] bg-cream-100/80 p-4">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-sage-700 shadow-soft">
                        <MapPin className="size-4" strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0 flex-1 text-[0.75rem] leading-relaxed text-ink-600">
                        <p className="text-[0.6875rem] text-ink-400">ارسال به</p>
                        <p className="mt-0.5 font-semibold text-ink-900">
                          {address.fullName} <span className="font-normal text-ink-300">·</span> <span dir="ltr">{normalizePhone(address.phone)}</span>
                        </p>
                        <p className="mt-0.5 line-clamp-2">
                          {provinceName}، {cityName}، {address.line1}
                          {address.line2 ? `، ${address.line2}` : ''} — کد پستی {toLatinDigits(address.postalCode)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-white px-3 text-[0.6875rem] font-medium text-ink-700 shadow-soft transition-colors hover:text-ink-900"
                      >
                        <PencilLine className="size-3" strokeWidth={2} />
                        ویرایش
                      </button>
                    </div>

                    {methods.length === 0 ? (
                      quoting ? (
                        <div className="space-y-2.5" aria-label="در حال بررسی روش‌های ارسال…">
                          <div className="skeleton h-[92px] rounded-[22px]" />
                          <div className="skeleton h-[92px] rounded-[22px]" />
                          <p className="pt-1 text-[0.75rem] text-ink-400">در حال بررسی روش‌های ارسال…</p>
                        </div>
                      ) : (
                        <p className="rounded-[18px] border border-blush-300 bg-blush-100 px-4 py-3.5 text-[0.75rem] leading-relaxed text-blush-500">
                          برای این استان روش ارسال فعالی وجود ندارد؛ با پشتیبانی تماس بگیرید.
                        </p>
                      )
                    ) : (
                      <div className="space-y-2.5">
                        {methods.map((m) => {
                          const Icon = shippingIcon(m.code);
                          return (
                            <ChoiceCard key={m.id} active={shippingId === m.id} onClick={() => setShippingId(m.id)} icon={<Icon className="size-[1.125rem]" strokeWidth={1.7} />}>
                              <span className="flex flex-wrap items-center gap-2">
                                <span className="text-[0.875rem] font-semibold text-ink-900">{m.title}</span>
                                {m.code === 'express' && (
                                  <span className="rounded-full bg-blush-200 px-2 py-0.5 text-[0.625rem] font-medium text-blush-500">سریع‌ترین</span>
                                )}
                              </span>
                              {m.description && <span className="mt-0.5 block text-[0.75rem] leading-relaxed text-ink-400">{m.description}</span>}
                              <span className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[0.6875rem] text-ink-500 ring-1 ring-line-soft">
                                  <Clock className="size-3 text-ink-300" strokeWidth={2} />
                                  {m.eta}
                                </span>
                                <span className="flex items-baseline gap-1.5">
                                  {m.cost === 0 && m.baseCost > 0 && <span className="text-[0.6875rem] text-ink-300 line-through">{toman(m.baseCost)}</span>}
                                  <span className={cn('text-[0.875rem] font-bold', m.cost === 0 ? 'text-sage-700' : 'text-ink-900')}>
                                    {m.cost === 0 ? 'رایگان' : toman(m.cost)}
                                  </span>
                                </span>
                              </span>
                            </ChoiceCard>
                          );
                        })}
                      </div>
                    )}

                    <p className="mt-4 flex items-center gap-2 text-[0.6875rem] text-ink-400">
                      <ShieldCheck className="size-4 shrink-0 text-sage-600" strokeWidth={1.8} />
                      همهٔ مرسوله‌ها با بسته‌بندی محرمانه و کد رهگیری ارسال می‌شوند.
                    </p>

                    <ActionBar>
                      <Button variant="ghost" size="md" onClick={() => setStep(1)} className={backClass}>
                        <ArrowRight className="size-4" strokeWidth={2} />
                        {backLabel('مرحلهٔ قبل')}
                      </Button>
                      <Button onClick={() => method && setStep(3)} disabled={!method} size="lg" className="flex-1 sm:min-w-[200px] sm:flex-none">
                        ادامه به پرداخت
                        <ArrowLeft className="size-4" strokeWidth={2} />
                      </Button>
                    </ActionBar>
                  </motion.div>
                )}

                {/* ───────────── step 3: payment ───────────── */}
                {step === 3 && (
                  <motion.div key="step3" {...stepMotion}>
                    <StepHeading index={3} kicker="PAYMENT" title="پرداخت و بازبینی" description="روش پرداخت را انتخاب کنید و پیش از ثبت، جزئیات را یک بار مرور کنید." />

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <ChoiceCard active={payMethod === 'online'} onClick={() => setPayMethod('online')} icon={<CreditCard className="size-[1.125rem]" strokeWidth={1.7} />}>
                        <span className="block text-[0.875rem] font-semibold text-ink-900">درگاه پرداخت اینترنتی</span>
                        <span className="mt-0.5 block text-[0.75rem] text-ink-400">همهٔ کارت‌های عضو شتاب</span>
                      </ChoiceCard>
                      <ChoiceCard
                        active={payMethod === 'cod'}
                        onClick={() => quote?.codAvailable && setPayMethod('cod')}
                        disabled={!quote?.codAvailable}
                        icon={<Wallet className="size-[1.125rem]" strokeWidth={1.7} />}
                      >
                        <span className="block text-[0.875rem] font-semibold text-ink-900">پرداخت در محل</span>
                        <span className="mt-0.5 block text-[0.75rem] text-ink-400">
                          {quote?.codAvailable ? 'پرداخت هنگام تحویل' : 'برای این روش ارسال فعال نیست'}
                        </span>
                      </ChoiceCard>
                    </div>

                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={payMethod}
                        initial={{ opacity: 0, y: reduce ? 0 : 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25, ease: EASE }}
                        className={cn(
                          'mt-4 flex items-center gap-4 rounded-[22px] border p-4 text-[0.75rem] leading-[1.9] text-ink-600',
                          payMethod === 'online' ? 'border-sage-200 bg-sage-50/70' : 'border-line-soft bg-cream-100/70',
                        )}
                      >
                        {payMethod === 'online' ? (
                          <>
                            <GatewayArt className="max-[380px]:hidden" />
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 text-[0.8125rem] font-semibold text-ink-900">
                                <Lock className="size-3.5 text-sage-700" strokeWidth={2} />
                                درگاه امن بانکی (شاپرک)
                              </p>
                              <p className="mt-1">
                                پس از تأیید، به درگاه امن بانکی (شاپرک) منتقل می‌شوید. اطلاعات کارت فقط در صفحهٔ بانک وارد می‌شود و الارادشاپ به آن دسترسی ندارد.
                              </p>
                            </div>
                          </>
                        ) : (
                          <>
                            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-sage-700 shadow-soft">
                              <HandCoins className="size-5" strokeWidth={1.6} />
                            </span>
                            <p className="min-w-0">مبلغ سفارش را هنگام تحویل، نقدی یا با کارت‌خوان پیک پرداخت می‌کنید.</p>
                          </>
                        )}
                      </motion.div>
                    </AnimatePresence>

                    {/* review */}
                    <div className="mt-6 overflow-hidden rounded-[22px] border border-line-soft">
                      <div className="flex items-center justify-between gap-3 border-b border-line-soft bg-cream-50 px-4 py-3">
                        <p className="text-[0.8125rem] font-semibold text-ink-900">بازبینی نهایی</p>
                        <span className="text-[0.6875rem] text-ink-400">{num(quote?.totals.itemCount ?? 0)} قلم کالا</span>
                      </div>
                      <div className="divide-y divide-line-soft">
                        <ReviewRow icon={MapPin} label="ارسال به" onEdit={() => setStep(1)}>
                          {provinceName}، {cityName}، {address.line1}
                        </ReviewRow>
                        <ReviewRow icon={MethodIcon} label="روش ارسال" onEdit={() => setStep(2)}>
                          {method?.title} — {method?.eta}
                        </ReviewRow>
                        <ReviewRow icon={ShieldCheck} label="پرداخت">
                          {payMethod === 'online' ? 'پرداخت اینترنتی' : 'پرداخت در محل'}
                        </ReviewRow>
                      </div>
                    </div>

                    <ActionBar>
                      <Button variant="ghost" size="md" onClick={() => setStep(2)} className={backClass}>
                        <ArrowRight className="size-4" strokeWidth={2} />
                        {backLabel('مرحلهٔ قبل')}
                      </Button>
                      <Button
                        onClick={handlePay}
                        loading={paying}
                        disabled={!quote || quoting}
                        size="lg"
                        className="flex-1 max-sm:px-4 sm:min-w-[250px] sm:flex-none"
                      >
                        {!paying && <Lock className="size-4" strokeWidth={1.9} />}
                        {paying
                          ? payMethod === 'online'
                            ? 'در حال اتصال به درگاه…'
                            : 'در حال ثبت سفارش…'
                          : payMethod === 'online'
                            ? `پرداخت ${toman(quote?.totals.total ?? 0)}`
                            : 'ثبت نهایی سفارش'}
                      </Button>
                    </ActionBar>
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function ReviewRow({
  icon: Icon,
  label,
  children,
  onEdit,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  children: React.ReactNode;
  onEdit?: () => void;
}) {
  return (
    <div className="flex items-start gap-3 px-4 py-3.5">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-cream-100 text-ink-500">
        <Icon className="size-3.5" strokeWidth={1.8} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.6875rem] text-ink-400">{label}</p>
        <p className="mt-0.5 line-clamp-2 text-[0.8125rem] leading-relaxed text-ink-800">{children}</p>
      </div>
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          className="shrink-0 rounded-full px-2 py-1.5 text-[0.6875rem] font-medium text-sage-700 underline decoration-sage-300 underline-offset-4 transition-colors hover:text-ink-900"
        >
          ویرایش
        </button>
      )}
    </div>
  );
}
