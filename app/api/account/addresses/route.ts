import { db } from '@/lib/db';
import { bad, json, readJson } from '@/lib/http';
import { getUser } from '@/lib/auth/user';
import { MAX_ADDRESSES, addressesOf, parseAddressInput, type AddressInput } from '@/lib/services/addresses';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getUser();
  if (!user) return bad('ابتدا وارد حساب شوید.', 401);
  return json({ ok: true, addresses: await addressesOf(user.id) });
}

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return bad('ابتدا وارد حساب شوید.', 401);
  const b = await readJson<AddressInput>(req);
  const parsed = await parseAddressInput(b);
  if ('errors' in parsed) return bad('اطلاعات نشانی را بررسی کنید.', 422, { errors: parsed.errors });
  const count = await db.address.count({ where: { userId: user.id } });
  if (count >= MAX_ADDRESSES) return bad(`حداکثر ${MAX_ADDRESSES} نشانی می‌توانید ذخیره کنید؛ یکی از نشانی‌های قدیمی را حذف کنید.`, 422);
  const makeDefault = !!b.isDefault || count === 0;
  await db.$transaction(async (tx) => {
    if (makeDefault) await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    await tx.address.create({ data: { ...parsed.data, userId: user.id, isDefault: makeDefault } });
  });
  return json({ ok: true, addresses: await addressesOf(user.id), message: 'نشانی ذخیره شد.' });
}
