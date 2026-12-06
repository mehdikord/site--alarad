import { adminApi } from '@/lib/auth/admin';
import { MAX_REQUEST_BYTES, listMedia, toMediaDTO, uploadFile } from '@/lib/media/service';
import { folderParam, handleError, json } from '@/lib/media/api';
import type { MediaKind } from '@/lib/media/types';

export const dynamic = 'force-dynamic';

const KINDS: MediaKind[] = ['image', 'video', 'audio', 'document', 'other'];
const SORTS = ['newest', 'oldest', 'name', 'size'] as const;

/** GET /api/admin/media?folder=root|all|<id>&q=&type=&page=&take=&sort= */
export async function GET(req: Request) {
  const auth = await adminApi(req);
  if (auth instanceof Response) return auth;
  const sp = new URL(req.url).searchParams;
  const folder = folderParam(sp.get('folder') ?? 'all');
  if (folder === undefined) return json({ ok: false, message: 'پوشه نامعتبر است.' }, 400);
  const type = sp.get('type') as MediaKind | null;
  const sort = sp.get('sort') as (typeof SORTS)[number] | null;
  try {
    const res = await listMedia({
      folderId: folder,
      q: sp.get('q') ?? '',
      type: type && KINDS.includes(type) ? type : null,
      page: Number(sp.get('page')) || 1,
      take: Number(sp.get('take')) || 48,
      sort: sort && SORTS.includes(sort) ? sort : 'newest',
    });
    return json({ ok: true, ...res });
  } catch (e) {
    return handleError(e, 'media:list');
  }
}

/** POST multipart: files[] + folderId */
export async function POST(req: Request) {
  const auth = await adminApi(req);
  if (auth instanceof Response) return auth;
  const length = Number(req.headers.get('content-length') ?? 0);
  if (length > MAX_REQUEST_BYTES * 10) return json({ ok: false, message: 'حجم درخواست بیش از حد مجاز است.' }, 413);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ ok: false, message: 'درخواست نامعتبر است.' }, 400);
  }
  const folder = folderParam(form.get('folderId'));
  if (folder === undefined || folder === 'all') return json({ ok: false, message: 'پوشهٔ مقصد نامعتبر است.' }, 400);
  const files = form.getAll('files').filter((f): f is File => typeof f === 'object' && f !== null && 'arrayBuffer' in f);
  if (!files.length) return json({ ok: false, message: 'فایلی انتخاب نشده است.' }, 400);
  if (files.length > 20) return json({ ok: false, message: 'در هر مرحله حداکثر ۲۰ فایل قابل بارگذاری است.' }, 400);

  const items = [];
  const errors: { name: string; message: string }[] = [];
  for (const file of files) {
    try {
      items.push(toMediaDTO(await uploadFile(file, folder, auth.id)));
    } catch (e) {
      const res = handleError(e, 'media:upload');
      const body = (await res.json()) as { message: string };
      errors.push({ name: file.name.slice(0, 120), message: body.message });
    }
  }
  return json(
    {
      ok: items.length > 0,
      items,
      errors,
      message: items.length ? `${new Intl.NumberFormat('fa-IR').format(items.length)} فایل بارگذاری شد.` : (errors[0]?.message ?? 'بارگذاری ناموفق بود.'),
    },
    items.length ? 200 : 422,
  );
}
