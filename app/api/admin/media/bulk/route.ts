import { adminApi } from '@/lib/auth/admin';
import { deleteMedia, moveMedia } from '@/lib/media/service';
import { folderParam, handleError, idList, json, readJson } from '@/lib/media/api';

export const dynamic = 'force-dynamic';

const fa = (n: number) => new Intl.NumberFormat('fa-IR').format(n);

/** POST { action: 'move' | 'delete', ids: number[], folderId?, force? } */
export async function POST(req: Request) {
  const auth = await adminApi(req);
  if (auth instanceof Response) return auth;
  const body = await readJson<{ action?: string; ids?: unknown; folderId?: unknown; force?: unknown }>(req);
  const ids = idList(body?.ids);
  if (!body || !ids.length) return json({ ok: false, message: 'هیچ فایلی انتخاب نشده است.' }, 400);
  try {
    if (body.action === 'move') {
      const folder = folderParam(body.folderId);
      if (folder === undefined || folder === 'all') return json({ ok: false, message: 'پوشهٔ مقصد نامعتبر است.' }, 400);
      const res = await moveMedia(ids, folder);
      return json({
        ok: res.errors.length === 0,
        message: res.errors.length ? `${fa(res.moved)} فایل منتقل شد؛ ${fa(res.errors.length)} فایل منتقل نشد.` : `${fa(res.moved)} فایل منتقل شد.`,
        ...res,
      });
    }
    if (body.action === 'delete') {
      const res = await deleteMedia(ids, body.force === true);
      const msg = [res.deleted.length ? `${fa(res.deleted.length)} فایل حذف شد.` : '', res.blocked.length ? `${fa(res.blocked.length)} فایل به‌دلیل استفاده حذف نشد.` : '']
        .filter(Boolean)
        .join(' ');
      return json({ ok: res.blocked.length === 0, message: msg || 'تغییری انجام نشد.', ...res }, res.deleted.length || !res.blocked.length ? 200 : 409);
    }
    return json({ ok: false, message: 'عملیات نامعتبر است.' }, 400);
  } catch (e) {
    return handleError(e, 'media:bulk');
  }
}
