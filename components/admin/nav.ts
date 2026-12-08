import {
  BarChart3, Boxes, CreditCard, FileText, FolderTree, Image as ImageIcon, LayoutTemplate, ListChecks, Mail, MapPinned, MessageSquareText, Newspaper, Package,
  Palette, ReceiptText, Settings, ShieldCheck, TicketPercent, Truck, Users, Waypoints,
} from 'lucide-react';

export interface ShellBadges {
  orders: number;
  lowStock: number;
  reviews: number;
}

export interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  badge?: keyof ShellBadges;
  keywords?: string;
}

/** `tour` is the group's `data-tour` anchor for the guided tour */
export const NAV: { title?: string; tour: string; items: NavItem[] }[] = [
  { tour: 'nav-dashboard', items: [{ href: '/admins', label: 'داشبورد', icon: BarChart3, keywords: 'dashboard گزارش آمار' }] },
  {
    title: 'فروش',
    tour: 'nav-sales',
    items: [
      { href: '/admins/orders', label: 'سفارش‌ها', icon: ReceiptText, badge: 'orders', keywords: 'orders فاکتور' },
      { href: '/admins/shipments', label: 'مرسوله‌ها', icon: Truck, keywords: 'shipments ارسال پست رهگیری' },
      { href: '/admins/payments', label: 'تراکنش‌ها', icon: CreditCard, keywords: 'payments پرداخت درگاه' },
    ],
  },
  {
    title: 'کاتالوگ',
    tour: 'nav-catalog',
    items: [
      { href: '/admins/products', label: 'محصولات', icon: Package, keywords: 'products کالا' },
      { href: '/admins/categories', label: 'دسته‌بندی‌ها', icon: FolderTree, keywords: 'categories' },
      { href: '/admins/specs', label: 'ویژگی‌های محصول', icon: ListChecks, keywords: 'specs specifications مشخصات فنی ویژگی فیلد' },
      { href: '/admins/attributes', label: 'رنگ، سایز و برچسب', icon: Palette, keywords: 'attributes color size tag ویژگی' },
      { href: '/admins/inventory', label: 'موجودی انبار', icon: Boxes, badge: 'lowStock', keywords: 'inventory stock' },
    ],
  },
  {
    title: 'محتوا',
    tour: 'nav-content',
    items: [
      { href: '/admins/blog/posts', label: 'نوشته‌های بلاگ', icon: Newspaper, keywords: 'blog posts مقاله' },
      { href: '/admins/blog/categories', label: 'دسته‌های بلاگ', icon: FileText, keywords: 'blog categories' },
      { href: '/admins/media', label: 'رسانه', icon: ImageIcon, keywords: 'media files تصاویر ویدیو فایل' },
      { href: '/admins/content', label: 'محتوای سایت', icon: LayoutTemplate, keywords: 'about contact terms درباره تماس قوانین شبکه اجتماعی نقشه' },
    ],
  },
  {
    title: 'مشتریان و بازاریابی',
    tour: 'nav-customers',
    items: [
      { href: '/admins/users', label: 'کاربران', icon: Users, keywords: 'users customers مشتری' },
      { href: '/admins/reviews', label: 'نظرها', icon: MessageSquareText, badge: 'reviews', keywords: 'reviews comments دیدگاه' },
      { href: '/admins/coupons', label: 'کدهای تخفیف', icon: TicketPercent, keywords: 'coupons discount' },
      { href: '/admins/newsletter', label: 'خبرنامه', icon: Mail, keywords: 'newsletter' },
    ],
  },
  {
    title: 'تنظیمات',
    tour: 'nav-settings',
    items: [
      { href: '/admins/shipping', label: 'روش‌های ارسال', icon: Waypoints, keywords: 'shipping methods' },
      { href: '/admins/locations', label: 'استان‌ها و شهرها', icon: MapPinned, keywords: 'provinces cities' },
      { href: '/admins/admins', label: 'مدیران سیستم', icon: ShieldCheck, keywords: 'admins مدیر' },
      { href: '/admins/settings', label: 'تنظیمات فروشگاه', icon: Settings, keywords: 'settings' },
    ],
  },
];

export const QUICK_ACTIONS: { href: string; label: string }[] = [
  { href: '/admins/products/new', label: 'افزودن محصول جدید' },
  { href: '/admins/blog/posts/new', label: 'نوشتن مطلب جدید' },
  { href: '/admins/media?upload=1', label: 'بارگذاری فایل در رسانه' },
  { href: '/admins/orders?status=processing', label: 'سفارش‌های در حال پردازش' },
  { href: '/admins/reviews?status=pending', label: 'نظرهای در انتظار تأیید' },
];

/** labels for breadcrumb segments */
export const SEGMENT_LABEL: Record<string, string> = {
  orders: 'سفارش‌ها',
  shipments: 'مرسوله‌ها',
  payments: 'تراکنش‌ها',
  products: 'محصولات',
  categories: 'دسته‌بندی‌ها',
  attributes: 'رنگ، سایز و برچسب',
  specs: 'ویژگی‌های محصول',
  inventory: 'موجودی انبار',
  blog: 'بلاگ',
  posts: 'نوشته‌ها',
  media: 'رسانه',
  content: 'محتوای سایت',
  users: 'کاربران',
  reviews: 'نظرها',
  coupons: 'کدهای تخفیف',
  newsletter: 'خبرنامه',
  shipping: 'روش‌های ارسال',
  locations: 'استان‌ها و شهرها',
  admins: 'مدیران سیستم',
  settings: 'تنظیمات',
  invoice: 'فاکتور',
  new: 'جدید',
};

export const isActive = (pathname: string, href: string) =>
  href === '/admins' ? pathname === '/admins' : pathname === href || pathname.startsWith(`${href}/`);
