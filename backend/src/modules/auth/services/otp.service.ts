import twilio from 'twilio';
import { env } from '../../../config/env.js';
import { redis } from '../../../db/redis.js';
import {
  BadRequestError,
  ExternalServiceError,
  TooManyRequestsError,
} from '../../../shared/exceptions/AppError.js';
import { OTP } from '../../../shared/constants/domain.js';
import { logger } from '../../../utils/logger.js';

/**
 * OTP delivery via Twilio Verify (production) or deterministic stub (dev).
 *
 * The stub:
 *  - generates a 6-digit code
 *  - stores it in Redis with OTP.TTL_SECONDS expiry
 *  - logs it to stdout (visible in `docker compose logs backend`)
 *  - in non-prod, returns it in the HTTP response so mobile dev testing is easy
 *
 * The production path delegates entirely to Twilio Verify (they handle
 * generation, SMS, rate limits). We never see the code ourselves.
 */

const useTwilio = env.providers.twilio;
const twilioClient = useTwilio
  ? twilio(env.TWILIO_ACCOUNT_SID!, env.TWILIO_AUTH_TOKEN!)
  : null;

function cooldownKey(phone: string): string {
  return `otp:cooldown:${phone}`;
}
function stubCodeKey(phone: string): string {
  return `otp:stub:${phone}`;
}
function attemptKey(phone: string): string {
  return `otp:attempts:${phone}`;
}

async function guardCooldown(phone: string): Promise<void> {
  const set = await redis.set(cooldownKey(phone), '1', 'EX', OTP.RESEND_COOLDOWN_SECONDS, 'NX');
  if (set === null) {
    throw new TooManyRequestsError('Please wait before requesting another code');
  }
}

function generateCode(): string {
  // 6 digits, zero-padded
  return Math.floor(Math.random() * 1_000_000).toString().padStart(OTP.LENGTH, '0');
}

export interface SendOtpResult {
  /** Only populated in non-prod stub mode. Never leak in prod. */
  devCode?: string;
  mode: 'twilio' | 'stub';
}

export const otpService = {
  async send(phone: string): Promise<SendOtpResult> {
    await guardCooldown(phone);

    if (useTwilio && twilioClient) {
      try {
        await twilioClient.verify.v2
          .services(env.TWILIO_VERIFY_SID!)
          .verifications.create({ to: phone, channel: 'sms' });
        return { mode: 'twilio' };
      } catch (err) {
        logger.error('[auth.otp] twilio send failed', { err });
        throw new ExternalServiceError('Twilio', 'Could not send verification code');
      }
    }

    // Stub
    const code = generateCode();
    await redis.set(stubCodeKey(phone), code, 'EX', OTP.TTL_SECONDS);
    await redis.del(attemptKey(phone));
    logger.warn(`[auth.otp] STUB MODE — code for ${phone}: ${code}`);

    const result: SendOtpResult = { mode: 'stub' };
    if (!env.isProd) result.devCode = code;
    return result;
  },

  async verify(phone: string, code: string): Promise<boolean> {
    // Limit brute force on a single phone regardless of provider.
    const attempts = await redis.incr(attemptKey(phone));
    if (attempts === 1) await redis.expire(attemptKey(phone), OTP.TTL_SECONDS);
    if (attempts > OTP.MAX_ATTEMPTS) {
      throw new TooManyRequestsError('Too many verification attempts. Request a new code.');
    }

    if (useTwilio && twilioClient) {
      try {
        const check = await twilioClient.verify.v2
          .services(env.TWILIO_VERIFY_SID!)
          .verificationChecks.create({ to: phone, code });
        if (check.status !== 'approved') throw new BadRequestError('Incorrect code');
      } catch (err) {
        if (err instanceof BadRequestError) throw err;
        logger.error('[auth.otp] twilio verify failed', { err });
        throw new ExternalServiceError('Twilio', 'Could not verify code');
      }
    } else {
      const stored = await redis.get(stubCodeKey(phone));
      if (!stored || stored !== code) throw new BadRequestError('Incorrect code');
      await redis.del(stubCodeKey(phone));
    }

    await redis.del(attemptKey(phone));
    return true;
  },
};
