/**
 * Client-safe definition of the editable storefront content.
 * Values live in the `settings` table (group "content"), so no migration is needed;
 * a missing row falls back to the default below.
 */

export type ContentTab = 'about' | 'terms' | 'contact' | 'social';
export type ContentFieldType = 'string' | 'text' | 'html' | 'url' | 'image';

export interface ContentField {
  key: string;
  label: string;
  tab: ContentTab;
  type: ContentFieldType;
  default: string;
  hint?: string;
  ltr?: boolean;
  /** full-width in the admin form */
  wide?: boolean;
}

export const SOCIALS = [
  { key: 'instagram', label: 'اینستاگرام', placeholder: 'https://instagram.com/…' },
  { key: 'telegram', label: 'تلگرام', placeholder: 'https://t.me/…' },
  { key: 'whatsapp', label: 'واتساپ', placeholder: 'https://wa.me/98912…' },
  { key: 'eitaa', label: 'ایتا', placeholder: 'https://eitaa.com/…' },
  { key: 'bale', label: 'بله', placeholder: 'https://ble.ir/…' },
  { key: 'aparat', label: 'آپارات', placeholder: 'https://aparat.com/…' },
] as const;

export type SocialKey = (typeof SOCIALS)[number]['key'];

export interface SiteContent {
  about: {
    eyebrow: string;
    title: string;
    intro: string;
    body: string;
    image: string;
    stats: { value: string; label: string }[];
    values: { title: string; body: string }[];
    quote: string;
  };
  terms: { intro: string; body: string; updatedAt: string | null };
  contact: {
    intro: string;
    phones: { label: string; number: string }[];
    email: string;
    hours: string;
    address: string;
    postalCode: string;
    lat: number;
    lng: number;
  };
  socials: { key: SocialKey; label: string; url: string }[];
}

/** contact + socials subset that the layout passes to header/footer */
export type PublicContact = Pick<SiteContent, 'contact' | 'socials'>;

const ABOUT_BODY = `<h2>از یک نیاز کوچک، تا یک وسواس شیرین</h2>
<p>الارادشاپ از یک سؤال ساده شروع شد: چرا جورابی که هر روز می‌پوشیم بعد از سه بار شست‌وشو گشاد می‌شود؟ چرا پیدا کردن جوراب‌شلواری‌ای که رنگش واقعاً با پوست هماهنگ باشد این‌قدر سخت است؟ ما تصمیم گرفتیم برای همین چیزهای کوچک، استانداردهای بزرگ بگذاریم.</p>
<p>امروز با چند کارگاه کوچک و باتجربهٔ ایرانی کار می‌کنیم. الیاف را خودمان انتخاب می‌کنیم، پالت رنگ را عمداً محدود نگه می‌داریم تا هر قطعه با بقیهٔ کمد شما ست شود، و هر محصول را پیش از عرضه هفته‌ها خودمان می‌پوشیم و می‌شوییم.</p>
<h3>چه چیزی ما را متفاوت می‌کند؟</h3>
<ul>
<li><strong>الیاف طبیعی:</strong> پنبهٔ مصری و ارگانیک، پشم مرینوس، کتان و ابریشم — هرکدام برای کاری که بهترین است.</li>
<li><strong>دوخت تمیز:</strong> درزهای تخت و بی‌اصطکاک؛ جزئیاتی که فقط روی پوست حس می‌شود.</li>
<li><strong>بسته‌بندی محرمانه:</strong> هر سفارش در بسته‌بندی ساده، بهداشتی و بدون نشانهٔ محتوا ارسال می‌شود.</li>
<li><strong>پشتیبانی انسانی:</strong> سؤال‌هایتان را آدم‌های واقعی جواب می‌دهند، نه ربات.</li>
</ul>
<blockquote>ما باور داریم چیزهایی که هر روز لمس می‌کنیم، سزاوار بیشترین دقت هستند.</blockquote>`;

const TERMS_BODY = `<h2>۱. کلیات</h2>
<p>استفاده از وب‌سایت الارادشاپ و ثبت سفارش به معنای پذیرش کامل این قوانین است. این قوانین مطابق با قوانین تجارت الکترونیک و حمایت از حقوق مصرف‌کنندهٔ جمهوری اسلامی ایران تنظیم شده و ممکن است در طول زمان به‌روز شود؛ نسخهٔ معتبر همیشه همین صفحه است.</p>
<h2>۲. حساب کاربری</h2>
<ul>
<li>ورود و ثبت‌نام با شمارهٔ همراه و کد یک‌بارمصرف انجام می‌شود. مسئولیت حفظ دسترسی به شمارهٔ همراه بر عهدهٔ کاربر است.</li>
<li>اطلاعات وارد‌شده (نام، نشانی و شمارهٔ تماس) باید صحیح و به‌روز باشد؛ مسئولیت تأخیر ناشی از اطلاعات نادرست با کاربر است.</li>
</ul>
<h2>۳. ثبت و تأیید سفارش</h2>
<ul>
<li>سفارش پس از پرداخت موفق (یا انتخاب پرداخت در محل) ثبت و کد پیگیری برای شما ارسال می‌شود.</li>
<li>موجودی کالاها به‌صورت لحظه‌ای کنترل می‌شود؛ اگر کالایی پس از پرداخت ناموجود شود، مبلغ آن ظرف ۷۲ ساعت کاری به حساب شما بازگردانده می‌شود.</li>
<li>الارادشاپ حق لغو سفارش‌هایی را که با هدف خرید عمده و فروش مجدد ثبت شده‌اند، با بازگرداندن کامل وجه محفوظ می‌دارد.</li>
</ul>
<h2>۴. قیمت و پرداخت</h2>
<ul>
<li>همهٔ قیمت‌ها به تومان و شامل مالیات بر ارزش افزوده (طبق نرخ اعلام‌شده در صفحهٔ پرداخت) است.</li>
<li>پرداخت اینترنتی از طریق درگاه‌های امن شاپرک انجام می‌شود و اطلاعات کارت شما هرگز در الارادشاپ ذخیره نمی‌شود.</li>
<li>کدهای تخفیف قابل جمع با یکدیگر نیستند و هرکدام شرایط و تاریخ اعتبار مخصوص به خود را دارند.</li>
</ul>
<h2>۵. ارسال</h2>
<ul>
<li>سفارش‌ها معمولاً ظرف ۱ تا ۲ روز کاری آماده و با پست پیشتاز یا پیک ارسال می‌شوند؛ زمان تحویل بسته به شهر مقصد ۲ تا ۴ روز کاری است.</li>
<li>کد رهگیری مرسوله پس از ارسال در بخش «سفارش‌های من» نمایش داده می‌شود.</li>
<li>هنگام تحویل، سلامت ظاهری بسته را بررسی کنید و در صورت آسیب‌دیدگی، از تحویل گرفتن آن خودداری و موضوع را به پشتیبانی اطلاع دهید.</li>
</ul>
<h2>۶. بازگشت و تعویض کالا</h2>
<ul>
<li>تا ۷ روز پس از دریافت، می‌توانید کالا را بدون ذکر دلیل بازگردانید یا تعویض کنید.</li>
<li>به دلایل بهداشتی، پوشاک زیر و جوراب‌شلواری تنها در صورتی قابل بازگشت است که بسته‌بندی بهداشتی آن باز نشده باشد.</li>
<li>اگر کالا معیوب باشد یا اشتباه ارسال شده باشد، هزینهٔ ارسال بازگشت بر عهدهٔ الارادشاپ است.</li>
<li>مبلغ کالای بازگشتی پس از بررسی، حداکثر ظرف ۷ روز کاری به حساب شما واریز می‌شود.</li>
</ul>
<h2>۷. حریم خصوصی</h2>
<p>اطلاعات شخصی شما فقط برای پردازش سفارش، ارسال و ارتباط با شما استفاده می‌شود و در اختیار هیچ شخص ثالثی (به‌جز شرکت حمل‌ونقل برای تحویل مرسوله) قرار نمی‌گیرد.</p>
<h2>۸. مالکیت معنوی</h2>
<p>همهٔ تصاویر، متن‌ها و طراحی‌های این وب‌سایت متعلق به الارادشاپ است و استفادهٔ تجاری از آن‌ها بدون مجوز کتبی مجاز نیست.</p>
<h2>۹. رسیدگی به شکایات</h2>
<p>در صورت بروز هرگونه مشکل، از طریق صفحهٔ «تماس با ما» با پشتیبانی در ارتباط باشید. شکایات حداکثر ظرف ۴۸ ساعت کاری بررسی و پاسخ داده می‌شود.</p>`;

export const CONTENT_FIELDS: ContentField[] = [
  /* ── about ── */
  { key: 'about_eyebrow', label: 'برچسب بالای عنوان', tab: 'about', type: 'string', default: 'داستان الارادشاپ' },
  {
    key: 'about_title',
    label: 'عنوان اصلی صفحه',
    tab: 'about',
    type: 'string',
    default: 'چیزهای ساده‌ای که هر روز لمس می‌کنیم، سزاوار کیفیت بهتری هستند.',
    wide: true,
  },
  {
    key: 'about_intro',
    label: 'معرفی کوتاه (زیر عنوان)',
    tab: 'about',
    type: 'text',
    wide: true,
    default:
      'الارادشاپ فروشگاه آنلاین جوراب، جوراب‌شلواری، اکسسوری مو و پوشاک زیرهٔ زنانه، مردانه و کودکان است — با الیاف نخی نرم، رنگ‌های آرام و دوختی که سال‌ها همراه شما می‌ماند.',
  },
  { key: 'about_image', label: 'تصویر اصلی', tab: 'about', type: 'image', default: '/images/editorial-tights.webp', ltr: true },
  {
    key: 'about_stats',
    label: 'آمار و ارقام',
    tab: 'about',
    type: 'text',
    hint: 'هر خط یک آمار: «عدد | عنوان» — مثلاً «۱۸٬۰۰۰+ | سفارش موفق»',
    default: '۱۸٬۰۰۰+ | سفارش موفق\n۴٫۹ از ۵ | رضایت مشتریان\n۹ تا ۲۱ | پاسخ‌گویی هر روز\n۷ روز | بازگشت بدون پرسش',
  },
  {
    key: 'about_values',
    label: 'ارزش‌ها و تعهدها',
    tab: 'about',
    type: 'text',
    wide: true,
    hint: 'هر خط یک مورد: «عنوان | توضیح»',
    default:
      'الیاف انتخاب‌شده | پنبهٔ مصری و ارگانیک، پشم مرینوس و ابریشم — با انتخاب دقیق برای هر محصول.\nرنگ‌های محدود و هماهنگ | پالت کوچک و حساب‌شده؛ تا هر قطعه با بقیهٔ لباس‌هایتان ست شود.\nدوخت تمیز و بی‌اصطکاک | بدون درز اضافه؛ جزئیاتی که فقط روی پوست حس می‌شود.\nتولید محلی و منصفانه | همکاری مستقیم با کارگاه‌های کوچک ایرانی و دستمزد منصفانه.',
  },
  {
    key: 'about_quote',
    label: 'جملهٔ برجسته',
    tab: 'about',
    type: 'text',
    wide: true,
    default: 'لطافت را نمی‌شود دید؛ فقط می‌شود حسش کرد. ما هر روز برای همین حس کار می‌کنیم.',
  },
  { key: 'about_body', label: 'متن کامل معرفی فروشگاه', tab: 'about', type: 'html', default: ABOUT_BODY, wide: true },

  /* ── terms ── */
  {
    key: 'terms_intro',
    label: 'مقدمهٔ قوانین',
    tab: 'terms',
    type: 'text',
    wide: true,
    default: 'لطفاً پیش از ثبت سفارش، قوانین و مقررات خرید از الارادشاپ را با دقت مطالعه کنید. هدف ما خریدی شفاف، امن و بی‌دغدغه برای شماست.',
  },
  { key: 'terms_body', label: 'متن کامل قوانین و مقررات', tab: 'terms', type: 'html', default: TERMS_BODY, wide: true },

  /* ── contact ── */
  {
    key: 'contact_intro',
    label: 'متن معرفی صفحهٔ تماس',
    tab: 'contact',
    type: 'text',
    wide: true,
    default: 'برای سؤال دربارهٔ سفارش، سایزبندی، همکاری یا خرید عمده با ما در تماس باشید. پاسخ‌گوی شما آدم‌های واقعی هستند.',
  },
  { key: 'store_phone', label: 'تلفن اصلی فروشگاه', tab: 'contact', type: 'string', default: '', ltr: true, hint: 'روی فاکتورها هم چاپ می‌شود' },
  {
    key: 'contact_phones',
    label: 'شماره‌های دیگر',
    tab: 'contact',
    type: 'text',
    default: '',
    hint: 'هر خط یک شماره: «عنوان | شماره» — مثلاً «پشتیبانی واتساپ | 09121234567»',
  },
  { key: 'store_email', label: 'ایمیل', tab: 'contact', type: 'string', default: '', ltr: true },
  { key: 'support_hours', label: 'ساعات پاسخ‌گویی', tab: 'contact', type: 'string', default: 'شنبه تا پنجشنبه، ۹ تا ۲۱' },
  { key: 'store_address', label: 'نشانی فروشگاه', tab: 'contact', type: 'text', default: '', wide: true },
  { key: 'contact_postal_code', label: 'کد پستی', tab: 'contact', type: 'string', default: '', ltr: true },
  { key: 'map_lat', label: 'عرض جغرافیایی (Latitude)', tab: 'contact', type: 'string', default: '35.6997', ltr: true, hint: 'از گوگل‌مپ یا نشان: روی نقطه کلیک کنید و مختصات را کپی کنید' },
  { key: 'map_lng', label: 'طول جغرافیایی (Longitude)', tab: 'contact', type: 'string', default: '51.3380', ltr: true },

  /* ── socials ── */
  ...SOCIALS.map(
    (s): ContentField => ({ key: `social_${s.key}`, label: s.label, tab: 'social', type: 'url', default: '', ltr: true, hint: s.placeholder }),
  ),
];
