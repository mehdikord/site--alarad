import fs from 'node:fs';
import path from 'node:path';
import { prisma, log } from './client';
import { ensureFolder, importAsset } from './media';

type ManifestEntry = { w: number; h: number; blur: string };
const PUBLIC_DIR = path.join(process.cwd(), 'public');
const manifest = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'images', 'manifest.json'), 'utf8')) as Record<string, ManifestEntry>;

const CATEGORIES = [
  { slug: 'buying-guide', name: 'راهنمای خرید', description: 'انتخاب سایز، جنس و رنگ مناسب پیش از خرید.' },
  { slug: 'care', name: 'نگهداری و مراقبت', description: 'شست‌وشو و نگهداری تا پوشاک زیره و اکسسوری دیرتر کهنه شوند.' },
];

const POSTS = [
  {
    slug: 'tights-size-guide',
    category: 'buying-guide',
    cover: 'editorial-tights',
    featured: true,
    title: 'راهنمای انتخاب سایز جوراب‌شلواری؛ از قد تا وزن',
    excerpt: 'جوراب‌شلواری اندازه یعنی نه کش‌آمدن در زانو، نه چین‌خوردن در مچ. در این راهنما یاد می‌گیرید با دو عدد ساده، سایز درست را انتخاب کنید.',
    content: `
<p>جوراب‌شلواری مناسب، نه در کمر فشار می‌آورد و نه در مچ جمع می‌شود. بیشتر مشکلات از انتخاب سایز بر اساس «حدس» شروع می‌شود؛ در حالی که دو عدد ساده — <strong>قد و وزن</strong> — تقریباً همیشه کافی است.</p>
<h2>جدول سایز الارادشاپ</h2>
<table class="rich-table"><tbody>
<tr><th><p>سایز</p></th><th><p>قد (سانتی‌متر)</p></th><th><p>وزن (کیلوگرم)</p></th></tr>
<tr><td><p>S</p></td><td><p>۱۵۰ تا ۱۶۰</p></td><td><p>۴۵ تا ۵۵</p></td></tr>
<tr><td><p>M</p></td><td><p>۱۶۰ تا ۱۷۰</p></td><td><p>۵۵ تا ۶۸</p></td></tr>
<tr><td><p>L</p></td><td><p>۱۷۰ تا ۱۸۰</p></td><td><p>۶۸ تا ۸۰</p></td></tr>
</tbody></table>
<h2>بین دو سایز هستید؟</h2>
<p>اگر قدتان در یک سایز و وزنتان در سایز بعدی است، <strong>سایز بزرگ‌تر</strong> را انتخاب کنید. الیاف کشباف الارادشاپ پس از شست‌وشو جمع نمی‌شوند، پس سایز بزرگ‌تر شل نخواهد بود.</p>
<h3>نکتهٔ پوشیدن</h3>
<ul><li><p>پیش از پوشیدن، انگشترها را دربیاورید.</p></li><li><p>هر پا را تا پاشنه جمع کنید و آرام بالا بکشید.</p></li><li><p>در انتها کمر را صاف کنید تا درز پشت، صاف بنشیند.</p></li></ul>
<p>هنوز مطمئن نیستید؟ <a href="/help#sizes">راهنمای کامل سایزبندی</a> را ببینید یا با پشتیبانی تماس بگیرید.</p>`,
  },
  {
    slug: 'natural-fibre-care',
    category: 'care',
    cover: 'story-folded',
    featured: false,
    title: 'پنبه و مودال را چطور بشوییم تا نرم بمانند؟',
    excerpt: 'آب خیلی داغ و خشک‌کن، بزرگ‌ترین دشمن الیاف طبیعی‌اند. با این چند عادت ساده، لباس زیر و جوراب‌ها ماه‌ها مثل روز اول می‌مانند.',
    content: `
<p>الیاف طبیعی مثل پنبه و مودال، نفس می‌کشند و روی پوست لطیف‌اند؛ اما در برابر حرارت زیاد حساس‌اند. خبر خوب این است که مراقبت از آن‌ها پیچیده نیست.</p>
<h2>سه قانون طلایی</h2>
<ol><li><p><strong>آب سرد یا ولرم</strong> (حداکثر ۳۰ درجه) — رنگ و کشسانی حفظ می‌شود.</p></li><li><p><strong>کیسهٔ توری لباسشویی</strong> — از کش‌آمدن و گره‌خوردن جلوگیری می‌کند.</p></li><li><p><strong>خشک‌کردن روی بند و در سایه</strong> — آفتاب مستقیم رنگ را کم‌رنگ می‌کند.</p></li></ol>
<blockquote><p>هرگز از سفیدکننده استفاده نکنید؛ حتی روی رنگ کرم.</p></blockquote>
<h2>اتو لازم است؟</h2>
<p>تقریباً هیچ‌وقت. اگر لازم شد، اتو را روی دمای پایین بگذارید و از پشت پارچه اتو کنید.</p>`,
  },
  {
    slug: 'silk-scrunchie-hair',
    category: 'care',
    cover: 'editorial-hair',
    featured: false,
    title: 'چرا اسکرانچی ابریشمی مو را نمی‌شکند؟',
    excerpt: 'کش‌های معمولی با هر بار بستن، اصطکاک و فشار نقطه‌ای ایجاد می‌کنند. ابریشم سطحی لغزنده دارد و فشار را روی سطح بیشتری پخش می‌کند.',
    content: `
<p>اگر بعد از باز کردن موها، رد کش یا موهای شکسته می‌بینید، احتمالاً مشکل از خود کش است. کش‌های لاستیکی نازک فشار را در یک نقطه متمرکز می‌کنند.</p>
<h2>تفاوت ابریشم</h2>
<p>سطح صاف ابریشم اصطکاک را کم می‌کند و پهنای اسکرانچی، فشار را روی سطح بیشتری پخش می‌کند. نتیجه: <em>موی کمتر شکسته و رد کمتر</em>.</p>
<h3>برای خواب</h3>
<p>موها را شل و بالای سر ببندید تا هنگام خواب زیر بدن فشرده نشوند. اسکرانچی‌های الارادشاپ را می‌توانید با دست و آب ولرم بشویید.</p>`,
  },
];

/** BlogSeeder — demo categories and posts (covers uploaded to object storage under blog/) */
export async function blogSeeder() {
  const folderId = await ensureFolder('blog');
  const admin = await prisma.admin.findFirst({ orderBy: { id: 'asc' }, select: { id: true } });

  const catId = new Map<string, bigint>();
  for (const [i, c] of CATEGORIES.entries()) {
    const row = await prisma.postCategory.upsert({ where: { slug: c.slug }, update: {}, create: { ...c, sortOrder: i + 1 } });
    catId.set(c.slug, row.id);
  }

  let created = 0;
  for (const [i, p] of POSTS.entries()) {
    if (await prisma.post.findUnique({ where: { slug: p.slug }, select: { id: true } })) continue;
    const entry = manifest[p.cover];
    const cover = entry
      ? await importAsset(path.join(PUBLIC_DIR, 'images', `${p.cover}.webp`), `blog/${p.cover}.webp`, { folderId, width: entry.w, height: entry.h, blur: entry.blur, alt: p.title })
      : null;
    const content = p.content.trim().replace(/\n/g, '');
    const words = content.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    await prisma.post.create({
      data: {
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt,
        content,
        status: 'published',
        isFeatured: p.featured,
        postCategoryId: catId.get(p.category) ?? null,
        adminId: admin?.id ?? null,
        coverId: cover?.id ?? null,
        readingTime: Math.max(1, Math.round(words / 200)),
        publishedAt: new Date(Date.now() - (i + 1) * 5 * 86_400_000),
      },
    });
    created++;
  }
  log('BlogSeeder', `${CATEGORIES.length} categories, ${created} new posts`);
}
