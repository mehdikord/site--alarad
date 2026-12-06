import 'server-only';
import { cache } from 'react';
import type { OrderStatus, Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { mediaUrl } from '@/lib/media/types';
import { getSettings } from '@/lib/settings';
import { expireStaleOrders } from '@/lib/services/orders';
import { orderViewInclude, toOrderView } from '@/lib/services/order-view';

/**
 * Read models for the customer panel (/users/*).
 * Every query is scoped by userId — never by anything the client sends.
 */

const ACTIVE_STATUSES: OrderStatus[] = ['processing', 'shipped'];

const firstImage = {
  images: { take: 1, orderBy: { sortOrder: 'asc' }, include: { media: true } },
} satisfies Prisma.ProductInclude;

const imageOf = (p: { images: { media: { path: string } }[] }) => (p.images[0] ? mediaUrl(p.images[0].media.path) : null);

/** products from delivered orders that the customer hasn't reviewed yet */
async function reviewableRows(userId: bigint, take?: number) {
  const reviewed = await db.review.findMany({ where: { userId }, select: { productId: true }, distinct: ['productId'] });
  const items = await db.orderItem.findMany({
    where: {
      order: { userId, status: 'delivered' },
      productId: { not: null, notIn: reviewed.map((r) => r.productId) },
      product: { status: 'active' },
    },
    include: { product: { include: firstImage }, order: { select: { code: true, deliveredAt: true, createdAt: true } } },
    orderBy: { createdAt: 'desc' },
  });
  const seen = new Set<string>();
  const out: {
    productId: number;
    slug: string;
    name: string;
    image: string | null;
    variant: string;
    orderCode: string;
    deliveredAt: string;
  }[] = [];
  for (const i of items) {
    if (!i.product || seen.has(String(i.productId))) continue;
    seen.add(String(i.productId));
    out.push({
      productId: Number(i.productId),
      slug: i.product.slug,
      name: i.product.name,
      image: i.imageUrl ?? imageOf(i.product),
      variant: [i.colorName, i.sizeLabel].filter(Boolean).join('، '),
      orderCode: i.order.code,
      deliveredAt: (i.order.deliveredAt ?? i.order.createdAt).toISOString(),
    });
    if (take && out.length >= take) break;
  }
  return out;
}

export type ReviewablePurchase = Awaited<ReturnType<typeof reviewableRows>>[number];

/** badge counts for the panel navigation — cached per request */
export const accountCounts = cache(async (userId: bigint) => {
  const reviewed = await db.review.findMany({ where: { userId }, select: { productId: true }, distinct: ['productId'] });
  const [activeOrders, unpaidOrders, wishlist, addresses, reviews, reviewable] = await Promise.all([
    db.order.count({ where: { userId, status: { in: ACTIVE_STATUSES } } }),
    db.order.count({ where: { userId, status: 'pending', paymentStatus: { not: 'paid' }, paymentMethod: 'online' } }),
    db.wishlist.count({ where: { userId, product: { status: 'active' } } }),
    db.address.count({ where: { userId } }),
    db.review.count({ where: { userId } }),
    db.orderItem.findMany({
      where: {
        order: { userId, status: 'delivered' },
        productId: { not: null, notIn: reviewed.map((r) => r.productId) },
        product: { status: 'active' },
      },
      select: { productId: true },
      distinct: ['productId'],
    }),
  ]);
  return { activeOrders, unpaidOrders, wishlist, addresses, reviews, awaitingReview: reviewable.length };
});

export type AccountCounts = Awaited<ReturnType<typeof accountCounts>>;

/** dashboard overview */
export async function accountOverview(userId: bigint) {
  await expireStaleOrders((await getSettings()).paymentTimeoutMinutes).catch(() => 0);
  const [totals, orderCount, deliveredCount, active, recent, wishlist, reviewable] = await Promise.all([
    db.order.aggregate({ where: { userId, paymentStatus: 'paid' }, _sum: { total: true, discount: true, itemCount: true } }),
    db.order.count({ where: { userId } }),
    db.order.count({ where: { userId, status: 'delivered' } }),
    // the order the customer most likely cares about: shipped first, then being prepared, then awaiting payment
    db.order.findFirst({
      where: {
        userId,
        OR: [{ status: { in: ACTIVE_STATUSES } }, { status: 'pending', paymentStatus: { not: 'paid' }, paymentMethod: 'online' }],
      },
      include: orderViewInclude,
      orderBy: [{ status: 'desc' }, { createdAt: 'desc' }],
    }),
    db.order.findMany({ where: { userId }, include: orderViewInclude, orderBy: { createdAt: 'desc' }, take: 4 }),
    userWishlist(userId, 6),
    reviewableRows(userId, 3),
  ]);
  return {
    stats: {
      orders: orderCount,
      delivered: deliveredCount,
      spent: totals._sum.total ?? 0,
      saved: totals._sum.discount ?? 0,
      items: totals._sum.itemCount ?? 0,
    },
    activeOrder: active ? toOrderView(active) : null,
    recentOrders: recent.map(toOrderView),
    wishlist,
    reviewable,
  };
}

/** full order history */
export async function userOrders(userId: bigint) {
  await expireStaleOrders((await getSettings()).paymentTimeoutMinutes).catch(() => 0);
  const rows = await db.order.findMany({ where: { userId }, include: orderViewInclude, orderBy: { createdAt: 'desc' }, take: 200 });
  return rows.map(toOrderView);
}

/** invoices = paid orders */
export async function userInvoices(userId: bigint) {
  const rows = await db.order.findMany({
    where: { userId, paymentStatus: { in: ['paid', 'refunded'] } },
    include: { payments: { where: { status: 'paid' }, orderBy: { paidAt: 'desc' }, take: 1 } },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  return rows.map((o) => ({
    code: o.code,
    createdAt: o.createdAt.toISOString(),
    paidAt: (o.paidAt ?? o.payments[0]?.paidAt ?? o.createdAt).toISOString(),
    total: o.total,
    tax: o.tax,
    itemCount: o.itemCount,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    refId: o.payments[0]?.refId ?? null,
  }));
}

export type InvoiceRow = Awaited<ReturnType<typeof userInvoices>>[number];

/** the invoice sheet of one paid order */
export async function userInvoice(userId: bigint, code: string) {
  const o = await db.order.findFirst({
    where: { code, userId, paymentStatus: { in: ['paid', 'refunded'] } },
    include: { items: { orderBy: { id: 'asc' } }, province: true, city: true, payments: { where: { status: 'paid' }, take: 1 } },
  });
  if (!o) return null;
  return {
    code: o.code,
    createdAt: o.createdAt.toISOString(),
    paidAt: (o.paidAt ?? o.payments[0]?.paidAt ?? null)?.toISOString() ?? null,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    refId: o.payments[0]?.refId ?? null,
    cardPan: o.payments[0]?.cardPan ?? null,
    receiver: {
      name: o.receiverName,
      phone: o.receiverPhone,
      address: `${o.province.name}، ${o.city.name}، ${o.address}${o.unit ? `، ${o.unit}` : ''}`,
      postalCode: o.postalCode,
    },
    shippingTitle: o.shippingTitle,
    items: o.items.map((i) => ({
      id: Number(i.id),
      name: i.productName,
      variant: [i.colorName, i.sizeLabel && `سایز ${i.sizeLabel}`].filter(Boolean).join('، '),
      sku: i.sku,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      total: i.total,
    })),
    totals: { subtotal: o.subtotal, discount: o.discount, shipping: o.shippingCost, tax: o.tax, total: o.total },
    couponCode: o.couponCode,
  };
}

export type InvoiceView = NonNullable<Awaited<ReturnType<typeof userInvoice>>>;

/** favourites */
export async function userWishlist(userId: bigint, take?: number) {
  const rows = await db.wishlist.findMany({
    where: { userId, product: { status: 'active' } },
    include: {
      product: {
        include: { ...firstImage, variants: { where: { isActive: true }, select: { stock: true } }, category: { select: { name: true } } },
      },
    },
    orderBy: { createdAt: 'desc' },
    take,
  });
  return rows.map((w) => ({
    productId: Number(w.productId),
    slug: w.product.slug,
    name: w.product.name,
    category: w.product.category.name,
    price: w.product.price,
    compareAtPrice: w.product.compareAtPrice,
    image: imageOf(w.product),
    rating: Number(w.product.rating),
    inStock: w.product.variants.some((v) => v.stock > 0),
    addedAt: w.createdAt.toISOString(),
  }));
}

export type WishlistItem = Awaited<ReturnType<typeof userWishlist>>[number];

/** reviews written by the customer + purchases waiting for a review */
export async function userReviews(userId: bigint) {
  const [rows, reviewable] = await Promise.all([
    db.review.findMany({
      where: { userId },
      include: { product: { include: firstImage } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
    reviewableRows(userId),
  ]);
  return {
    reviews: rows.map((r) => ({
      id: Number(r.id),
      product: { id: Number(r.productId), slug: r.product.slug, name: r.product.name, image: imageOf(r.product), active: r.product.status === 'active' },
      rating: r.rating,
      body: r.body,
      status: r.status,
      isVerifiedBuyer: r.isVerifiedBuyer,
      adminReply: r.adminReply,
      createdAt: r.createdAt.toISOString(),
    })),
    reviewable,
  };
}

export type UserReview = Awaited<ReturnType<typeof userReviews>>['reviews'][number];
