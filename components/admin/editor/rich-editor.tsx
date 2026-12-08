'use client';

import * as React from 'react';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import { Color, TextStyle } from '@tiptap/extension-text-style';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import { CharacterCount, Placeholder } from '@tiptap/extensions';
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Baseline, Bold, Code2, Columns3, Film, Highlighter, ImagePlus, Italic, Link2, List, ListOrdered,
  Maximize2, Merge, Minimize2, Minus, Quote, Redo2, RemoveFormatting, Rows3, Split, Strikethrough, Table2, Trash2, Underline, Undo2, Unlink,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Modal } from '@/components/admin/modal';
import { adminBtn, adminInput } from '@/components/admin/styles';
import { MediaPicker } from '@/components/admin/media/media-picker';
import { Video } from './video-node';

const COLORS = ['#302C29', '#6E665F', '#56644F', '#8FA08C', '#B98477', '#A25A50', '#3F5E7A', '#7A5C99'];
const HIGHLIGHTS = ['#F5EDE6', '#EDF1EA', '#F9EEEA', '#FFF3C4', '#E3ECF5'];

export interface RichEditorProps {
  /** initial HTML */
  value: string;
  onChange?: (html: string) => void;
  /** when set, the HTML is also submitted through a hidden input */
  name?: string;
  placeholder?: string;
  minHeight?: number;
  error?: string;
  label?: string;
  hint?: string;
}

/**
 * Full rich-text editor (Tiptap/ProseMirror) for blog posts and product
 * descriptions: headings, marks, colours, alignment, lists, quotes, code,
 * links, tables, and images / videos chosen from the media library.
 * Output HTML is sanitised again on the server before saving.
 */
export function RichEditor({ value, onChange, name, placeholder = 'محتوا را اینجا بنویسید…', minHeight = 360, error, label, hint }: RichEditorProps) {
  const [html, setHtml] = React.useState(value);
  const [fullscreen, setFullscreen] = React.useState(false);
  const [picker, setPicker] = React.useState<'image' | 'video' | null>(null);
  const [linkOpen, setLinkOpen] = React.useState(false);
  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: { openOnClick: false, autolink: true, defaultProtocol: 'https', HTMLAttributes: { rel: 'noopener noreferrer' } },
      }),
      Image.configure({ inline: false, allowBase64: false }),
      Video,
      TextAlign.configure({ types: ['heading', 'paragraph'], alignments: ['right', 'center', 'left', 'justify'], defaultAlignment: 'right' }),
      Highlight.configure({ multicolor: true }),
      TextStyle,
      Color,
      Table.configure({ resizable: false, HTMLAttributes: { class: 'rich-table' } }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder }),
      CharacterCount,
    ],
    content: value || '',
    editorProps: {
      attributes: { class: 'rich-content rich-editor-surface', dir: 'rtl', spellcheck: 'false' },
      // pasted images as base64 are refused (must go through the media library)
      handlePaste: (_view, event) => [...(event.clipboardData?.files ?? [])].some((f) => f.type.startsWith('image/')),
      handleDrop: (_view, event) => [...((event as DragEvent).dataTransfer?.files ?? [])].length > 0,
    },
    onUpdate: ({ editor: e }) => {
      const out = e.isEmpty ? '' : e.getHTML();
      setHtml(out);
      onChangeRef.current?.(out);
    },
  });

  React.useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFullscreen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [fullscreen]);

  return (
    <div className={cn(fullscreen && 'fixed inset-0 z-[110] flex flex-col bg-[#F6F2EE] p-3 sm:p-6')}>
      {label && !fullscreen && <p className="mb-1.5 text-[0.75rem] font-medium text-ink-700">{label}</p>}
      {name && <input type="hidden" name={name} value={html} />}
      <div
        className={cn(
          'flex flex-col overflow-hidden rounded-2xl border bg-white transition-[border-color,box-shadow] focus-within:border-sage-400 focus-within:shadow-[0_0_0_4px_rgba(168,181,162,.18)]',
          error ? 'border-blush-300' : 'border-line',
          fullscreen && 'mx-auto w-full max-w-[1000px] flex-1',
        )}
      >
        {editor ? (
          <Toolbar editor={editor} fullscreen={fullscreen} onFullscreen={() => setFullscreen((v) => !v)} onImage={() => setPicker('image')} onVideo={() => setPicker('video')} onLink={() => setLinkOpen(true)} />
        ) : (
          <div className="h-[49px] border-b border-line-soft bg-cream-50/70" />
        )}
        {editor && <ContextBar editor={editor} />}
        <div className={cn('admin-scroll-light overflow-y-auto', fullscreen ? 'flex-1' : 'max-h-[70vh]')} style={{ minHeight: fullscreen ? undefined : minHeight }}>
          <EditorContent editor={editor} className="h-full" />
        </div>
        {editor && <Footer editor={editor} />}
      </div>
      {error ? <p className="mt-1.5 text-[0.6875rem] text-blush-500">{error}</p> : hint && !fullscreen ? <p className="mt-1.5 text-[0.6875rem] text-ink-300">{hint}</p> : null}

      <MediaPicker
        open={picker !== null}
        accept={picker ?? 'image'}
        multiple={picker === 'image'}
        confirmLabel="درج در متن"
        onClose={() => setPicker(null)}
        onSelect={(items) => {
          if (!editor) return;
          const chain = editor.chain().focus();
          for (const m of items) {
            if (m.type === 'video') chain.setVideo({ src: m.url });
            else if (m.type === 'image') chain.setImage({ src: m.url, alt: m.alt || m.title || '', title: m.title || undefined });
          }
          chain.run();
        }}
      />
      {editor && <LinkDialog editor={editor} open={linkOpen} onClose={() => setLinkOpen(false)} />}
    </div>
  );
}

/* ───────────────────────── toolbar ───────────────────────── */

function Btn({ active, disabled, onClick, label, children }: { active?: boolean; disabled?: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors disabled:opacity-30',
        active ? 'bg-ink-900 text-cream-50' : 'text-ink-500 hover:bg-cream-200 hover:text-ink-900',
      )}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden />;

function Toolbar({
  editor,
  fullscreen,
  onFullscreen,
  onImage,
  onVideo,
  onLink,
}: {
  editor: Editor;
  fullscreen: boolean;
  onFullscreen: () => void;
  onImage: () => void;
  onVideo: () => void;
  onLink: () => void;
}) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      block: e.isActive('heading', { level: 2 }) ? 'h2' : e.isActive('heading', { level: 3 }) ? 'h3' : e.isActive('heading', { level: 4 }) ? 'h4' : 'p',
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      highlight: e.isActive('highlight'),
      link: e.isActive('link'),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
      code: e.isActive('codeBlock'),
      right: e.isActive({ textAlign: 'right' }),
      center: e.isActive({ textAlign: 'center' }),
      left: e.isActive({ textAlign: 'left' }),
      justify: e.isActive({ textAlign: 'justify' }),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
      color: (e.getAttributes('textStyle').color as string | undefined) ?? null,
    }),
  });
  const c = () => editor.chain().focus();

  return (
    <div data-tour="rich-toolbar" className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-line-soft bg-cream-50 px-2 py-2">
      <Btn label="واگرد" onClick={() => c().undo().run()} disabled={!s.canUndo}>
        <Undo2 className="size-4" strokeWidth={1.8} />
      </Btn>
      <Btn label="ازنو" onClick={() => c().redo().run()} disabled={!s.canRedo}>
        <Redo2 className="size-4" strokeWidth={1.8} />
      </Btn>
      <Sep />
      <select
        value={s.block}
        onChange={(e) => {
          const v = e.target.value;
          if (v === 'p') c().setParagraph().run();
          else c().toggleHeading({ level: Number(v.slice(1)) as 2 | 3 | 4 }).run();
        }}
        aria-label="نوع متن"
        className="h-8 shrink-0 rounded-lg border border-line bg-white px-2 text-[0.75rem] text-ink-700 outline-none focus:border-sage-400"
      >
        <option value="p">متن عادی</option>
        <option value="h2">عنوان ۲</option>
        <option value="h3">عنوان ۳</option>
        <option value="h4">عنوان ۴</option>
      </select>
      <Sep />
      <Btn label="درشت" active={s.bold} onClick={() => c().toggleBold().run()}>
        <Bold className="size-4" strokeWidth={2} />
      </Btn>
      <Btn label="کج" active={s.italic} onClick={() => c().toggleItalic().run()}>
        <Italic className="size-4" strokeWidth={2} />
      </Btn>
      <Btn label="زیرخط" active={s.underline} onClick={() => c().toggleUnderline().run()}>
        <Underline className="size-4" strokeWidth={2} />
      </Btn>
      <Btn label="خط‌خورده" active={s.strike} onClick={() => c().toggleStrike().run()}>
        <Strikethrough className="size-4" strokeWidth={2} />
      </Btn>
      <Swatches
        label="رنگ متن"
        icon={<Baseline className="size-4" strokeWidth={1.8} />}
        colors={COLORS}
        current={s.color}
        onPick={(col) => (col ? c().setColor(col).run() : c().unsetColor().run())}
      />
      <Swatches
        label="رنگ پس‌زمینه"
        icon={<Highlighter className="size-4" strokeWidth={1.8} />}
        colors={HIGHLIGHTS}
        current={s.highlight ? 'on' : null}
        onPick={(col) => (col ? c().setHighlight({ color: col }).run() : c().unsetHighlight().run())}
      />
      <Sep />
      <Btn label="راست‌چین" active={s.right} onClick={() => c().setTextAlign('right').run()}>
        <AlignRight className="size-4" strokeWidth={1.8} />
      </Btn>
      <Btn label="وسط‌چین" active={s.center} onClick={() => c().setTextAlign('center').run()}>
        <AlignCenter className="size-4" strokeWidth={1.8} />
      </Btn>
      <Btn label="چپ‌چین" active={s.left} onClick={() => c().setTextAlign('left').run()}>
        <AlignLeft className="size-4" strokeWidth={1.8} />
      </Btn>
      <Btn label="تراز دوطرفه" active={s.justify} onClick={() => c().setTextAlign('justify').run()}>
        <AlignJustify className="size-4" strokeWidth={1.8} />
      </Btn>
      <Sep />
      <Btn label="فهرست نقطه‌ای" active={s.bullet} onClick={() => c().toggleBulletList().run()}>
        <List className="size-4" strokeWidth={1.8} />
      </Btn>
      <Btn label="فهرست شماره‌دار" active={s.ordered} onClick={() => c().toggleOrderedList().run()}>
        <ListOrdered className="size-4" strokeWidth={1.8} />
      </Btn>
      <Btn label="نقل‌قول" active={s.quote} onClick={() => c().toggleBlockquote().run()}>
        <Quote className="size-4" strokeWidth={1.8} />
      </Btn>
      <Btn label="کد" active={s.code} onClick={() => c().toggleCodeBlock().run()}>
        <Code2 className="size-4" strokeWidth={1.8} />
      </Btn>
      <Btn label="خط جداکننده" onClick={() => c().setHorizontalRule().run()}>
        <Minus className="size-4" strokeWidth={1.8} />
      </Btn>
      <Sep />
      <Btn label="پیوند" active={s.link} onClick={onLink}>
        <Link2 className="size-4" strokeWidth={1.8} />
      </Btn>
      <Btn label="تصویر از رسانه" onClick={onImage}>
        <ImagePlus className="size-4" strokeWidth={1.8} />
      </Btn>
      <Btn label="ویدیو از رسانه" onClick={onVideo}>
        <Film className="size-4" strokeWidth={1.8} />
      </Btn>
      <Btn label="جدول" onClick={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>
        <Table2 className="size-4" strokeWidth={1.8} />
      </Btn>
      <Sep />
      <Btn label="پاک کردن قالب‌بندی" onClick={() => c().unsetAllMarks().clearNodes().run()}>
        <RemoveFormatting className="size-4" strokeWidth={1.8} />
      </Btn>
      <span className="ms-auto" />
      <Btn label={fullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'} onClick={onFullscreen}>
        {fullscreen ? <Minimize2 className="size-4" strokeWidth={1.8} /> : <Maximize2 className="size-4" strokeWidth={1.8} />}
      </Btn>
    </div>
  );
}

function Swatches({ label, icon, colors, current, onPick }: { label: string; icon: React.ReactNode; colors: string[]; current: string | null; onPick: (c: string | null) => void }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="relative shrink-0">
      <Btn label={label} active={!!current} onClick={() => setOpen((v) => !v)}>
        {icon}
      </Btn>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="fixed z-30 mt-1 flex gap-1 rounded-xl border border-line-soft bg-white p-1.5 shadow-lift">
            {colors.map((col) => (
              <button
                key={col}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick(col);
                  setOpen(false);
                }}
                aria-label={col}
                className="size-6 rounded-md border border-black/5 transition-transform hover:scale-110"
                style={{ background: col }}
              />
            ))}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onPick(null);
                setOpen(false);
              }}
              className="flex h-6 items-center rounded-md border border-line px-1.5 text-[0.625rem] text-ink-500 hover:bg-cream-100"
            >
              حذف
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** contextual tools: table editing, image alt text */
function ContextBar({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      table: e.isActive('table'),
      image: e.isActive('image'),
      alt: (e.getAttributes('image').alt as string | undefined) ?? '',
      canMerge: e.can().mergeCells(),
      canSplit: e.can().splitCell(),
    }),
  });
  const c = () => editor.chain().focus();
  if (!s.table && !s.image) return null;
  return (
    <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-line-soft bg-sage-50/70 px-2 py-1.5 text-[0.6875rem]">
      {s.table && (
        <>
          <span className="px-1.5 font-medium text-sage-700">جدول:</span>
          <MiniBtn onClick={() => c().addRowBefore().run()}>
            <Rows3 className="size-3.5" /> ردیف بالا
          </MiniBtn>
          <MiniBtn onClick={() => c().addRowAfter().run()}>
            <Rows3 className="size-3.5" /> ردیف پایین
          </MiniBtn>
          <MiniBtn onClick={() => c().deleteRow().run()}>حذف ردیف</MiniBtn>
          <MiniBtn onClick={() => c().addColumnBefore().run()}>
            <Columns3 className="size-3.5" /> ستون راست
          </MiniBtn>
          <MiniBtn onClick={() => c().addColumnAfter().run()}>
            <Columns3 className="size-3.5" /> ستون چپ
          </MiniBtn>
          <MiniBtn onClick={() => c().deleteColumn().run()}>حذف ستون</MiniBtn>
          <MiniBtn onClick={() => c().toggleHeaderRow().run()}>ردیف عنوان</MiniBtn>
          {s.canMerge && (
            <MiniBtn onClick={() => c().mergeCells().run()}>
              <Merge className="size-3.5" /> ادغام
            </MiniBtn>
          )}
          {s.canSplit && (
            <MiniBtn onClick={() => c().splitCell().run()}>
              <Split className="size-3.5" /> تفکیک
            </MiniBtn>
          )}
          <MiniBtn danger onClick={() => c().deleteTable().run()}>
            <Trash2 className="size-3.5" /> حذف جدول
          </MiniBtn>
        </>
      )}
      {s.image && (
        <>
          <span className="px-1.5 font-medium text-sage-700">تصویر:</span>
          <input
            key={s.alt}
            defaultValue={s.alt}
            placeholder="متن جایگزین (alt)"
            onBlur={(e) => editor.chain().updateAttributes('image', { alt: e.target.value.slice(0, 255) }).run()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                (e.target as HTMLInputElement).blur();
              }
            }}
            className="h-7 w-64 rounded-md border border-line bg-white px-2 text-[0.6875rem] outline-none focus:border-sage-400"
          />
          <MiniBtn danger onClick={() => c().deleteSelection().run()}>
            <Trash2 className="size-3.5" /> حذف
          </MiniBtn>
        </>
      )}
    </div>
  );
}

function MiniBtn({ onClick, children, danger }: { onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn('flex h-7 shrink-0 items-center gap-1 rounded-md px-2 transition-colors', danger ? 'text-blush-500 hover:bg-blush-100' : 'text-ink-600 hover:bg-white')}
    >
      {children}
    </button>
  );
}

function Footer({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({ words: e.storage.characterCount.words() as number, chars: e.storage.characterCount.characters() as number }),
  });
  const fa = new Intl.NumberFormat('fa-IR');
  return (
    <div className="flex items-center justify-between border-t border-line-soft bg-cream-50/60 px-3 py-1.5 text-[0.625rem] text-ink-400">
      <span>
        {fa.format(s.words)} واژه · {fa.format(s.chars)} نویسه · حدود {fa.format(Math.max(1, Math.round(s.words / 200)))} دقیقه مطالعه
      </span>
      <span className="hidden sm:inline">تصاویر و ویدیوها از بخش رسانه درج می‌شوند</span>
    </div>
  );
}

function LinkDialog({ editor, open, onClose }: { editor: Editor; open: boolean; onClose: () => void }) {
  const [href, setHref] = React.useState('');
  const [blank, setBlank] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (!open) return;
    const attrs = editor.getAttributes('link');
    setHref((attrs.href as string) ?? '');
    setBlank(attrs.target === '_blank');
    setError('');
  }, [open, editor]);

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const v = href.trim();
    if (!v) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      onClose();
      return;
    }
    // only site-relative paths, http(s), mailto and tel links are allowed
    if (!/^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i.test(v)) {
      setError('نشانی باید با / یا https:// یا mailto: یا tel: شروع شود.');
      return;
    }
    const chain = editor.chain().focus().extendMarkRange('link');
    if (editor.state.selection.empty && !editor.isActive('link')) chain.insertContent({ type: 'text', text: v, marks: [{ type: 'link', attrs: { href: v, target: blank ? '_blank' : null } }] }).run();
    else chain.setLink({ href: v, target: blank ? '_blank' : null }).run();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} size="sm" title="پیوند" icon={<Link2 className="size-[18px]" />}>
      <form onSubmit={apply} className="space-y-3.5">
        <label className="block">
          <span className="mb-1.5 block text-[0.75rem] font-medium text-ink-700">نشانی</span>
          <input data-autofocus value={href} onChange={(e) => setHref(e.target.value)} dir="ltr" placeholder="https://… یا /shop/socks" className={cn(adminInput, 'text-left')} aria-invalid={!!error || undefined} />
          {error && <span className="mt-1 block text-[0.6875rem] text-blush-500">{error}</span>}
        </label>
        <label className="flex items-center gap-2 text-[0.75rem] text-ink-700">
          <input type="checkbox" checked={blank} onChange={(e) => setBlank(e.target.checked)} className="size-4 accent-[#71816B]" />
          باز شدن در زبانهٔ جدید
        </label>
        <div className="flex items-center justify-between gap-2 pt-2">
          {editor.isActive('link') ? (
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().extendMarkRange('link').unsetLink().run();
                onClose();
              }}
              className={adminBtn('danger', 'sm')}
            >
              <Unlink className="size-3.5" />
              حذف پیوند
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={adminBtn('ghost')}>
              انصراف
            </button>
            <button type="submit" className={adminBtn('primary')}>
              ثبت پیوند
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
