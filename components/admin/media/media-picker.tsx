'use client';

import * as React from 'react';
import { Film, ImagePlus, RefreshCw, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Modal } from '@/components/admin/modal';
import { adminBtn } from '@/components/admin/styles';
import { MediaManager, Thumb } from '@/components/admin/media/media-manager';
import type { MediaDTO } from '@/lib/media/types';

/** "Choose from media library" dialog — the full manager in picker mode */
export function MediaPicker({
  open,
  onClose,
  onSelect,
  multiple = false,
  accept = 'image',
  title,
  confirmLabel,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (items: MediaDTO[]) => void;
  multiple?: boolean;
  accept?: 'image' | 'video' | 'any';
  title?: string;
  confirmLabel?: string;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="full"
      bare
      title={title ?? (accept === 'video' ? 'انتخاب ویدیو' : accept === 'image' ? (multiple ? 'انتخاب تصاویر' : 'انتخاب تصویر') : 'انتخاب فایل')}
      description="از کتابخانهٔ رسانه انتخاب کنید یا فایل تازه بارگذاری کنید (کشیدن و رها کردن هم کار می‌کند)."
    >
      {open && (
        <div data-tour="media-picker" className="h-full">
          <MediaManager
            mode="picker"
            accept={accept}
            multiple={multiple}
            chooseLabel={confirmLabel}
            onCancel={onClose}
            onChoose={(items) => {
              onSelect(items);
              onClose();
            }}
          />
        </div>
      )}
    </Modal>
  );
}

export interface PickedMedia {
  id: number;
  url: string;
  type?: MediaDTO['type'];
  alt?: string;
  blur?: string | null;
}

/**
 * Single media input for forms: preview + choose/replace/remove.
 * Submits the media id through a hidden input named `name`.
 */
export function MediaField({
  name,
  value,
  onChange,
  accept = 'image',
  label,
  hint,
  error,
  aspect = 'aspect-[4/3]',
  className,
}: {
  name?: string;
  value: PickedMedia | null;
  onChange?: (m: PickedMedia | null) => void;
  accept?: 'image' | 'video';
  label?: string;
  hint?: string;
  error?: string;
  aspect?: string;
  className?: string;
}) {
  const [inner, setInner] = React.useState<PickedMedia | null>(value);
  const [open, setOpen] = React.useState(false);
  // re-sync only when a different file is passed in (not on every new object identity)
  const valueKey = value ? `${value.id}:${value.url}` : '';
  React.useEffect(() => setInner(value), [valueKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const current = onChange ? value : inner;
  const set = (m: PickedMedia | null) => (onChange ? onChange(m) : setInner(m));

  return (
    <div className={className}>
      {label && <p className="mb-1.5 text-[0.75rem] font-medium text-ink-700">{label}</p>}
      {name && <input type="hidden" name={name} value={current?.id ?? ''} />}
      {current ? (
        <div className={cn('group relative overflow-hidden rounded-2xl border border-line-soft bg-cream-100', aspect)}>
          {accept === 'video' || current.type === 'video' ? (
            <video src={current.url} className="size-full bg-ink-900 object-contain" controls preload="metadata" />
          ) : (
            <Thumb
              m={{ id: current.id, url: current.url, type: 'image', alt: current.alt ?? '', blur: current.blur ?? null, extension: current.url.split('.').pop() ?? '', fileName: '' } as MediaDTO}
              sizes="360px"
            />
          )}
          <div className="absolute inset-x-2 bottom-2 flex justify-end gap-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <button type="button" onClick={() => setOpen(true)} className={cn(adminBtn('outline', 'xs'), 'bg-white/95 backdrop-blur')}>
              <RefreshCw className="size-3" />
              تغییر
            </button>
            <button type="button" onClick={() => set(null)} className={cn(adminBtn('danger', 'xs'), 'bg-white/95 backdrop-blur')}>
              <Trash2 className="size-3" />
              حذف
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            'flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed bg-cream-50 text-ink-400 transition-colors hover:border-sage-300 hover:bg-sage-50 hover:text-sage-700',
            error ? 'border-blush-300' : 'border-line',
            aspect,
          )}
        >
          {accept === 'video' ? <Film className="size-6" strokeWidth={1.5} /> : <ImagePlus className="size-6" strokeWidth={1.5} />}
          <span className="text-[0.75rem]">{accept === 'video' ? 'انتخاب ویدیو از رسانه' : 'انتخاب تصویر از رسانه'}</span>
        </button>
      )}
      {error ? <p className="mt-1.5 text-[0.6875rem] text-blush-500">{error}</p> : hint ? <p className="mt-1.5 text-[0.6875rem] text-ink-300">{hint}</p> : null}
      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        accept={accept}
        onSelect={(items) => {
          const m = items[0];
          if (m) set({ id: m.id, url: m.url, type: m.type, alt: m.alt, blur: m.blur });
        }}
      />
    </div>
  );
}
