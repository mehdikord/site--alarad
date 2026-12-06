'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/admin';
import { db } from '@/lib/db';
import { fail, ok, type ActionState } from '@/lib/admin/action';
import { toLatinDigits } from '@/lib/format';
import { htmlToText, sanitizeRichText } from '@/lib/content/sanitize';
import { CONTENT_FIELDS, type ContentField } from '@/lib/site-content-shared';

const MAX: Record<ContentField['type'], number> = { string: 500, url: 500, image: 500, text: 5000, html: 200_000 };
const RANGE: Record<string, [number, number]> = { map_lat: [-90, 90], map_lng: [-180, 180] };

const isHttpUrl = (v: string) => {
  if (!/^https?:\/\/\S+$/i.test(v)) return false;
  try {
    new URL(v);
    return true;
  } catch {
    return false;
  }
};

/** Saves every field of /admins/content into the key-value `settings` table. */
export async function saveContentAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const errors: Record<string, string> = {};
  const updates: { field: ContentField; value: string }[] = [];

  for (const f of CONTENT_FIELDS) {
    if (!fd.has(f.key)) continue;
    // browsers submit textarea line breaks as CRLF
    let value = String(fd.get(f.key) ?? '').replace(/\r\n?/g, '\n').trim();

    if (value.length > MAX[f.type]) {
      errors[f.key] = 'متن بیش از حد طولانی است.';
      continue;
    }

    if (f.key in RANGE) {
      value = toLatinDigits(value).replace(/[٫,]/g, '.').replace(/\s/g, '');
      if (value !== '') {
        const n = Number(value);
        const [min, max] = RANGE[f.key];
        if (!Number.isFinite(n) || n < min || n > max) {
          errors[f.key] = `عددی بین ${new Intl.NumberFormat('fa-IR').format(min)} و ${new Intl.NumberFormat('fa-IR').format(max)} وارد کنید.`;
          continue;
        }
        value = String(n);
      }
    } else if (f.type === 'url') {
      if (value && !isHttpUrl(value)) {
        errors[f.key] = 'نشانی باید با http:// یا https:// شروع شود.';
        continue;
      }
    } else if (f.type === 'image') {
      if (value && !(isHttpUrl(value) || /^\/(?!\/)\S+$/.test(value))) {
        errors[f.key] = 'تصویر را از رسانه انتخاب کنید یا نشانی معتبر وارد کنید.';
        continue;
      }
    } else if (f.type === 'html') {
      value = sanitizeRichText(value);
    } else if (f.key === 'store_email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      errors[f.key] = 'ایمیل معتبر وارد کنید.';
      continue;
    } else if (f.key === 'contact_postal_code') {
      value = toLatinDigits(value).replace(/[\s-]/g, '');
      if (value && !/^\d{10}$/.test(value)) {
        errors[f.key] = 'کد پستی ۱۰ رقمی است.';
        continue;
      }
    }

    updates.push({ field: f, value });
  }

  if (Object.keys(errors).length) return fail('برخی مقادیر نامعتبرند.', errors);

  // write only what changed — keeps `updatedAt` meaningful («آخرین به‌روزرسانی» on /terms)
  // and lets untouched fields keep following the built-in defaults
  const rows = await db.setting.findMany({ where: { key: { in: updates.map((u) => u.field.key) } }, select: { key: true, value: true } });
  const stored = new Map(rows.map((r) => [r.key, r.value ?? '']));
  const changed = updates.filter(({ field, value }) => {
    const current = stored.get(field.key);
    if (current !== undefined) return current !== value;
    if (field.type === 'html') return htmlToText(value) !== htmlToText(field.default);
    return value !== field.default;
  });
  if (!changed.length) return ok('تغییری برای ذخیره وجود نداشت.');

  await db.$transaction(
    changed.map(({ field, value }) =>
      db.setting.upsert({
        where: { key: field.key },
        update: { value },
        create: {
          key: field.key,
          value,
          type: field.type === 'html' || field.type === 'text' ? 'text' : 'string',
          group: 'content',
          label: field.label,
        },
      }),
    ),
  );

  for (const p of ['/about', '/contact', '/terms', '/admins/content']) revalidatePath(p);
  return ok('محتوای سایت ذخیره شد.');
}
