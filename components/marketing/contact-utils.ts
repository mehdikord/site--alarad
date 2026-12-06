/** Pure helpers shared by the contact page and the admin content editor (client-safe). */

const fix = (n: number) => Number(n.toFixed(6));

/** OpenStreetMap embed centred on the point; `d` ≈ half-height of the view in degrees (0.004 ≈ zoom 16). */
export function osmEmbedUrl(lat: number, lng: number, d = 0.004, marker = true) {
  const dx = d * 1.6;
  const bbox = [fix(lng - dx), fix(lat - d), fix(lng + dx), fix(lat + d)].join(',');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik${marker ? `&marker=${fix(lat)},${fix(lng)}` : ''}`;
}

export const routeLinks = (lat: number, lng: number) => [
  { key: 'google', label: 'گوگل‌مپ', href: `https://www.google.com/maps/dir/?api=1&destination=${fix(lat)},${fix(lng)}` },
  { key: 'neshan', label: 'نشان', href: `https://neshan.org/maps/@${fix(lat)},${fix(lng)},16z,0p` },
  { key: 'balad', label: 'بلد', href: `https://balad.ir/location?latitude=${fix(lat)}&longitude=${fix(lng)}&zoom=16.5` },
];

const FA = '۰۱۲۳۴۵۶۷۸۹';
const AR = '٠١٢٣٤٥٦٧٨٩';
export const latin = (s: string) =>
  s.replace(/[۰-۹٠-٩]/g, (c) => String(FA.indexOf(c) >= 0 ? FA.indexOf(c) : AR.indexOf(c)));
export const persian = (s: string) => s.replace(/\d/g, (d) => FA[+d]);

/** "۰۲۱-۹۱۰۰ ۱۲۳۴" → "tel:02191001234" (keeps a leading +) */
export const telHref = (raw: string) => {
  const t = latin(raw).trim();
  return `tel:${t.startsWith('+') ? '+' : ''}${t.replace(/\D/g, '')}`;
};

/**
 * Reads coordinates out of pasted text: "35.7, 51.33", "35.7 51.33",
 * or a Google Maps link (…/@35.7,51.33,17z or ?q=35.7,51.33).
 */
export function parseLatLng(raw: string): { lat: number; lng: number } | null {
  const s = latin(raw).replace(/٫/g, '.').replace(/،/g, ',');
  const m = s.match(/@(-?\d{1,3}\.\d+),\s*(-?\d{1,3}\.\d+)/) ?? s.match(/(-?\d{1,3}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

/** "https://instagram.com/alarad.shop/" → "@alarad.shop"; other links → host + path, shortened */
export function socialHandle(url: string) {
  try {
    const u = new URL(url);
    const seg = u.pathname.split('/').filter(Boolean);
    const host = u.hostname.replace(/^www\./, '');
    if (seg.length === 1 && !/^\+?\d+$/.test(seg[0])) return `@${decodeURIComponent(seg[0])}`;
    if (host === 'wa.me' && seg[0]) return persian(seg[0]);
    return `${host}${seg.length ? `/${seg.join('/')}` : ''}`.slice(0, 32);
  } catch {
    return url;
  }
}
