import { db } from '@/lib/db';
import { bad, json } from '@/lib/http';
import { getUser } from '@/lib/auth/user';
import { mediaUrl } from '@/lib/media/types';
import type { CartItem } from '@/lib/types';
import { num } from '@/lib/format';

/**
 * "Buy again": returns cart lines for the items of a past order that are still
 * on sale and in stock (current price, quantity capped by stock). The client adds them to its cart.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const user = await getUser();
  if (!user) return bad('ابتدا وارد حساب شوید.', 401);
  const code = decodeURIComponent((await params).code);
  const order = await db.order.findFirst({
    where: { code, userId: user.id },
    include: {
      items: {
        orderBy: { id: 'asc' },
        include: {
          variant: {
            include: {
              color: true,
              size: true,
              product: { include: { images: { take: 1, orderBy: { sortOrder: 'asc' }, include: { media: true } } } },
            },
          },
        },
      },
    },
  });
  if (!order) return bad('سفارش پیدا نشد.', 404);

  const lines: Omit<CartItem, 'key'>[] = [];
  let unavailable = 0;
  for (const item of order.items) {
    const v = item.variant;
    if (!v || !v.isActive || v.stock <= 0 || v.product.status !== 'active') {
      unavailable++;
      continue;
    }
    lines.push({
      productId: String(v.productId),
      variantId: String(v.id),
      slug: v.product.slug,
      name: v.product.name,
      color: v.color?.key ?? '',
      colorName: v.color?.name ?? 'تک‌رنگ',
      colorHex: v.color?.hex ?? '',
      size: v.size?.key ?? '',
      sizeLabel: v.size?.label ?? 'یک اندازه',
      price: v.price ?? v.product.price,
      qty: Math.min(item.quantity, v.stock),
      maxStock: v.stock,
      image: item.imageUrl ?? (v.product.images[0] ? mediaUrl(v.product.images[0].media.path) : '/images/hero.webp'),
    });
  }

  if (!lines.length) return bad('کالاهای این سفارش در حال حاضر موجود نیستند.', 409);
  return json({
    ok: true,
    lines,
    unavailable,
    message: unavailable ? `${num(lines.length)} کالا به سبد اضافه شد؛ ${num(unavailable)} کالا ناموجود است.` : 'کالاهای این سفارش به سبد خرید اضافه شد.',
  });
}
