import 'server-only';

/**
 * SMS gateway abstraction.
 *
 *   SMS_DRIVER=log        → nothing is sent; messages are printed to the server console and the
 *                           login code is the fixed test code (OTP_TEST_CODE, default 123456).
 *   SMS_DRIVER=kavenegar  → Kavenegar (https://kavenegar.com) — wiring is prepared below and will be
 *                           completed once the API key / verify-lookup template are provided.
 */
export type SmsDriver = 'log' | 'kavenegar';

export const smsDriver = (): SmsDriver => (process.env.SMS_DRIVER === 'kavenegar' ? 'kavenegar' : 'log');

/** true while no real SMS is sent (the fixed test code is in use) */
export const smsIsFake = () => smsDriver() === 'log';

export interface SmsResult {
  ok: boolean;
  error?: string;
}

/** Send a one-time login code. */
export async function sendOtpSms(phone: string, code: string): Promise<SmsResult> {
  const driver = smsDriver();
  if (driver === 'log') {
    console.info(`[sms:log] login code for ${phone}: ${code} (not sent — SMS_DRIVER=log)`);
    return { ok: true };
  }
  return kavenegar.sendOtp(phone, code);
}

/** Send a free-text message (order updates, …). */
export async function sendSms(phone: string, message: string): Promise<SmsResult> {
  const driver = smsDriver();
  if (driver === 'log') {
    console.info(`[sms:log] ${phone}: ${message}`);
    return { ok: true };
  }
  return kavenegar.send(phone, message);
}

/* ───────────────────────────── Kavenegar ─────────────────────────────
 * Env (to be filled in when the credentials arrive):
 *   KAVENEGAR_API_KEY        — panel API key
 *   KAVENEGAR_OTP_TEMPLATE   — verify/lookup template name for login codes
 *   KAVENEGAR_SENDER         — sender line (only for free-text messages)
 * ──────────────────────────────────────────────────────────────────── */
const kavenegar = {
  async sendOtp(phone: string, _code: string): Promise<SmsResult> {
    if (!process.env.KAVENEGAR_API_KEY || !process.env.KAVENEGAR_OTP_TEMPLATE) {
      console.error('[sms:kavenegar] KAVENEGAR_API_KEY / KAVENEGAR_OTP_TEMPLATE are not set');
      return { ok: false, error: 'not-configured' };
    }
    // TODO(kavenegar): call the verify/lookup endpoint with receptor=phone, token=code, template.
    console.warn(`[sms:kavenegar] driver not implemented yet — code for ${phone} was not sent`);
    return { ok: false, error: 'not-implemented' };
  },
  async send(phone: string, _message: string): Promise<SmsResult> {
    console.warn(`[sms:kavenegar] driver not implemented yet — message to ${phone} was not sent`);
    return { ok: false, error: 'not-implemented' };
  },
};
