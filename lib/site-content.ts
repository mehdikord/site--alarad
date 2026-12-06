import 'server-only';
import { cache } from 'react';
import { db } from '@/lib/db';
import { sanitizeRichText } from '@/lib/content/sanitize';
import { CONTENT_FIELDS, SOCIALS, type SiteContent } from '@/lib/site-content-shared';

export { CONTENT_FIELDS, SOCIALS, type SiteContent };

const DEFAULTS: Record<string, string> = Object.fromEntries(CONTENT_FIELDS.map((f) => [f.key, f.default]));

/** "a | b" per line → [{a, b}] (blank lines and lines without content dropped) */
function pairs(raw: string): [string, string][] {
  return raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [a, ...rest] = l.split('|');
      return [a.trim(), rest.join('|').trim()] as [string, string];
    })
    .filter(([a, b]) => a || b);
}

/** raw key → value map (DB value, else default) */
export const getContentValues = cache(async (): Promise<Record<string, string>> => {
  const keys = CONTENT_FIELDS.map((f) => f.key);
  const rows = await db.setting.findMany({ where: { key: { in: keys } } });
  const out: Record<string, string> = { ...DEFAULTS };
  for (const r of rows) if (r.value !== null) out[r.key] = r.value;
  return out;
});

/** Editable storefront content (about, terms, contact, socials), managed in /admins/content. */
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  const v = await getContentValues();
  const termsRow = await db.setting.findUnique({ where: { key: 'terms_body' }, select: { updatedAt: true } });
  const lat = Number(v.map_lat);
  const lng = Number(v.map_lng);

  const phones = pairs(v.contact_phones).map(([label, number]) => (number ? { label, number } : { label: '', number: label }));
  if (v.store_phone && !phones.some((p) => p.number === v.store_phone)) phones.unshift({ label: 'تلفن فروشگاه', number: v.store_phone });

  return {
    about: {
      eyebrow: v.about_eyebrow,
      title: v.about_title,
      intro: v.about_intro,
      body: sanitizeRichText(v.about_body),
      image: v.about_image || '/images/editorial-tights.webp',
      stats: pairs(v.about_stats).map(([value, label]) => ({ value, label })),
      values: pairs(v.about_values).map(([title, body]) => ({ title, body })),
      quote: v.about_quote,
    },
    terms: {
      intro: v.terms_intro,
      body: sanitizeRichText(v.terms_body),
      updatedAt: termsRow?.updatedAt?.toISOString() ?? null,
    },
    contact: {
      intro: v.contact_intro,
      phones,
      email: v.store_email,
      hours: v.support_hours,
      address: v.store_address,
      postalCode: v.contact_postal_code,
      lat: Number.isFinite(lat) && lat !== 0 ? lat : 35.6997,
      lng: Number.isFinite(lng) && lng !== 0 ? lng : 51.338,
    },
    socials: SOCIALS.map((s) => ({ ...s, url: (v[`social_${s.key}`] ?? '').trim() })).filter((s) => s.url),
  };
});
