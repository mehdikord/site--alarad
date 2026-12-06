import { toId } from '@/lib/db';
import { adminApi } from '@/lib/auth/admin';
import { deleteFolder, updateFolder } from '@/lib/media/service';
import { folderParam, handleError, json, readJson } from '@/lib/media/api';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };
const fa = (n: number) => new Intl.NumberFormat('fa-IR').format(n);

/** PATCH { name?, slug?, parentId? } — renaming the slug or moving relocates every file inside */
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await adminApi(req);
  if (auth instanceof Response) return auth;
  const id = toId((await params).id);
  const body = await readJson<{ name?: unknown; slug?: unknown; parentId?: unknown }>(req);
  if (!id || !body) return json({ ok: false, message: 'درخواست نامعتبر است.' }, 400);
  let parentId: bigint | null | undefined;
  if ('parentId' in body) {
    const p = folderParam(body.parentId);
    if (p === undefined || p === 'all') return json({ ok: false, message: 'پوشهٔ مقصد نامعتبر است.' }, 400);
    parentId = p;
  }
  try {
    const res = await updateFolder(id, {
      name: typeof body.name === 'string' ? body.name : undefined,
      slug: typeof body.slug === 'string' ? body.slug : undefined,
      parentId,
    });
    const message = res.failed
      ? `پوشه ذخیره شد، اما ${fa(res.failed)} فایل جابه‌جا نشد؛ دوباره تلاش کنید.`
      : res.moved
        ? `پوشه ذخیره شد و نشانی ${fa(res.moved)} فایل به‌روز شد.`
        : 'پوشه ذخیره شد.';
    return json({ ok: res.failed === 0, message, ...res }, res.failed ? 207 : 200);
  } catch (e) {
    return handleError(e, 'folders:update');
  }
}

export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await adminApi(req);
  if (auth instanceof Response) return auth;
  const id = toId((await params).id);
  if (!id) return json({ ok: false, message: 'شناسه نامعتبر است.' }, 400);
  try {
    await deleteFolder(id);
    return json({ ok: true, message: 'پوشه حذف شد.' });
  } catch (e) {
    return handleError(e, 'folders:delete');
  }
}
