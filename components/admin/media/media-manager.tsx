'use client';

import * as React from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check, ChevronDown, ChevronLeft, Copy, FileAudio, FileText, Film, Folder, FolderInput, FolderOpen, FolderPlus, Grid2x2, HardDrive, Image as ImageIcon,
  Layers, List, Loader2, MoreHorizontal, Pencil, Search, Trash2, UploadCloud, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUi } from '@/lib/store';
import { adminBtn, adminInput } from '@/components/admin/styles';
import { Modal } from '@/components/admin/modal';
import { useConfirm } from '@/components/admin/confirm';
import { ACCEPT, KIND_LABEL, formatBytes, type FolderDTO, type MediaDTO, type MediaKind } from '@/lib/media/types';
import { api, buildTree, flatTree, useFolders, useMediaDetails, useMediaList, useUploader, type FolderKey, type FolderNode, type ListQuery } from './use-media';
import { formatJalaliInstant } from '@/lib/jalali';

const fa = (n: number) => new Intl.NumberFormat('fa-IR').format(n);
/** Jalali day in Iran time («۱۴ آذر ۱۴۰۵») */
const fDate = (iso: string) => formatJalaliInstant(iso);

export interface MediaManagerProps {
  mode?: 'page' | 'picker';
  /** restricts listing + uploads (picker) */
  accept?: 'image' | 'video' | 'any';
  multiple?: boolean;
  onChoose?: (items: MediaDTO[]) => void;
  onCancel?: () => void;
  chooseLabel?: string;
  /** open the file dialog on mount */
  autoUpload?: boolean;
}

export function MediaManager({ mode = 'page', accept = 'any', multiple = false, onChoose, onCancel, chooseLabel = 'انتخاب', autoUpload }: MediaManagerProps) {
  const notify = useUi((s) => s.notify);
  const confirm = useConfirm();
  const picker = mode === 'picker';
  /** guided-tour anchors — page mode only, so the picker inside other forms never duplicates them */
  const tour = (id: string) => (picker ? undefined : id);
  const lockedType: MediaKind | '' = accept === 'any' ? '' : accept;

  const { folders, reload: reloadFolders } = useFolders();
  const tree = React.useMemo(() => buildTree(folders), [folders]);
  const [query, setQuery] = React.useState<ListQuery>({ folder: picker ? 'all' : 'all', q: '', type: lockedType, sort: 'newest' });
  const list = useMediaList(query);
  const [view, setView] = React.useState<'grid' | 'list'>('grid');
  const [selected, setSelected] = React.useState<number[]>([]);
  const [focusId, setFocusId] = React.useState<number | null>(null);
  const [folderDialog, setFolderDialog] = React.useState<{ mode: 'create' | 'edit'; folder?: FolderDTO; parentId: number | null } | null>(null);
  const [moveOpen, setMoveOpen] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);
  const [detailsSheet, setDetailsSheet] = React.useState(false);
  const fileInput = React.useRef<HTMLInputElement>(null);

  const currentFolderId = typeof query.folder === 'number' ? query.folder : null;
  const currentFolder = folders.find((f) => f.id === currentFolderId) ?? null;
  const subfolders = query.folder === 'all' || query.q ? [] : folders.filter((f) => f.parentId === currentFolderId);
  const focused = list.items.find((m) => m.id === focusId) ?? null;

  const uploader = useUploader((item) => {
    const matches = (!lockedType || item.type === lockedType) && (query.folder === 'all' || (query.folder === 'root' ? item.folderId === null : item.folderId === query.folder));
    if (matches) {
      list.setItems((prev) => [item, ...prev.filter((p) => p.id !== item.id)]);
      list.setTotal((t) => t + 1);
    }
  });

  React.useEffect(() => {
    if (autoUpload) fileInput.current?.click();
  }, [autoUpload]);

  React.useEffect(() => {
    setSelected([]);
    setFocusId(null);
  }, [query.folder, query.type]);

  const openFolder = (key: FolderKey) => setQuery((q) => ({ ...q, folder: key, q: '' }));

  const doUpload = async (files: FileList | File[]) => {
    const target = currentFolderId;
    const done = await uploader.upload(files, target);
    if (done.length) {
      notify(`${fa(done.length)} فایل بارگذاری شد.`, 'success');
      void reloadFolders();
      if (picker) setSelected((s) => (multiple ? [...new Set([...s, ...done.map((d) => d.id)])] : [done[0].id]));
      setFocusId(done[0].id);
    }
  };

  /* ── selection ── */
  const onItemClick = (m: MediaDTO, e: React.MouseEvent) => {
    if (picker) {
      setSelected((s) => (multiple ? (s.includes(m.id) ? s.filter((x) => x !== m.id) : [...s, m.id]) : [m.id]));
      setFocusId(m.id);
      return;
    }
    if (e.ctrlKey || e.metaKey) setSelected((s) => (s.includes(m.id) ? s.filter((x) => x !== m.id) : [...s, m.id]));
    else if (e.shiftKey && focusId) {
      const a = list.items.findIndex((x) => x.id === focusId);
      const b = list.items.findIndex((x) => x.id === m.id);
      const [from, to] = a < b ? [a, b] : [b, a];
      setSelected(list.items.slice(from, to + 1).map((x) => x.id));
    } else setSelected([]);
    setFocusId(m.id);
    if (window.matchMedia('(max-width: 1279px)').matches) setDetailsSheet(true);
  };
  const toggleCheck = (id: number) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const choose = (items?: MediaDTO[]) => {
    const chosen = items ?? list.items.filter((m) => selected.includes(m.id));
    if (!chosen.length) return;
    onChoose?.(chosen);
  };

  /* ── mutations ── */
  const removeFromList = (ids: number[]) => {
    list.setItems((prev) => prev.filter((m) => !ids.includes(m.id)));
    list.setTotal((t) => Math.max(0, t - ids.length));
    setSelected((s) => s.filter((x) => !ids.includes(x)));
    if (focusId && ids.includes(focusId)) setFocusId(null);
  };

  const deleteItems = async (ids: number[]) => {
    if (!ids.length) return;
    const ok = await confirm({
      title: ids.length > 1 ? `${fa(ids.length)} فایل حذف شود؟` : 'این فایل حذف شود؟',
      message: 'فایل از فضای ذخیره‌سازی هم پاک می‌شود و قابل بازگشت نیست.',
      confirmLabel: 'حذف برای همیشه',
    });
    if (!ok) return;
    let r = await api<{ deleted: number[]; blocked: { id: number; name: string; reason: string; canForce: boolean }[] }>('/api/admin/media/bulk', {
      method: 'POST',
      json: { action: 'delete', ids },
    });
    const forceable = (r.data.blocked ?? []).filter((b) => b.canForce);
    if (forceable.length) {
      const again = await confirm({
        title: 'فایل داخل متن محتوا استفاده شده',
        message: `${forceable.map((b) => `«${b.name}»`).join('، ')} ${forceable[0].reason} با حذف، تصویر از آن متن‌ها هم نمایش داده نمی‌شود. ادامه می‌دهید؟`,
        confirmLabel: 'بله، حذف شود',
      });
      if (again) {
        const r2 = await api<{ deleted: number[] }>('/api/admin/media/bulk', { method: 'POST', json: { action: 'delete', ids: forceable.map((b) => b.id), force: true } });
        r = { ...r, data: { ...r.data, deleted: [...(r.data.deleted ?? []), ...(r2.data.deleted ?? [])], blocked: (r.data.blocked ?? []).filter((b) => !b.canForce) } };
      }
    }
    const deleted = r.data.deleted ?? [];
    removeFromList(deleted);
    const hard = (r.data.blocked ?? []).filter((b) => !b.canForce);
    if (deleted.length) notify(`${fa(deleted.length)} فایل حذف شد.`, 'success');
    hard.forEach((b) => notify(`«${b.name}» حذف نشد: ${b.reason}`, 'error'));
    if (!deleted.length && !hard.length && !r.ok) notify(r.message, 'error');
    void reloadFolders();
  };

  const moveItems = async (ids: number[], folderId: number | null) => {
    const r = await api<{ moved: number }>('/api/admin/media/bulk', { method: 'POST', json: { action: 'move', ids, folderId: folderId ?? 'root' } });
    notify(r.message, r.ok ? 'success' : 'error');
    void list.reload();
    void reloadFolders();
    setSelected([]);
  };

  const updateItem = (item: MediaDTO) => list.setItems((prev) => prev.map((m) => (m.id === item.id ? item : m)));

  const deleteFolder = async (f: FolderDTO) => {
    if (!(await confirm({ title: `پوشهٔ «${f.name}» حذف شود؟`, message: 'فقط پوشه‌های خالی قابل حذف هستند.' }))) return;
    const r = await api(`/api/admin/media/folders/${f.id}`, { method: 'DELETE' });
    notify(r.message, r.ok ? 'success' : 'error');
    if (r.ok) {
      if (query.folder === f.id) openFolder(f.parentId ?? 'root');
      void reloadFolders();
    }
  };

  /* ── keyboard (page mode) ── */
  React.useEffect(() => {
    if (picker) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input,textarea,select,[contenteditable="true"],[data-admin-modal]')) return;
      if (e.key === 'Escape') setSelected([]);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setSelected(list.items.map((m) => m.id));
      }
      if (e.key === 'Delete') {
        const ids = selected.length ? selected : focusId ? [focusId] : [];
        if (ids.length) void deleteItems(ids);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picker, selected, focusId, list.items]);

  const breadcrumb = React.useMemo(() => {
    if (query.folder === 'all') return [{ key: 'all' as FolderKey, label: 'همهٔ فایل‌ها' }];
    const out: { key: FolderKey; label: string }[] = [{ key: 'root', label: 'ریشه' }];
    const chain: FolderDTO[] = [];
    let cur = currentFolder;
    while (cur) {
      chain.unshift(cur);
      const pid: number | null = cur.parentId;
      cur = pid ? (folders.find((f) => f.id === pid) ?? null) : null;
    }
    return [...out, ...chain.map((f) => ({ key: f.id as FolderKey, label: f.name }))];
  }, [query.folder, currentFolder, folders]);

  const selectedItems = list.items.filter((m) => selected.includes(m.id));

  return (
    <div
      className={cn('relative flex min-h-0', picker ? 'h-full' : 'h-[calc(100dvh-170px)] min-h-[560px] overflow-hidden rounded-2xl border border-line-soft bg-white')}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setDragOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setDragOver(false);
        void doUpload(e.dataTransfer.files);
      }}
    >
      <input
        ref={fileInput}
        type="file"
        multiple
        accept={ACCEPT[accept]}
        className="sr-only"
        onChange={(e) => {
          if (e.target.files?.length) void doUpload(e.target.files);
          e.target.value = '';
        }}
      />

      {/* ── folder tree ── */}
      <aside data-tour={tour('media-folders')} className="hidden w-[232px] shrink-0 flex-col border-e border-line-soft bg-cream-50/60 md:flex">
        <div className="flex items-center justify-between px-3 pb-2 pt-3.5">
          <p className="text-[0.6875rem] font-semibold text-ink-500">پوشه‌ها</p>
          <button
            type="button"
            onClick={() => setFolderDialog({ mode: 'create', parentId: currentFolderId })}
            data-tour={tour('media-new-folder')}
            className={adminBtn('ghost', 'icon-sm')}
            title="پوشهٔ جدید"
            aria-label="پوشهٔ جدید"
          >
            <FolderPlus className="size-4" strokeWidth={1.8} />
          </button>
        </div>
        <div className="admin-scroll-light flex-1 overflow-y-auto px-2 pb-3">
          <TreeRow icon={<Layers className="size-4" strokeWidth={1.7} />} label="همهٔ فایل‌ها" active={query.folder === 'all'} onClick={() => openFolder('all')} depth={0} />
          <TreeRow
            icon={<HardDrive className="size-4" strokeWidth={1.7} />}
            label="ریشه"
            active={query.folder === 'root'}
            onClick={() => openFolder('root')}
            depth={0}
            onDropIds={(ids) => void moveItems(ids, null)}
          />
          <div className="mt-1">
            {tree.map((n) => (
              <FolderBranch
                key={n.id}
                node={n}
                active={query.folder}
                onOpen={openFolder}
                onEdit={(f) => setFolderDialog({ mode: 'edit', folder: f, parentId: f.parentId })}
                onAddChild={(f) => setFolderDialog({ mode: 'create', parentId: f.id })}
                onDelete={deleteFolder}
                onDropIds={(ids, folderId) => void moveItems(ids, folderId)}
              />
            ))}
          </div>
        </div>
      </aside>

      {/* ── main ── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* toolbar */}
        <div data-tour={tour('media-toolbar')} className="flex flex-wrap items-center gap-2 border-b border-line-soft px-3 py-2.5 sm:px-4">
          <select
            data-tour={tour('media-folder-select')}
            className={cn(adminInput, 'h-9 w-auto max-w-[44vw] md:hidden')}
            value={String(query.folder)}
            onChange={(e) => openFolder(e.target.value === 'all' || e.target.value === 'root' ? e.target.value : Number(e.target.value))}
            aria-label="پوشه"
          >
            <option value="all">همهٔ فایل‌ها</option>
            <option value="root">ریشه</option>
            {flatTree(tree).map((f) => (
              <option key={f.id} value={f.id}>
                {'— '.repeat(f.depth + 1)}
                {f.name}
              </option>
            ))}
          </select>
          <label data-tour={tour('media-search')} className="relative min-w-[160px] flex-1">
            <span className="sr-only">جست‌وجوی فایل</span>
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-300" strokeWidth={1.8} />
            <input
              value={query.q}
              onChange={(e) => setQuery((q) => ({ ...q, q: e.target.value }))}
              placeholder="جست‌وجوی نام، عنوان یا متن جایگزین…"
              className={cn(adminInput, 'h-9 ps-9')}
            />
          </label>
          {!lockedType && (
            <select data-tour={tour('media-type')} className={cn(adminInput, 'h-9 w-auto')} value={query.type} onChange={(e) => setQuery((q) => ({ ...q, type: e.target.value as MediaKind | '' }))} aria-label="نوع فایل">
              <option value="">همهٔ انواع</option>
              <option value="image">تصویر</option>
              <option value="video">ویدیو</option>
              <option value="audio">صوت</option>
              <option value="document">سند</option>
            </select>
          )}
          <select data-tour={tour('media-sort')} className={cn(adminInput, 'hidden h-9 w-auto sm:block')} value={query.sort} onChange={(e) => setQuery((q) => ({ ...q, sort: e.target.value as ListQuery['sort'] }))} aria-label="مرتب‌سازی">
            <option value="newest">جدیدترین</option>
            <option value="oldest">قدیمی‌ترین</option>
            <option value="name">نام</option>
            <option value="size">حجم</option>
          </select>
          <div data-tour={tour('media-view')} className="hidden items-center rounded-xl border border-line p-0.5 sm:flex">
            {(['grid', 'list'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                aria-pressed={view === v}
                aria-label={v === 'grid' ? 'نمای شبکه‌ای' : 'نمای فهرستی'}
                className={cn('flex size-8 items-center justify-center rounded-[10px] transition-colors', view === v ? 'bg-ink-900 text-cream-50' : 'text-ink-400 hover:text-ink-900')}
              >
                {v === 'grid' ? <Grid2x2 className="size-4" strokeWidth={1.8} /> : <List className="size-4" strokeWidth={1.8} />}
              </button>
            ))}
          </div>
          <button type="button" data-tour={tour('media-upload')} onClick={() => fileInput.current?.click()} className={adminBtn('primary', 'sm')}>
            <UploadCloud className="size-4" strokeWidth={1.8} />
            بارگذاری
          </button>
        </div>

        {/* breadcrumb + selection bar */}
        <div data-tour={tour('media-bar')} className="flex min-h-11 items-center gap-2 border-b border-line-soft bg-cream-50/40 px-3 sm:px-4">
          <AnimatePresence mode="wait" initial={false}>
            {selected.length > 0 && !picker ? (
              <motion.div key="sel" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} className="flex flex-1 items-center gap-2">
                <button type="button" onClick={() => setSelected([])} className={adminBtn('ghost', 'icon-sm')} aria-label="لغو انتخاب">
                  <X className="size-4" />
                </button>
                <span className="text-[0.75rem] font-medium text-ink-800">{fa(selected.length)} مورد انتخاب شد</span>
                <div className="ms-auto flex gap-1.5">
                  <button type="button" onClick={() => setMoveOpen(true)} className={adminBtn('outline', 'xs')}>
                    <FolderInput className="size-3.5" />
                    انتقال
                  </button>
                  <button type="button" onClick={() => void deleteItems(selected)} className={adminBtn('danger', 'xs')}>
                    <Trash2 className="size-3.5" />
                    حذف
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.nav key="crumb" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} aria-label="مسیر پوشه" className="flex min-w-0 flex-1 items-center gap-1 text-[0.75rem]">
                {breadcrumb.map((c, i) => (
                  <span key={String(c.key)} className="flex min-w-0 items-center gap-1">
                    {i > 0 && <ChevronLeft className="size-3.5 shrink-0 text-ink-200" />}
                    <button
                      type="button"
                      onClick={() => openFolder(c.key)}
                      className={cn('truncate rounded-md px-1.5 py-0.5 transition-colors', i === breadcrumb.length - 1 ? 'font-medium text-ink-900' : 'text-ink-400 hover:bg-cream-200 hover:text-ink-900')}
                    >
                      {c.label}
                    </button>
                  </span>
                ))}
                {currentFolder && (
                  <span className="ms-2 hidden truncate font-mono text-[0.625rem] text-ink-300 sm:inline" dir="ltr">
                    /{currentFolder.path}/
                  </span>
                )}
                <span className="ms-auto shrink-0 text-[0.6875rem] text-ink-300">{fa(list.total)} فایل</span>
              </motion.nav>
            )}
          </AnimatePresence>
        </div>

        {/* upload queue */}
        {uploader.tasks.length > 0 && <UploadQueue tasks={uploader.tasks} onClear={uploader.clear} />}

        {/* items */}
        <div data-tour={tour('media-items')} className="admin-scroll-light relative min-h-0 flex-1 overflow-y-auto p-3 sm:p-4" onClick={(e) => e.target === e.currentTarget && setSelected([])}>
          {subfolders.length > 0 && (
            <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
              {subfolders.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onDoubleClick={() => openFolder(f.id)}
                  onClick={() => openFolder(f.id)}
                  onDragOver={(e) => e.dataTransfer.types.includes('application/x-media-ids') && e.preventDefault()}
                  onDrop={(e) => {
                    const raw = e.dataTransfer.getData('application/x-media-ids');
                    if (raw) {
                      e.preventDefault();
                      void moveItems(JSON.parse(raw) as number[], f.id);
                    }
                  }}
                  className="group flex items-center gap-2.5 rounded-xl border border-line-soft bg-cream-50/60 px-3 py-2.5 text-start transition-colors hover:border-sage-300 hover:bg-sage-50"
                >
                  <Folder className="size-5 shrink-0 fill-sage-200/60 text-sage-600" strokeWidth={1.6} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.75rem] font-medium text-ink-800">{f.name}</span>
                    <span className="block text-[0.625rem] text-ink-400">{fa(f.mediaCount)} فایل</span>
                  </span>
                </button>
              ))}
            </div>
          )}

          {list.loading && list.items.length === 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
              {Array.from({ length: 10 }, (_, i) => (
                <div key={i} className="aspect-square animate-pulse rounded-xl bg-cream-200/70" />
              ))}
            </div>
          ) : list.items.length === 0 ? (
            <EmptyDrop onUpload={() => fileInput.current?.click()} filtered={!!query.q || !!query.type} />
          ) : view === 'grid' ? (
            <div className={cn('grid gap-3', picker ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5')}>
              {list.items.map((m) => (
                <MediaTile
                  key={m.id}
                  m={m}
                  selected={selected.includes(m.id)}
                  focused={focusId === m.id}
                  picker={picker}
                  onClick={(e) => onItemClick(m, e)}
                  onDoubleClick={() => picker && choose([m])}
                  onCheck={() => toggleCheck(m.id)}
                  dragIds={selected.includes(m.id) ? selected : [m.id]}
                />
              ))}
            </div>
          ) : (
            <MediaRows items={list.items} selected={selected} focusId={focusId} onClick={onItemClick} onCheck={toggleCheck} picker={picker} />
          )}

          {list.hasMore && (
            <div className="mt-5 flex justify-center">
              <button type="button" onClick={() => void list.loadMore()} disabled={list.loading} className={adminBtn('outline', 'sm')}>
                {list.loading && <Loader2 className="size-3.5 animate-spin" />}
                نمایش موارد بیشتر
              </button>
            </div>
          )}
        </div>

        {picker && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line-soft bg-cream-50/70 px-4 py-3">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
              {selectedItems.slice(0, 6).map((m) => (
                <span key={m.id} className="relative size-9 shrink-0 overflow-hidden rounded-lg border border-white bg-cream-200 shadow-sm">
                  <Thumb m={m} sizes="40px" />
                </span>
              ))}
              <span className="ms-1 text-[0.75rem] text-ink-500">{selected.length ? `${fa(selected.length)} مورد انتخاب شده` : multiple ? 'یک یا چند فایل را انتخاب کنید' : 'یک فایل را انتخاب کنید'}</span>
            </div>
            <button type="button" onClick={onCancel} className={adminBtn('ghost')}>
              انصراف
            </button>
            <button type="button" onClick={() => choose()} disabled={!selected.length} className={adminBtn('primary')}>
              <Check className="size-4" />
              {chooseLabel}
            </button>
          </div>
        )}
      </div>

      {/* ── details ── */}
      <aside data-tour={tour('media-details')} className={cn('hidden shrink-0 border-s border-line-soft xl:flex xl:flex-col', picker ? 'w-[280px]' : 'w-[320px]')}>
        {focused ? (
          <DetailsPanel key={focused.id} item={focused} folders={folders} onSaved={updateItem} onDelete={() => void deleteItems([focused.id])} onMoved={() => void list.reload()} compact={picker} />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-cream-100 text-ink-300">
              <ImageIcon className="size-5" strokeWidth={1.6} />
            </span>
            <p className="text-[0.8125rem] font-medium text-ink-700">جزئیات فایل</p>
            <p className="mt-1 text-[0.6875rem] leading-5 text-ink-400">روی یک فایل کلیک کنید تا پیش‌نمایش، نشانی و اطلاعات آن را ببینید و ویرایش کنید.</p>
          </div>
        )}
      </aside>
      <Modal open={detailsSheet && !!focused} onClose={() => setDetailsSheet(false)} size="md" bare className="xl:hidden">
        {focused && (
          <DetailsPanel key={focused.id} item={focused} folders={folders} onSaved={updateItem} onDelete={() => { setDetailsSheet(false); void deleteItems([focused.id]); }} onMoved={() => void list.reload()} compact={false} />
        )}
      </Modal>

      {/* drop overlay */}
      <AnimatePresence>
        {dragOver && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-2 z-20 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sage-400 bg-sage-50/90 backdrop-blur-sm"
          >
            <UploadCloud className="size-10 text-sage-600" strokeWidth={1.5} />
            <p className="mt-3 text-[0.9375rem] font-semibold text-ink-900">فایل‌ها را رها کنید</p>
            <p className="mt-1 text-[0.75rem] text-ink-500">بارگذاری در {currentFolder ? `پوشهٔ «${currentFolder.name}»` : 'ریشهٔ رسانه'}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <FolderDialog
        state={folderDialog}
        folders={folders}
        onClose={() => setFolderDialog(null)}
        onSaved={(created) => {
          void reloadFolders();
          if (created) openFolder(created.id);
          else void list.reload();
        }}
      />
      <MoveDialog
        open={moveOpen}
        folders={folders}
        count={selected.length}
        onClose={() => setMoveOpen(false)}
        onMove={(fid) => {
          setMoveOpen(false);
          void moveItems(selected, fid);
        }}
      />
    </div>
  );
}

/* ───────────────────────── folder tree ───────────────────────── */

function TreeRow({
  icon,
  label,
  active,
  onClick,
  depth,
  count,
  toggle,
  menu,
  onDropIds,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  depth: number;
  count?: number;
  toggle?: React.ReactNode;
  menu?: React.ReactNode;
  onDropIds?: (ids: number[]) => void;
}) {
  const [over, setOver] = React.useState(false);
  return (
    <div
      className={cn(
        'group relative flex items-center rounded-lg transition-colors',
        active ? 'bg-white text-ink-900 shadow-[0_1px_2px_rgba(48,44,41,.08)]' : 'text-ink-500 hover:bg-white/70 hover:text-ink-900',
        over && 'bg-sage-100 ring-1 ring-sage-400',
      )}
      style={{ paddingInlineStart: depth * 14 }}
      onDragOver={(e) => {
        if (onDropIds && e.dataTransfer.types.includes('application/x-media-ids')) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        setOver(false);
        const raw = e.dataTransfer.getData('application/x-media-ids');
        if (raw && onDropIds) {
          e.preventDefault();
          onDropIds(JSON.parse(raw) as number[]);
        }
      }}
    >
      <span className="flex w-5 shrink-0 justify-center">{toggle}</span>
      <button type="button" onClick={onClick} className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pe-1 text-start text-[0.75rem]">
        <span className={cn('shrink-0', active ? 'text-sage-600' : 'text-ink-300')}>{icon}</span>
        <span className="truncate">{label}</span>
        {count !== undefined && count > 0 && <span className="ms-auto text-[0.625rem] tabular-nums text-ink-300 group-hover:hidden">{fa(count)}</span>}
      </button>
      {menu}
    </div>
  );
}

function FolderBranch({
  node,
  active,
  onOpen,
  onEdit,
  onAddChild,
  onDelete,
  onDropIds,
}: {
  node: FolderNode;
  active: FolderKey;
  onOpen: (k: FolderKey) => void;
  onEdit: (f: FolderDTO) => void;
  onAddChild: (f: FolderDTO) => void;
  onDelete: (f: FolderDTO) => void;
  onDropIds: (ids: number[], folderId: number) => void;
}) {
  const [open, setOpen] = React.useState(node.depth < 1);
  const [menu, setMenu] = React.useState(false);
  const isActive = active === node.id;
  return (
    <div>
      <TreeRow
        depth={node.depth}
        active={isActive}
        onClick={() => {
          onOpen(node.id);
          setOpen(true);
        }}
        icon={isActive ? <FolderOpen className="size-4" strokeWidth={1.7} /> : <Folder className="size-4" strokeWidth={1.7} />}
        label={node.name}
        count={node.mediaCount}
        onDropIds={(ids) => onDropIds(ids, node.id)}
        toggle={
          node.children.length > 0 ? (
            <button type="button" onClick={() => setOpen((v) => !v)} aria-label={open ? 'بستن' : 'باز کردن'} aria-expanded={open} className="flex size-5 items-center justify-center rounded text-ink-300 hover:text-ink-700">
              <ChevronDown className={cn('size-3.5 transition-transform', !open && 'rotate-90')} />
            </button>
          ) : null
        }
        menu={
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenu((v) => !v)}
              aria-label={`گزینه‌های پوشهٔ ${node.name}`}
              className={cn('me-0.5 flex size-6 items-center justify-center rounded-md text-ink-400 hover:bg-cream-200 hover:text-ink-900', menu ? 'flex' : 'hidden group-hover:flex focus:flex')}
            >
              <MoreHorizontal className="size-3.5" />
            </button>
            {menu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
                <div className="absolute end-0 top-7 z-40 w-40 overflow-hidden rounded-xl border border-line-soft bg-white p-1 shadow-lift">
                  {[
                    { label: 'زیرپوشهٔ جدید', icon: FolderPlus, fn: () => onAddChild(node) },
                    { label: 'ویرایش / انتقال', icon: Pencil, fn: () => onEdit(node) },
                    { label: 'حذف پوشه', icon: Trash2, fn: () => onDelete(node), danger: true },
                  ].map((a) => (
                    <button
                      key={a.label}
                      type="button"
                      onClick={() => {
                        setMenu(false);
                        a.fn();
                      }}
                      className={cn('flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[0.75rem]', a.danger ? 'text-blush-500 hover:bg-blush-100' : 'text-ink-700 hover:bg-cream-100')}
                    >
                      <a.icon className="size-3.5" />
                      {a.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        }
      />
      {open && node.children.map((c) => <FolderBranch key={c.id} node={c} active={active} onOpen={onOpen} onEdit={onEdit} onAddChild={onAddChild} onDelete={onDelete} onDropIds={onDropIds} />)}
    </div>
  );
}

/* ───────────────────────── tiles ───────────────────────── */

const KIND_ICON: Record<MediaKind, React.ElementType> = { image: ImageIcon, video: Film, audio: FileAudio, document: FileText, other: FileText };

export function Thumb({ m, sizes = '220px', className }: { m: MediaDTO; sizes?: string; className?: string }) {
  if (m.type === 'image')
    return (
      <Image
        src={m.url}
        alt={m.alt || m.fileName}
        fill
        sizes={sizes}
        className={cn('object-cover', className)}
        placeholder={m.blur ? 'blur' : 'empty'}
        blurDataURL={m.blur ?? undefined}
        unoptimized={m.extension === 'gif'}
        draggable={false}
      />
    );
  const Icon = KIND_ICON[m.type];
  return (
    <span className={cn('flex size-full flex-col items-center justify-center gap-1.5 bg-gradient-to-b from-cream-100 to-cream-200 text-ink-400', className)}>
      <Icon className="size-7" strokeWidth={1.4} />
      <span className="rounded bg-white/70 px-1.5 font-mono text-[0.5625rem] uppercase text-ink-500">{m.extension}</span>
    </span>
  );
}

function MediaTile({
  m,
  selected,
  focused,
  picker,
  onClick,
  onDoubleClick,
  onCheck,
  dragIds,
}: {
  m: MediaDTO;
  selected: boolean;
  focused: boolean;
  picker: boolean;
  onClick: (e: React.MouseEvent) => void;
  onDoubleClick: () => void;
  onCheck: () => void;
  dragIds: number[];
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={m.fileName}
      draggable={!picker}
      onDragStart={(e) => {
        e.dataTransfer.setData('application/x-media-ids', JSON.stringify(dragIds));
        e.dataTransfer.effectAllowed = 'move';
      }}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(e as unknown as React.MouseEvent);
        }
      }}
      className={cn(
        'group relative cursor-pointer select-none overflow-hidden rounded-xl border bg-white outline-none transition-[border-color,box-shadow] focus-visible:ring-2 focus-visible:ring-sage-400',
        selected ? 'border-sage-500 ring-2 ring-sage-400/60' : focused ? 'border-ink-300' : 'border-line-soft hover:border-ink-200',
      )}
    >
      <div className="relative aspect-square bg-cream-100">
        <Thumb m={m} />
        {m.type === 'video' && (
          <span className="absolute bottom-1.5 start-1.5 rounded-md bg-ink-900/70 px-1.5 py-0.5 text-[0.5625rem] text-cream-50 backdrop-blur">ویدیو</span>
        )}
        <span
          role="checkbox"
          aria-checked={selected}
          aria-label="انتخاب"
          onClick={(e) => {
            if (picker) return;
            e.stopPropagation();
            onCheck();
          }}
          className={cn(
            'absolute end-1.5 top-1.5 flex size-6 items-center justify-center rounded-full border-2 transition-all',
            selected ? 'border-sage-500 bg-sage-500 text-white' : 'border-white/90 bg-ink-900/15 text-transparent opacity-0 group-hover:opacity-100',
          )}
        >
          <Check className="size-3.5" strokeWidth={3} />
        </span>
      </div>
      <div className="px-2 py-1.5">
        <p className="truncate text-[0.6875rem] font-medium text-ink-800" dir="ltr" title={m.fileName}>
          {m.fileName}
        </p>
        <p className="text-[0.5625rem] text-ink-400">
          {m.width && m.height ? `${fa(m.width)}×${fa(m.height)} · ` : ''}
          {formatBytes(m.size)}
        </p>
      </div>
    </div>
  );
}

function MediaRows({
  items,
  selected,
  focusId,
  onClick,
  onCheck,
  picker,
}: {
  items: MediaDTO[];
  selected: number[];
  focusId: number | null;
  onClick: (m: MediaDTO, e: React.MouseEvent) => void;
  onCheck: (id: number) => void;
  picker: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-line-soft">
      {items.map((m) => (
        <div
          key={m.id}
          onClick={(e) => onClick(m, e)}
          className={cn(
            'flex cursor-pointer items-center gap-3 border-b border-line-soft px-3 py-2 last:border-0',
            selected.includes(m.id) ? 'bg-sage-50' : focusId === m.id ? 'bg-cream-100' : 'hover:bg-cream-50',
          )}
        >
          {!picker && (
            <input
              type="checkbox"
              checked={selected.includes(m.id)}
              onClick={(e) => e.stopPropagation()}
              onChange={() => onCheck(m.id)}
              className="size-4 accent-[#71816B]"
              aria-label={`انتخاب ${m.fileName}`}
            />
          )}
          <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-cream-100">
            <Thumb m={m} sizes="48px" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[0.75rem] font-medium text-ink-800" dir="ltr">
              {m.fileName}
            </span>
            <span className="block truncate font-mono text-[0.625rem] text-ink-300" dir="ltr">
              {m.url}
            </span>
          </span>
          <span className="hidden w-16 text-[0.6875rem] text-ink-500 sm:block">{KIND_LABEL[m.type]}</span>
          <span className="hidden w-20 text-[0.6875rem] tabular-nums text-ink-500 sm:block">{formatBytes(m.size)}</span>
          <span className="hidden w-24 text-[0.6875rem] text-ink-400 lg:block">{fDate(m.createdAt)}</span>
        </div>
      ))}
    </div>
  );
}

function EmptyDrop({ onUpload, filtered }: { onUpload: () => void; filtered: boolean }) {
  return (
    <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line px-6 text-center">
      <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-cream-100 text-ink-300">
        <UploadCloud className="size-6" strokeWidth={1.5} />
      </span>
      <p className="text-[0.875rem] font-medium text-ink-800">{filtered ? 'فایلی با این مشخصات پیدا نشد' : 'این پوشه خالی است'}</p>
      <p className="mt-1 max-w-[40ch] text-[0.75rem] leading-6 text-ink-400">فایل‌ها را به اینجا بکشید یا دکمهٔ بارگذاری را بزنید. تصاویر، ویدیو، صوت و PDF پشتیبانی می‌شوند.</p>
      <button type="button" onClick={onUpload} className={cn(adminBtn('outline', 'sm'), 'mt-5')}>
        <UploadCloud className="size-4" />
        انتخاب فایل
      </button>
    </div>
  );
}

function UploadQueue({ tasks, onClear }: { tasks: ReturnType<typeof useUploader>['tasks']; onClear: () => void }) {
  const active = tasks.filter((t) => t.status === 'uploading' || t.status === 'queued').length;
  return (
    <div className="border-b border-line-soft bg-cream-50/60 px-3 py-2.5 sm:px-4">
      <div className="mb-1.5 flex items-center justify-between">
        <p className="text-[0.6875rem] font-medium text-ink-600">{active ? `در حال بارگذاری ${fa(active)} فایل…` : 'بارگذاری‌ها'}</p>
        {!active && (
          <button type="button" onClick={onClear} className="text-[0.625rem] text-ink-400 hover:text-ink-800">
            پاک کردن
          </button>
        )}
      </div>
      <ul className="max-h-32 space-y-1.5 overflow-y-auto">
        {tasks.map((t) => (
          <li key={t.key} className="flex items-center gap-2 text-[0.6875rem]">
            <span className="w-40 truncate text-ink-700 sm:w-56" dir="ltr">
              {t.name}
            </span>
            <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-cream-200">
              <span
                className={cn('absolute inset-y-0 start-0 rounded-full transition-[width] duration-300', t.status === 'error' ? 'bg-blush-300' : t.status === 'done' ? 'bg-sage-500' : 'bg-ink-700')}
                style={{ width: `${t.status === 'error' ? 100 : t.progress}%` }}
              />
            </span>
            <span className={cn('w-36 truncate text-end', t.status === 'error' ? 'text-blush-500' : 'text-ink-400')} title={t.error}>
              {t.status === 'error' ? t.error : t.status === 'done' ? 'انجام شد' : t.status === 'queued' ? 'در صف' : `${fa(t.progress)}٪`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────────────────── details ───────────────────────── */

function DetailsPanel({
  item,
  folders,
  onSaved,
  onDelete,
  onMoved,
  compact,
}: {
  item: MediaDTO;
  folders: FolderDTO[];
  onSaved: (m: MediaDTO) => void;
  onDelete: () => void;
  onMoved: () => void;
  compact: boolean;
}) {
  const notify = useUi((s) => s.notify);
  const usage = useMediaDetails(item.id);
  const stem = item.fileName.replace(/\.[^.]+$/, '');
  const [form, setForm] = React.useState({ name: stem, alt: item.alt, title: item.title, caption: item.caption, folder: item.folderId === null ? 'root' : String(item.folderId) });
  const [saving, setSaving] = React.useState(false);
  const tree = React.useMemo(() => flatTree(buildTree(folders)), [folders]);
  const dirty = form.name !== stem || form.alt !== item.alt || form.title !== item.title || form.caption !== item.caption || form.folder !== (item.folderId === null ? 'root' : String(item.folderId));
  const absolute = typeof window !== 'undefined' ? `${window.location.origin}${item.url}` : item.url;

  const save = async () => {
    setSaving(true);
    const body: Record<string, unknown> = { alt: form.alt, title: form.title, caption: form.caption };
    if (form.name !== stem) body.fileName = form.name;
    const moving = form.folder !== (item.folderId === null ? 'root' : String(item.folderId));
    if (moving) body.folderId = form.folder;
    const r = await api<{ item: MediaDTO }>(`/api/admin/media/${item.id}`, { method: 'PATCH', json: body });
    setSaving(false);
    notify(r.message, r.ok ? 'success' : 'error');
    if (r.ok && r.data.item) {
      onSaved(r.data.item);
      if (moving) onMoved();
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(absolute);
      notify('نشانی فایل کپی شد.', 'success');
    } catch {
      notify('کپی انجام نشد؛ نشانی را دستی انتخاب کنید.', 'error');
    }
  };

  const rows: [string, React.ReactNode][] = [
    ['نوع', `${KIND_LABEL[item.type]} (${item.extension.toUpperCase()})`],
    ['حجم', formatBytes(item.size)],
    ...(item.width && item.height ? ([['ابعاد', `${fa(item.width)} × ${fa(item.height)} پیکسل`]] as [string, React.ReactNode][]) : []),
    ['تاریخ بارگذاری', fDate(item.createdAt)],
    ['نام اصلی', <span key="o" dir="ltr" className="break-all">{item.originalName}</span>],
  ];

  return (
    <div className="admin-scroll-light flex h-full flex-col overflow-y-auto">
      <div className="relative aspect-[4/3] shrink-0 bg-[conic-gradient(#f5ede6_25%,#fffcf9_0_50%,#f5ede6_0_75%,#fffcf9_0)] bg-[length:16px_16px]">
        {item.type === 'video' ? (
          <video src={item.url} controls preload="metadata" className="size-full bg-ink-900 object-contain" />
        ) : item.type === 'audio' ? (
          <div className="flex size-full items-center justify-center p-4">
            <audio src={item.url} controls className="w-full" />
          </div>
        ) : item.type === 'image' ? (
          <Image src={item.url} alt={item.alt} fill sizes="320px" className="object-contain" unoptimized={item.extension === 'gif'} />
        ) : (
          <Thumb m={item} />
        )}
      </div>

      <div className="space-y-4 p-4">
        <div>
          <p className="mb-1 text-[0.6875rem] text-ink-400">نشانی فایل</p>
          <div className="flex items-center gap-1 rounded-xl border border-line bg-cream-50 p-1 ps-2.5">
            <span className="min-w-0 flex-1 truncate font-mono text-[0.625rem] text-ink-600" dir="ltr" title={absolute}>
              {item.url}
            </span>
            <button type="button" onClick={copy} className={adminBtn('soft', 'xs')}>
              <Copy className="size-3" />
              کپی
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-[0.6875rem] font-medium text-ink-600">نام فایل (در نشانی)</span>
            <span className="flex items-center rounded-xl border border-line bg-white focus-within:border-sage-400" dir="ltr">
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '-') }))}
                disabled={item.disk !== 's3'}
                className="h-9 min-w-0 flex-1 rounded-xl bg-transparent px-2.5 font-mono text-[0.6875rem] outline-none disabled:text-ink-400"
              />
              <span className="pe-2.5 font-mono text-[0.6875rem] text-ink-300">.{item.extension}</span>
            </span>
          </label>
          {!compact && (
            <label className="block">
              <span className="mb-1 block text-[0.6875rem] font-medium text-ink-600">پوشه</span>
              <select value={form.folder} onChange={(e) => setForm((f) => ({ ...f, folder: e.target.value }))} className={cn(adminInput, 'h-9 text-[0.75rem]')}>
                <option value="root">ریشه</option>
                {tree.map((f) => (
                  <option key={f.id} value={f.id}>
                    {'— '.repeat(f.depth + 1)}
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {item.type === 'image' && (
            <label className="block">
              <span className="mb-1 block text-[0.6875rem] font-medium text-ink-600">متن جایگزین (alt)</span>
              <input value={form.alt} onChange={(e) => setForm((f) => ({ ...f, alt: e.target.value }))} maxLength={255} className={cn(adminInput, 'h-9 text-[0.75rem]')} placeholder="توضیح کوتاه تصویر برای سئو و دسترس‌پذیری" />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-[0.6875rem] font-medium text-ink-600">عنوان</span>
            <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} maxLength={255} className={cn(adminInput, 'h-9 text-[0.75rem]')} />
          </label>
          {!compact && (
            <label className="block">
              <span className="mb-1 block text-[0.6875rem] font-medium text-ink-600">توضیح</span>
              <textarea value={form.caption} onChange={(e) => setForm((f) => ({ ...f, caption: e.target.value }))} maxLength={1000} rows={2} className={cn(adminInput, 'h-auto py-2 text-[0.75rem] leading-6')} />
            </label>
          )}
          <button type="button" onClick={save} disabled={!dirty || saving} className={cn(adminBtn('primary', 'sm'), 'w-full')}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            ذخیرهٔ تغییرات
          </button>
          {form.name !== stem && <p className="text-[0.625rem] leading-5 text-ink-400">با تغییر نام یا پوشه، نشانی فایل عوض می‌شود؛ پیوندهای داخل متن‌های سایت خودکار به‌روز می‌شوند.</p>}
        </div>

        <dl className="space-y-1.5 border-t border-line-soft pt-3 text-[0.6875rem]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex gap-2">
              <dt className="w-24 shrink-0 text-ink-400">{k}</dt>
              <dd className="min-w-0 text-ink-700">{v}</dd>
            </div>
          ))}
        </dl>

        {!compact && (
          <div className="border-t border-line-soft pt-3">
            <p className="mb-1.5 text-[0.6875rem] font-medium text-ink-600">محل استفاده</p>
            {!usage ? (
              <p className="text-[0.6875rem] text-ink-300">در حال بررسی…</p>
            ) : usage.products.length + usage.categories.length + usage.posts.length === 0 ? (
              <p className="text-[0.6875rem] text-ink-400">در هیچ بخشی استفاده نشده است.</p>
            ) : (
              <ul className="space-y-1 text-[0.6875rem]">
                {usage.products.map((p) => (
                  <li key={`p${p.id}${p.as}`}>
                    <a href={`/admins/products/${p.id}`} className="text-sage-700 hover:underline">
                      محصول «{p.name}»
                    </a>
                    <span className="text-ink-300"> — {p.as === 'gallery' ? 'گالری' : p.as === 'video' ? 'ویدیو' : 'متن توضیحات'}</span>
                  </li>
                ))}
                {usage.categories.map((c) => (
                  <li key={`c${c.id}`} className="text-ink-600">
                    دستهٔ «{c.name}»
                  </li>
                ))}
                {usage.posts.map((p) => (
                  <li key={`b${p.id}${p.as}`}>
                    <a href={`/admins/blog/posts/${p.id}`} className="text-sage-700 hover:underline">
                      نوشتهٔ «{p.title}»
                    </a>
                    <span className="text-ink-300"> — {p.as === 'cover' ? 'تصویر شاخص' : 'داخل متن'}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {!compact && (
          <button type="button" onClick={onDelete} className={cn(adminBtn('danger', 'sm'), 'w-full')}>
            <Trash2 className="size-3.5" />
            حذف فایل
          </button>
        )}
      </div>
    </div>
  );
}

/* ───────────────────────── dialogs ───────────────────────── */

function FolderDialog({
  state,
  folders,
  onClose,
  onSaved,
}: {
  state: { mode: 'create' | 'edit'; folder?: FolderDTO; parentId: number | null } | null;
  folders: FolderDTO[];
  onClose: () => void;
  onSaved: (created?: FolderDTO) => void;
}) {
  const notify = useUi((s) => s.notify);
  const [name, setName] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [parent, setParent] = React.useState('root');
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const tree = React.useMemo(() => flatTree(buildTree(folders)), [folders]);

  React.useEffect(() => {
    if (!state) return;
    setName(state.folder?.name ?? '');
    setSlug(state.folder?.slug ?? '');
    setParent(state.parentId === null ? 'root' : String(state.parentId));
    setSlugTouched(!!state.folder);
    setErrors({});
  }, [state]);

  const autoSlug = (v: string) =>
    v
      .toLowerCase()
      .replace(/[\s_.]+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  const parentFolder = folders.find((f) => String(f.id) === parent);
  const preview = `/${parentFolder ? `${parentFolder.path}/` : ''}${slug || '…'}/`;
  const editing = state?.mode === 'edit' ? state.folder : undefined;
  const invalidParents = new Set(editing ? folders.filter((f) => f.id === editing.id || f.path.startsWith(`${editing.path}/`)).map((f) => f.id) : []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const body = { name, slug, parentId: parent };
    const r = editing
      ? await api(`/api/admin/media/folders/${editing.id}`, { method: 'PATCH', json: body })
      : await api<{ folder: FolderDTO }>('/api/admin/media/folders', { method: 'POST', json: body });
    setSaving(false);
    notify(r.message, r.ok ? 'success' : 'error');
    if (!r.ok) {
      setErrors(((r.data as { errors?: Record<string, string> }).errors ?? {}) as Record<string, string>);
      return;
    }
    onClose();
    onSaved(editing ? undefined : (r.data as { folder: FolderDTO }).folder);
  };

  return (
    <Modal
      open={!!state}
      onClose={onClose}
      size="sm"
      locked={saving}
      title={editing ? 'ویرایش پوشه' : 'پوشهٔ جدید'}
      description={editing ? 'تغییر نامک یا محل پوشه، نشانی همهٔ فایل‌های داخل آن را به‌روز می‌کند.' : 'نامک لاتین بخشی از نشانی فایل‌ها می‌شود.'}
      icon={<FolderPlus className="size-[18px]" strokeWidth={1.8} />}
    >
      <form onSubmit={submit} className="space-y-3.5">
        <label className="block" data-tour="folder-name">
          <span className="mb-1.5 block text-[0.75rem] font-medium text-ink-700">نام پوشه</span>
          <input
            data-autofocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(autoSlug(e.target.value));
            }}
            maxLength={100}
            required
            className={adminInput}
            placeholder="مثلاً: تصاویر محصولات"
            aria-invalid={!!errors.name || undefined}
          />
          {errors.name && <span className="mt-1 block text-[0.6875rem] text-blush-500">{errors.name}</span>}
        </label>
        <label className="block" data-tour="folder-slug">
          <span className="mb-1.5 block text-[0.75rem] font-medium text-ink-700">نامک (لاتین)</span>
          <input
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(autoSlug(e.target.value));
            }}
            dir="ltr"
            required
            maxLength={100}
            className={cn(adminInput, 'text-left font-mono')}
            placeholder="product-images"
            aria-invalid={!!errors.slug || undefined}
          />
          {errors.slug ? <span className="mt-1 block text-[0.6875rem] text-blush-500">{errors.slug}</span> : <span className="mt-1 block font-mono text-[0.625rem] text-ink-300" dir="ltr">{preview}</span>}
        </label>
        <label className="block" data-tour="folder-parent">
          <span className="mb-1.5 block text-[0.75rem] font-medium text-ink-700">داخل پوشهٔ</span>
          <select value={parent} onChange={(e) => setParent(e.target.value)} className={adminInput}>
            <option value="root">ریشه</option>
            {tree.map((f) => (
              <option key={f.id} value={f.id} disabled={invalidParents.has(f.id)}>
                {'— '.repeat(f.depth + 1)}
                {f.name}
              </option>
            ))}
          </select>
        </label>
        <div data-tour="folder-submit" className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={adminBtn('ghost')}>
            انصراف
          </button>
          <button type="submit" disabled={saving || !name.trim() || !slug} className={adminBtn('primary')}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            {editing ? 'ذخیره' : 'ساخت پوشه'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function MoveDialog({ open, folders, count, onClose, onMove }: { open: boolean; folders: FolderDTO[]; count: number; onClose: () => void; onMove: (folderId: number | null) => void }) {
  const tree = React.useMemo(() => flatTree(buildTree(folders)), [folders]);
  const [target, setTarget] = React.useState<number | null>(null);
  return (
    <Modal open={open} onClose={onClose} size="sm" title={`انتقال ${fa(count)} فایل`} description="پوشهٔ مقصد را انتخاب کنید." icon={<FolderInput className="size-[18px]" strokeWidth={1.8} />}>
      <div className="max-h-[50vh] space-y-0.5 overflow-y-auto rounded-xl border border-line-soft p-1.5">
        {[{ id: null as number | null, name: 'ریشه', depth: -1 }, ...tree].map((f) => (
          <button
            key={f.id ?? 'root'}
            type="button"
            onClick={() => setTarget(f.id)}
            className={cn('flex w-full items-center gap-2 rounded-lg py-2 pe-2 text-start text-[0.75rem]', target === f.id ? 'bg-sage-100 text-ink-900' : 'text-ink-600 hover:bg-cream-100')}
            style={{ paddingInlineStart: 8 + (f.depth + 1) * 14 }}
          >
            {f.id === null ? <HardDrive className="size-4 text-ink-400" /> : <Folder className="size-4 text-sage-600" />}
            {f.name}
            {target === f.id && <Check className="ms-auto size-4 text-sage-700" />}
          </button>
        ))}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onClose} className={adminBtn('ghost')}>
          انصراف
        </button>
        <button type="button" onClick={() => onMove(target)} className={adminBtn('primary')}>
          انتقال
        </button>
      </div>
    </Modal>
  );
}
