import { toId } from '@/lib/db';
import { adminApi } from '@/lib/auth/admin';
import { deleteMedia, getMedia, mediaUsage, moveMedia, renameMedia, toMediaDTO, updateMediaMeta } from '@/lib/media/service';
import { folderParam, handleError, json, readJson } from '@/lib/media/api';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/** GET → file + where it is used */
export async function GET(req: Request, { params }: Ctx) {
  const auth = await adminApi(req);
  if (auth instanceof Response) return auth;
  const id = toId((await params).id);
  if (!id) return json({ ok: false, message: 'شناسه نامعتبر است.' }, 400);
  try {
    const [m, usage] = await Promise.all([getMedia(id), mediaUsage(id)]);
    return json({ ok: true, item: toMediaDTO(m), usage });
  } catch (e) {
    return handleError(e, 'media:show');
  }
}

/** PATCH { alt?, title?, caption?, fileName?, folderId? } */
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await adminApi(req);
  if (auth instanceof Response) return auth;
  const id = toId((await params).id);
  if (!id) return json({ ok: false, message: 'شناسه نامعتبر است.' }, 400);
  const body = await readJson(req);
  if (!body) return json({ ok: false, message: 'درخواست نامعتبر است.' }, 400);
  try {
    if ('alt' in body || 'title' in body || 'caption' in body) await updateMediaMeta(id, body);
    if (typeof body.fileName === 'string') await renameMedia(id, body.fileName.replace(/\.[a-z0-9]{2,5}$/i, ''));
    if ('folderId' in body) {
      const folder = folderParam(body.folderId);
      if (folder === undefined || folder === 'all') return json({ ok: false, message: 'پوشهٔ مقصد نامعتبر است.' }, 400);
      await moveMedia([id], folder);
    }
    return json({ ok: true, item: toMediaDTO(await getMedia(id)), message: 'تغییرات فایل ذخیره شد.' });
  } catch (e) {
    return handleError(e, 'media:update');
  }
}

/** DELETE ?force=1 (force only overrides inline-content references) */
export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await adminApi(req);
  if (auth instanceof Response) return auth;
  const id = toId((await params).id);
  if (!id) return json({ ok: false, message: 'شناسه نامعتبر است.' }, 400);
  const force = new URL(req.url).searchParams.get('force') === '1';
  try {
    const res = await deleteMedia([id], force);
    if (res.blocked.length) return json({ ok: false, message: `این فایل ${res.blocked[0].reason}`, blocked: res.blocked }, 409);
    return json({ ok: true, message: 'فایل حذف شد.', deleted: res.deleted });
  } catch (e) {
    return handleError(e, 'media:delete');
  }
}
