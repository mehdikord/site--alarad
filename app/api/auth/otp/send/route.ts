import { bad, clientIp, json, readJson, throttle } from '@/lib/http';
import { normalizePhone } from '@/lib/format';
import { requestOtp } from '@/lib/services/otp';

export async function POST(req: Request) {
  // per-phone limits live in requestOtp; this stops one IP from spraying SMS to many numbers
  const limited = (await throttle('otp-send-ip', 10, 3600)) ?? (await throttle('otp-send-ip-burst', 3, 60));
  if (limited) return limited;
  const body = await readJson<{ phone?: string }>(req);
  const phone = normalizePhone(String(body.phone ?? ''));
  if (!/^09\d{9}$/.test(phone)) return bad('شمارهٔ همراه معتبر نیست.', 422);
  const result = await requestOtp(phone, await clientIp());
  if (!result.ok) return bad(result.message, result.status, { wait: result.wait });
  return json({ ok: true, phone, expiresIn: result.expiresIn, resendIn: result.resendIn, testCode: result.testCode });
}
