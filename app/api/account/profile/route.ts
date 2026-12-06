import { db } from '@/lib/db';
import { bad, json, readJson } from '@/lib/http';
import { getUser, publicUser } from '@/lib/auth/user';
import { isValidNationalCode, toLatinDigits } from '@/lib/format';

/**
 * Update the signed-in customer's profile. Only the keys present in the body are changed,
 * so the post-signup "what's your name?" step can send just { name }.
 */
export async function PATCH(req: Request) {
  const user = await getUser();
  if (!user) return bad('ابتدا وارد حساب شوید.', 401);
  const body = await readJson<{ name?: string; email?: string; nationalCode?: string; birthDate?: string }>(req);
  const errors: Record<string, string> = {};
  const data: { name?: string; email?: string | null; nationalCode?: string | null; birthDate?: Date | null } = {};

  if (body.name !== undefined) {
    const name = String(body.name).replace(/\s+/g, ' ').trim().slice(0, 255);
    if (name.length < 2) errors.name = 'نام و نام خانوادگی را کامل وارد کنید.';
    else data.name = name;
  }
  if (body.email !== undefined) {
    const email = String(body.email).trim().toLowerCase().slice(0, 255);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'ایمیل معتبر نیست.';
    else data.email = email || null;
  }
  if (body.nationalCode !== undefined) {
    const code = toLatinDigits(String(body.nationalCode)).replace(/\D/g, '');
    if (code && !isValidNationalCode(code)) errors.nationalCode = 'کد ملی معتبر نیست.';
    else data.nationalCode = code || null;
  }
  if (body.birthDate !== undefined) {
    const raw = String(body.birthDate).trim();
    if (!raw) data.birthDate = null;
    else {
      const d = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00Z`) : null;
      const age = d ? (Date.now() - d.getTime()) / (365.25 * 86_400_000) : -1;
      if (!d || Number.isNaN(d.getTime()) || age < 5 || age > 110) errors.birthDate = 'تاریخ تولد معتبر نیست.';
      else data.birthDate = d;
    }
  }

  if (Object.keys(errors).length) return bad(Object.values(errors)[0], 422, { errors });
  const updated = await db.user.update({ where: { id: user.id }, data });
  return json({ ok: true, user: publicUser(updated), message: 'اطلاعات حساب ذخیره شد.' });
}
