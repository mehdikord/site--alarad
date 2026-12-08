'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { BookOpenText, ExternalLink, ImagePlus, MapPin, RefreshCw, ScrollText, Share2, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Panel } from '@/components/admin/ui';
import { ActionForm, FieldShell, SubmitButton, TextArea, TextField, adminBtn, adminInput, useFieldError, type Action } from '@/components/admin/form';
import { RichEditor } from '@/components/admin/editor/rich-editor';
import { MediaPicker } from '@/components/admin/media/media-picker';
import { CONTENT_FIELDS, type ContentField, type ContentTab } from '@/lib/site-content-shared';
import { osmEmbedUrl, parseLatLng, routeLinks } from '@/components/marketing/contact-utils';

const TABS: { id: ContentTab; label: string; icon: React.ElementType; page: string }[] = [
  { id: 'about', label: 'درباره ما', icon: BookOpenText, page: '/about' },
  { id: 'terms', label: 'قوانین و مقررات', icon: ScrollText, page: '/terms' },
  { id: 'contact', label: 'تماس و نقشه', icon: MapPin, page: '/contact' },
  { id: 'social', label: 'شبکه‌های اجتماعی', icon: Share2, page: '/contact' },
];

type Section = { title: string; description?: string; keys: string[]; map?: boolean };

const SECTIONS: Record<ContentTab, Section[]> = {
  about: [
    { title: 'سربرگ صفحه', description: 'برچسب، عنوان بزرگ، معرفی کوتاه و تصویر اصلی بالای صفحه.', keys: ['about_eyebrow', 'about_title', 'about_intro', 'about_image'] },
    { title: 'آمار، ارزش‌ها و جملهٔ برجسته', description: 'هر مورد در یک خط؛ عنوان و توضیح را با «|» جدا کنید.', keys: ['about_stats', 'about_values', 'about_quote'] },
    { title: 'متن کامل', description: 'داستان فروشگاه؛ از تیتر، فهرست، نقل‌قول و تصویر استفاده کنید.', keys: ['about_body'] },
  ],
  terms: [
    { title: 'مقدمه', keys: ['terms_intro'] },
    {
      title: 'متن قوانین',
      description: 'هر «تیتر ۲» یک بخش در فهرست مطالب صفحه می‌شود. تاریخ «آخرین به‌روزرسانی» با ذخیرهٔ تغییر این متن به‌روز می‌شود.',
      keys: ['terms_body'],
    },
  ],
  contact: [
    { title: 'راه‌های ارتباط', description: 'خانه‌های خالی در سایت نمایش داده نمی‌شوند.', keys: ['contact_intro', 'store_phone', 'contact_phones', 'store_email', 'support_hours'] },
    { title: 'نشانی و نقشه', description: 'نقطهٔ فروشگاه روی نقشهٔ صفحهٔ «تماس با ما».', keys: ['store_address', 'contact_postal_code', 'map_lat', 'map_lng'], map: true },
  ],
  social: [{ title: 'شبکه‌های اجتماعی', description: 'فقط شبکه‌هایی که نشانی دارند در سایت نمایش داده می‌شوند.', keys: CONTENT_FIELDS.filter((f) => f.tab === 'social').map((f) => f.key) }],
};

// fields not placed in a section above still get rendered (future-proof)
for (const t of TABS) {
  const placed = new Set(SECTIONS[t.id].flatMap((s) => s.keys));
  const rest = CONTENT_FIELDS.filter((f) => f.tab === t.id && !placed.has(f.key)).map((f) => f.key);
  if (rest.length) SECTIONS[t.id].push({ title: 'سایر موارد', keys: rest });
}

const FIELD = Object.fromEntries(CONTENT_FIELDS.map((f) => [f.key, f])) as Record<string, ContentField>;
const TAB_OF = Object.fromEntries(CONTENT_FIELDS.map((f) => [f.key, f.tab])) as Record<string, ContentTab>;

export function ContentForm({ action, values, initialTab = 'about' }: { action: Action; values: Record<string, string>; initialTab?: ContentTab }) {
  const [tab, setTab] = React.useState<ContentTab>(initialTab);
  const [errKeys, setErrKeys] = React.useState<Set<string>>(new Set());
  const [lat, setLat] = React.useState(values.map_lat ?? '');
  const [lng, setLng] = React.useState(values.map_lng ?? '');

  const report = React.useCallback((key: string, has: boolean) => {
    setErrKeys((prev) => {
      if (prev.has(key) === has) return prev;
      const next = new Set(prev);
      if (has) next.add(key);
      else next.delete(key);
      return next;
    });
  }, []);

  const errTabs = new Set([...errKeys].map((k) => TAB_OF[k]));
  // after a failed save, jump to the first tab that has a problem
  React.useEffect(() => {
    if (!errTabs.size || errTabs.has(tab)) return;
    const first = TABS.find((t) => errTabs.has(t.id));
    if (first) setTab(first.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errKeys]);

  const choose = (t: ContentTab) => {
    setTab(t);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', t);
    window.history.replaceState(null, '', url);
  };

  const current = TABS.find((t) => t.id === tab)!;

  return (
    <ActionForm action={action} keepOpen className="space-y-4 pb-2">
      {CONTENT_FIELDS.map((f) => (
        <ErrorWatch key={f.key} name={f.key} report={report} />
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="بخش‌های محتوا" data-tour="content-tabs" className="no-scrollbar -mx-1 flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-line-soft bg-white p-1">
          {TABS.map((t) => {
            const active = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={active}
                aria-controls={`panel-${t.id}`}
                data-tour={`content-tab-${t.id}`}
                onClick={() => choose(t.id)}
                className={cn(
                  'relative flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-[0.75rem] font-medium transition-colors',
                  active ? 'text-cream-50' : 'text-ink-500 hover:text-ink-900',
                )}
              >
                {active && <motion.span layoutId="content-tab" className="absolute inset-0 rounded-xl bg-ink-900" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                <t.icon className="relative size-3.5" strokeWidth={1.8} />
                <span className="relative">{t.label}</span>
                {errTabs.has(t.id) && <span className="relative size-1.5 rounded-full bg-blush-500" aria-label="دارای خطا" />}
              </button>
            );
          })}
        </div>
        <a href={current.page} target="_blank" rel="noreferrer" data-tour="content-view-page" className="inline-flex items-center gap-1 text-[0.6875rem] text-sage-700 hover:underline">
          مشاهدهٔ صفحه در سایت
          <ExternalLink className="size-3" />
        </a>
      </div>

      {TABS.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={t.id !== tab} className="space-y-4">
          {SECTIONS[t.id].map((s, si) => (
            <Panel key={s.title} tour={`content-${t.id}-${si}`} title={s.title} description={s.description}>
              <div className="grid gap-4 sm:grid-cols-2">
                {s.keys.map((k) => {
                  const f = FIELD[k];
                  if (!f) return null;
                  if (k === 'map_lat' || k === 'map_lng') {
                    const isLat = k === 'map_lat';
                    return (
                      <TextField
                        key={k}
                        name={k}
                        label={f.label}
                        ltr
                        inputMode="decimal"
                        value={isLat ? lat : lng}
                        onChange={(e) => (isLat ? setLat : setLng)(e.target.value)}
                        onPaste={(e) => {
                          const p = parseLatLng(e.clipboardData.getData('text'));
                          if (!p) return;
                          e.preventDefault();
                          setLat(String(p.lat));
                          setLng(String(p.lng));
                        }}
                        hint={isLat ? 'می‌توانید «عرض، طول» یا لینک گوگل‌مپ را یک‌جا در یکی از این دو خانه بچسبانید.' : f.hint}
                      />
                    );
                  }
                  return <ContentInput key={k} field={f} value={values[k] ?? f.default} />;
                })}
                {s.map && <MapPreview lat={lat} lng={lng} />}
              </div>
            </Panel>
          ))}
        </div>
      ))}

      <div data-tour="content-save" className="sticky bottom-0 z-10 -mx-1 flex items-center justify-between gap-3 border-t border-line-soft bg-cream-100/95 px-1 py-3 backdrop-blur">
        <p className="text-[0.6875rem] text-ink-400">همهٔ بخش‌ها با هم ذخیره می‌شوند.</p>
        <SubmitButton>ذخیرهٔ محتوا</SubmitButton>
      </div>
    </ActionForm>
  );
}

function ErrorWatch({ name, report }: { name: string; report: (k: string, has: boolean) => void }) {
  const err = useFieldError(name);
  React.useEffect(() => report(name, !!err), [err, name, report]);
  return null;
}

function ContentInput({ field: f, value }: { field: ContentField; value: string }) {
  const span = f.wide || f.type === 'html' || f.type === 'image' ? 'sm:col-span-2' : undefined;
  switch (f.type) {
    case 'html':
      return <HtmlInput field={f} value={value} className={span} />;
    case 'image':
      return <ImageInput field={f} value={value} className={span} />;
    case 'text': {
      const rows = Math.min(8, Math.max(3, value.split('\n').length + 1));
      return <TextArea name={f.key} label={f.label} hint={f.hint} defaultValue={value} rows={rows} className={span} dir={f.ltr ? 'ltr' : undefined} />;
    }
    default:
      return (
        <TextField
          name={f.key}
          label={f.label}
          defaultValue={value}
          ltr={f.ltr || f.type === 'url'}
          type={f.type === 'url' ? 'url' : f.key === 'store_email' ? 'email' : 'text'}
          inputMode={f.key === 'store_phone' || f.key === 'contact_postal_code' ? 'tel' : undefined}
          placeholder={f.type === 'url' ? f.hint : undefined}
          hint={f.type === 'url' ? undefined : f.hint}
          className={span}
        />
      );
  }
}

function HtmlInput({ field: f, value, className }: { field: ContentField; value: string; className?: string }) {
  const error = useFieldError(f.key);
  return (
    <div className={className}>
      <RichEditor name={f.key} value={value} label={f.label} hint={f.hint} error={error} minHeight={f.tab === 'terms' ? 520 : 380} />
    </div>
  );
}

function ImageInput({ field: f, value, className }: { field: ContentField; value: string; className?: string }) {
  const error = useFieldError(f.key);
  const [url, setUrl] = React.useState(value);
  const [open, setOpen] = React.useState(false);
  return (
    <FieldShell label={f.label} error={error} hint="از کتابخانهٔ رسانه انتخاب کنید؛ تصویر عمودی یا افقی با کیفیت بالا (حداقل ۱۶۰۰ پیکسل عرض) پیشنهاد می‌شود." className={className}>
      <input type="hidden" name={f.key} value={url} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            'group relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-2xl border bg-cream-100 sm:w-64',
            error ? 'border-blush-300' : 'border-line-soft',
          )}
          aria-label="انتخاب تصویر از رسانه"
        >
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="size-full object-cover transition-transform duration-500 ease-silk group-hover:scale-[1.03]" />
          ) : (
            <span className="flex size-full flex-col items-center justify-center gap-2 text-ink-400">
              <ImagePlus className="size-6" strokeWidth={1.5} />
              <span className="text-[0.75rem]">انتخاب تصویر از رسانه</span>
            </span>
          )}
        </button>
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          <input
            dir="ltr"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="/images/… یا https://…"
            aria-label="نشانی تصویر"
            aria-invalid={!!error || undefined}
            className={cn(adminInput, 'text-left font-mono text-[0.75rem]')}
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setOpen(true)} className={adminBtn('outline', 'sm')}>
              <RefreshCw className="size-3.5" />
              {url ? 'تغییر تصویر' : 'انتخاب از رسانه'}
            </button>
            {url !== f.default && (
              <button type="button" onClick={() => setUrl(f.default)} className={adminBtn('ghost', 'sm')}>
                <Trash2 className="size-3.5" />
                بازگشت به تصویر پیش‌فرض
              </button>
            )}
          </div>
        </div>
      </div>
      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        accept="image"
        onSelect={(items) => {
          if (items[0]) setUrl(items[0].url);
        }}
      />
    </FieldShell>
  );
}

function MapPreview({ lat, lng }: { lat: string; lng: string }) {
  const [point, setPoint] = React.useState<{ lat: number; lng: number } | null>(() => parseLatLng(`${lat},${lng}`));
  React.useEffect(() => {
    const t = setTimeout(() => setPoint(parseLatLng(`${lat},${lng}`)), 600);
    return () => clearTimeout(t);
  }, [lat, lng]);

  return (
    <div className="sm:col-span-2">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.75rem] font-medium text-ink-700">پیش‌نمایش نقشه</p>
        {point && (
          <div className="flex flex-wrap gap-1.5">
            {routeLinks(point.lat, point.lng).map((r) => (
              <a key={r.key} href={r.href} target="_blank" rel="noreferrer" className={adminBtn('outline', 'xs')}>
                {r.label}
                <ExternalLink className="size-3" />
              </a>
            ))}
          </div>
        )}
      </div>
      <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-line-soft bg-cream-100 sm:aspect-[21/9]">
        {point ? (
          <iframe
            key={`${point.lat},${point.lng}`}
            title="پیش‌نمایش موقعیت فروشگاه"
            src={osmEmbedUrl(point.lat, point.lng)}
            loading="lazy"
            className="absolute inset-0 size-full border-0 [filter:grayscale(.35)_sepia(.15)]"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-1.5 text-center text-ink-400">
            <MapPin className="size-6" strokeWidth={1.5} />
            <p className="text-[0.75rem]">مختصات معتبر وارد کنید تا نقطه روی نقشه نمایش داده شود.</p>
          </div>
        )}
      </div>
    </div>
  );
}
