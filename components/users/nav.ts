import { Heart, LayoutGrid, MapPin, MessageSquareText, Package, ReceiptText, UserRound, type LucideIcon } from 'lucide-react';

export type CountKey = 'activeOrders' | 'wishlist' | 'awaitingReview' | 'addresses' | 'unpaidOrders';

export interface UserNavItem {
  href: string;
  label: string;
  /** one-line explanation used on the mobile hub */
  hint: string;
  icon: LucideIcon;
  count?: CountKey;
  /** highlight the count (needs the customer's attention) */
  alert?: boolean;
}

export const USER_NAV: UserNavItem[] = [
  { href: '/users', label: 'پیشخوان', hint: 'نمای کلی حساب', icon: LayoutGrid },
  { href: '/users/orders', label: 'سفارش‌ها', hint: 'تاریخچهٔ خرید و پیگیری مرسوله', icon: Package, count: 'activeOrders' },
  { href: '/users/invoices', label: 'فاکتورها', hint: 'فاکتور رسمی سفارش‌های پرداخت‌شده', icon: ReceiptText },
  { href: '/users/wishlist', label: 'علاقه‌مندی‌ها', hint: 'محصولاتی که نشان کرده‌اید', icon: Heart, count: 'wishlist' },
  { href: '/users/reviews', label: 'دیدگاه‌ها', hint: 'نظرهای شما و خریدهای منتظر نظر', icon: MessageSquareText, count: 'awaitingReview', alert: true },
  { href: '/users/addresses', label: 'نشانی‌ها', hint: 'نشانی‌های ارسال سفارش', icon: MapPin, count: 'addresses' },
  { href: '/users/profile', label: 'اطلاعات حساب', hint: 'نام، ایمیل، کد ملی و تاریخ تولد', icon: UserRound },
];

export const isActiveNav = (href: string, pathname: string) => (href === '/users' ? pathname === '/users' : pathname === href || pathname.startsWith(`${href}/`));
