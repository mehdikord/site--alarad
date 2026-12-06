'use client';

import * as React from 'react';
import type { FolderDTO, MediaDTO, MediaKind, MediaUsage } from '@/lib/media/types';

/* ───────────────────────── fetch helper ───────────────────────── */

export interface ApiResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  message: string;
  data: T;
}

export async function api<T = Record<string, unknown>>(url: string, init?: RequestInit & { json?: unknown }): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      ...init,
      cache: 'no-store',
      headers: init?.json !== undefined ? { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } : init?.headers,
      body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
    });
    const data = (await res.json().catch(() => ({}))) as T & { ok?: boolean; message?: string };
    if (res.status === 401) window.location.href = `/admins/login?next=${encodeURIComponent(location.pathname)}`;
    return { ok: res.ok && data.ok !== false, status: res.status, message: data.message ?? (res.ok ? '' : 'خطا در ارتباط با سرور.'), data };
  } catch {
    return { ok: false, status: 0, message: 'ارتباط با سرور برقرار نشد.', data: {} as T };
  }
}

/* ───────────────────────── folders ───────────────────────── */

export function useFolders() {
  const [folders, setFolders] = React.useState<FolderDTO[]>([]);
  const [loaded, setLoaded] = React.useState(false);
  const reload = React.useCallback(async () => {
    const r = await api<{ folders: FolderDTO[] }>('/api/admin/media/folders');
    if (r.ok) setFolders(r.data.folders);
    setLoaded(true);
  }, []);
  React.useEffect(() => {
    void reload();
  }, [reload]);
  return { folders, loaded, reload };
}

export interface FolderNode extends FolderDTO {
  children: FolderNode[];
  depth: number;
}

export function buildTree(folders: FolderDTO[]): FolderNode[] {
  const byParent = new Map<number | null, FolderDTO[]>();
  for (const f of folders) byParent.set(f.parentId, [...(byParent.get(f.parentId) ?? []), f]);
  const walk = (parent: number | null, depth: number): FolderNode[] =>
    (byParent.get(parent) ?? []).sort((a, b) => a.name.localeCompare(b.name, 'fa')).map((f) => ({ ...f, depth, children: walk(f.id, depth + 1) }));
  return walk(null, 0);
}

/** flat, depth-first list for <select>s */
export function flatTree(nodes: FolderNode[]): FolderNode[] {
  return nodes.flatMap((n) => [n, ...flatTree(n.children)]);
}

/* ───────────────────────── listing ───────────────────────── */

export type FolderKey = number | 'root' | 'all';

export interface ListQuery {
  folder: FolderKey;
  q: string;
  type: MediaKind | '';
  sort: 'newest' | 'oldest' | 'name' | 'size';
}

export function useMediaList(query: ListQuery, take = 48) {
  const [items, setItems] = React.useState<MediaDTO[]>([]);
  const [page, setPage] = React.useState(1);
  const [pages, setPages] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const req = React.useRef(0);

  const load = React.useCallback(
    async (p: number, append: boolean) => {
      const id = ++req.current;
      setLoading(true);
      const sp = new URLSearchParams({ folder: String(query.folder), q: query.q, sort: query.sort, page: String(p), take: String(take) });
      if (query.type) sp.set('type', query.type);
      const r = await api<{ items: MediaDTO[]; total: number; pages: number }>(`/api/admin/media?${sp}`);
      if (id !== req.current) return;
      if (r.ok) {
        setItems((prev) => (append ? [...prev, ...r.data.items.filter((m) => !prev.some((x) => x.id === m.id))] : r.data.items));
        setPages(r.data.pages);
        setTotal(r.data.total);
        setPage(p);
      }
      setLoading(false);
    },
    [query.folder, query.q, query.type, query.sort, take],
  );

  React.useEffect(() => {
    const t = window.setTimeout(() => void load(1, false), query.q ? 280 : 0);
    return () => window.clearTimeout(t);
  }, [load, query.q]);

  return {
    items,
    setItems,
    total,
    setTotal,
    loading,
    hasMore: page < pages,
    loadMore: () => page < pages && load(page + 1, true),
    reload: () => load(1, false),
  };
}

/* ───────────────────────── uploads ───────────────────────── */

export interface UploadTask {
  key: string;
  name: string;
  size: number;
  progress: number;
  status: 'queued' | 'uploading' | 'done' | 'error';
  error?: string;
}

function uploadOne(file: File, folderId: number | null, onProgress: (p: number) => void) {
  return new Promise<{ ok: boolean; item?: MediaDTO; message: string }>((resolve) => {
    const fd = new FormData();
    fd.append('files', file);
    fd.append('folderId', folderId === null ? 'root' : String(folderId));
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/media');
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let json: { items?: MediaDTO[]; errors?: { message: string }[]; message?: string } = {};
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        /* non-JSON (proxy error) */
      }
      if (xhr.status === 401) window.location.href = '/admins/login';
      const item = json.items?.[0];
      resolve(item ? { ok: true, item, message: '' } : { ok: false, message: json.errors?.[0]?.message ?? json.message ?? (xhr.status === 413 ? 'حجم فایل بیش از حد مجاز است.' : 'بارگذاری ناموفق بود.') });
    };
    xhr.onerror = () => resolve({ ok: false, message: 'ارتباط با سرور قطع شد.' });
    xhr.send(fd);
  });
}

/** queue with per-file progress, 3 parallel uploads */
export function useUploader(onUploaded: (item: MediaDTO) => void) {
  const [tasks, setTasks] = React.useState<UploadTask[]>([]);
  const cb = React.useRef(onUploaded);
  cb.current = onUploaded;

  const patch = (key: string, p: Partial<UploadTask>) => setTasks((ts) => ts.map((t) => (t.key === key ? { ...t, ...p } : t)));

  const upload = React.useCallback(async (files: File[] | FileList, folderId: number | null) => {
    const list = Array.from(files);
    if (!list.length) return [];
    const batch = list.map((f, i) => ({ file: f, key: `${Date.now()}-${i}-${f.name}` }));
    setTasks((ts) => [...ts.filter((t) => t.status !== 'done'), ...batch.map(({ file, key }) => ({ key, name: file.name, size: file.size, progress: 0, status: 'queued' as const }))]);
    const done: MediaDTO[] = [];
    let cursor = 0;
    const worker = async () => {
      while (cursor < batch.length) {
        const { file, key } = batch[cursor++];
        patch(key, { status: 'uploading' });
        const r = await uploadOne(file, folderId, (p) => patch(key, { progress: p }));
        if (r.ok && r.item) {
          patch(key, { status: 'done', progress: 100 });
          done.push(r.item);
          cb.current(r.item);
        } else patch(key, { status: 'error', error: r.message });
      }
    };
    await Promise.all(Array.from({ length: Math.min(3, batch.length) }, worker));
    window.setTimeout(() => setTasks((ts) => ts.filter((t) => t.status !== 'done')), 2500);
    return done;
  }, []);

  return { tasks, upload, clear: () => setTasks((ts) => ts.filter((t) => t.status === 'uploading' || t.status === 'queued')) };
}

/* ───────────────────────── single item ───────────────────────── */

export function useMediaDetails(id: number | null) {
  const [usage, setUsage] = React.useState<MediaUsage | null>(null);
  React.useEffect(() => {
    setUsage(null);
    if (!id) return;
    let alive = true;
    void api<{ usage: MediaUsage }>(`/api/admin/media/${id}`).then((r) => alive && r.ok && setUsage(r.data.usage));
    return () => {
      alive = false;
    };
  }, [id]);
  return usage;
}
