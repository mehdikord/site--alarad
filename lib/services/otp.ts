import 'server-only';
import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { db } from '@/lib/db';
import { sendOtpSms, smsIsFake } from '@/lib/sms';
import { OTP_LENGTH, OTP_RESEND_SECONDS } from '@/lib/auth/otp-config';

const CODE_TTL_MS = 2 * 60_000;
const RESEND_AFTER_MS = OTP_RESEND_SECONDS * 1000;
const MAX_PER_HOUR = 6;
const MAX_ATTEMPTS = 5;

/**
 * While SMS is not wired up (SMS_DRIVER=log) every login uses one fixed code
 * (OTP_TEST_CODE, default 123456) and nothing is sent.
 */
export function testOtpCode(): string | null {
  if (!smsIsFake()) return null;
  const fixed = (process.env.OTP_TEST_CODE ?? '').replace(/\D/g, '');
  return fixed.length === OTP_LENGTH ? fixed : '123456';
}

export async function requestOtp(phone: string, ip: string | null) {
  const last = await db.otpCode.findFirst({ where: { phone }, orderBy: { createdAt: 'desc' } });
  if (last && Date.now() - last.createdAt.getTime() < RESEND_AFTER_MS) {
    const wait = Math.ceil((RESEND_AFTER_MS - (Date.now() - last.createdAt.getTime())) / 1000);
    return { ok: false as const, status: 429, message: `برای ارسال دوباره ${wait} ثانیه صبر کنید.`, wait };
  }
  const hourly = await db.otpCode.count({ where: { phone, createdAt: { gt: new Date(Date.now() - 3_600_000) } } });
  if (hourly >= MAX_PER_HOUR) return { ok: false as const, status: 429, wait: 0, message: 'درخواست‌های زیادی ثبت شد؛ کمی بعد دوباره تلاش کنید.' };

  const fixed = testOtpCode();
  const code = fixed ?? String(randomInt(10 ** (OTP_LENGTH - 1), 10 ** OTP_LENGTH));
  const otp = await db.otpCode.create({
    data: { phone, code: await bcrypt.hash(code, 8), ip, expiresAt: new Date(Date.now() + CODE_TTL_MS) },
  });

  const sent = await sendOtpSms(phone, code);
  if (!sent.ok) {
    // don't block the user for a minute on a code that never left the server
    await db.otpCode.delete({ where: { id: otp.id } }).catch(() => null);
    return { ok: false as const, status: 503, wait: 0, message: 'ارسال پیامک ناموفق بود؛ چند لحظهٔ دیگر دوباره تلاش کنید.' };
  }

  return {
    ok: true as const,
    expiresIn: CODE_TTL_MS / 1000,
    resendIn: OTP_RESEND_SECONDS,
    // test mode only: the fixed code is shown on the login form
    testCode: fixed ?? undefined,
  };
}

export async function verifyOtp(phone: string, code: string) {
  const otp = await db.otpCode.findFirst({
    where: { phone, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });
  if (!otp) return { ok: false as const, message: 'کد منقضی شده است؛ کد تازه دریافت کنید.' };
  if (otp.attempts >= MAX_ATTEMPTS) return { ok: false as const, message: 'تعداد تلاش‌ها زیاد بود؛ کد تازه دریافت کنید.' };
  const valid = await bcrypt.compare(code, otp.code);
  if (!valid) {
    await db.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
    return { ok: false as const, message: 'کد تأیید اشتباه است.' };
  }
  await db.otpCode.update({ where: { id: otp.id }, data: { usedAt: new Date() } });
  return { ok: true as const };
}
