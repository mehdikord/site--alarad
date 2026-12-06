import { getAdmin } from '@/lib/auth/admin';
import { db } from '@/lib/db';
import { formatJalaliInstant, jalaliOf } from '@/lib/jalali';

const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;

export async function GET() {
  const admin = await getAdmin();
  if (!admin) return Response.json({ ok: false, message: 'دسترسی غیرمجاز' }, { status: 401 });
  const rows = await db.newsletterSubscriber.findMany({ orderBy: { createdAt: 'desc' } });
  // Jalali (Iran time) for people, ISO-8601 UTC for machines
  const lines = [
    'contact,status,subscribed_at_jalali,subscribed_at',
    ...rows.map((r) =>
      [cell(r.contact), r.isActive ? 'active' : 'inactive', cell(formatJalaliInstant(r.createdAt, { numeric: true, time: true })), r.createdAt.toISOString()].join(','),
    ),
  ];
  const today = jalaliOf(new Date());
  // BOM so Excel opens UTF-8 correctly
  return new Response('﻿' + lines.join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="newsletter-${today.jy}-${String(today.jm).padStart(2, '0')}-${String(today.jd).padStart(2, '0')}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
