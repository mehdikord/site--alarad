import { adminApi } from '@/lib/auth/admin';
import { createFolder, listFolders } from '@/lib/media/service';
import { folderParam, handleError, json, readJson } from '@/lib/media/api';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await adminApi(req);
  if (auth instanceof Response) return auth;
  try {
    return json({ ok: true, folders: await listFolders() });
  } catch (e) {
    return handleError(e, 'folders:list');
  }
}

/** POST { name, slug?, parentId? } */
export async function POST(req: Request) {
  const auth = await adminApi(req);
  if (auth instanceof Response) return auth;
  const body = await readJson<{ name?: unknown; slug?: unknown; parentId?: unknown }>(req);
  const parent = folderParam(body?.parentId);
  if (!body || parent === undefined || parent === 'all') return json({ ok: false, message: 'درخواست نامعتبر است.' }, 400);
  try {
    const folder = await createFolder({
      name: typeof body.name === 'string' ? body.name : '',
      slug: typeof body.slug === 'string' ? body.slug : undefined,
      parentId: parent,
    });
    return json({ ok: true, folder, message: `پوشهٔ «${folder.name}» ساخته شد.` });
  } catch (e) {
    return handleError(e, 'folders:create');
  }
}
