import { userRepository } from '../../users/repositories/user.repository.js';
import { passwordService } from './password.service.js';
import { tokenService, type IssuedTokens } from './token.service.js';
import { otpService } from './otp.service.js';
import { googleService } from './google.service.js';
import { activityLogRepository } from '../../activity-logs/repositories/activity-log.repository.js';
import {
  ConflictError,
  UnauthorizedError,
} from '../../../shared/exceptions/AppError.js';
import type { UserDoc } from '../../users/user.model.js';
import type { AuthPrincipal, SubscriptionPlan, UserRole } from '../../../shared/types/domain.js';
import { logger } from '../../../utils/logger.js';

/**
 * High-level auth orchestration.
 * Controllers call into this; everything DB / Redis / external stays here.
 */

export interface AuthResult {
  user: UserDoc;
  tokens: IssuedTokens;
}

function toPrincipal(user: UserDoc): Omit<AuthPrincipal, 'sessionId'> {
  return {
    userId: String(user._id),
    role: user.role as UserRole,
    plan: user.subscriptionPlan as SubscriptionPlan,
  };
}

async function issueAndLog(user: UserDoc, action: string, ipAddress?: string | null): Promise<AuthResult> {
  const tokens = await tokenService.issueInitialTokens(toPrincipal(user));
  await userRepository.touchLastLogin(String(user._id));
  activityLogRepository
    .insert({ userId: String(user._id), action, ipAddress: ipAddress ?? null })
    .catch((err) => logger.warn('[auth] activity log insert failed', { err }));
  return { user, tokens };
}

export const authService = {
  async register(input: {
    fullName?: string;
    email: string;
    password: string;
    phone?: string;
  }, ipAddress?: string | null): Promise<AuthResult> {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) throw new ConflictError('Email already in use');
    if (input.phone) {
      const byPhone = await userRepository.findByPhone(input.phone);
      if (byPhone) throw new ConflictError('Phone already in use');
    }

    const passwordHash = await passwordService.hash(input.password);
    const user = await userRepository.create({
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      passwordHash,
      role: 'driver',
      subscriptionPlan: 'free',
      subscriptionStatus: 'inactive',
    } as Partial<UserDoc>);

    return issueAndLog(user, 'user.register', ipAddress);
  },

  async loginWithPassword(
    input: { email: string; password: string },
    ipAddress?: string | null
  ): Promise<AuthResult> {
    const user = await userRepository.findByEmail(input.email);
    if (!user || !user.passwordHash) throw new UnauthorizedError('Invalid credentials');
    if (user.disabled) throw new UnauthorizedError('Account disabled');
    const ok = await passwordService.verify(input.password, user.passwordHash);
    if (!ok) throw new UnauthorizedError('Invalid credentials');
    return issueAndLog(user, 'user.login.password', ipAddress);
  },

  async requestOtp(phone: string): Promise<{ mode: 'twilio' | 'stub'; devCode?: string }> {
    return otpService.send(phone);
  },

  async loginWithOtp(
    input: { phone: string; code: string; fullName?: string },
    ipAddress?: string | null
  ): Promise<AuthResult> {
    await otpService.verify(input.phone, input.code);

    // Find-or-create: OTP login auto-provisions accounts (common UX for drivers).
    let user = await userRepository.findByPhone(input.phone);
    if (!user) {
      user = await userRepository.create({
        phone: input.phone,
        fullName: input.fullName,
        role: 'driver',
        subscriptionPlan: 'free',
        subscriptionStatus: 'inactive',
      } as Partial<UserDoc>);
      return issueAndLog(user, 'user.register.otp', ipAddress);
    }
    if (user.disabled) throw new UnauthorizedError('Account disabled');
    return issueAndLog(user, 'user.login.otp', ipAddress);
  },

  async loginWithGoogle(idToken: string, ipAddress?: string | null): Promise<AuthResult> {
    const profile = await googleService.verifyIdToken(idToken);

    let user = await userRepository.findByGoogleSub(profile.sub);
    if (!user) {
      // If an account already exists for that email, link it.
      const existing = await userRepository.findByEmail(profile.email);
      if (existing) {
        user = (await userRepository.updateById(String(existing._id), {
          googleSub: profile.sub,
          fullName: existing.fullName ?? profile.name,
        })) as UserDoc | null ?? existing;
      } else {
        user = await userRepository.create({
          email: profile.email,
          fullName: profile.name,
          googleSub: profile.sub,
          role: 'driver',
          subscriptionPlan: 'free',
          subscriptionStatus: 'inactive',
        } as Partial<UserDoc>);
      }
      return issueAndLog(user, 'user.register.google', ipAddress);
    }
    if (user.disabled) throw new UnauthorizedError('Account disabled');
    return issueAndLog(user, 'user.login.google', ipAddress);
  },

  async refresh(refreshToken: string): Promise<IssuedTokens> {
    return tokenService.rotate(refreshToken, async (userId) => {
      const user = await userRepository.findById(userId);
      if (!user || user.disabled) return null;
      return {
        role: user.role as UserRole,
        plan: user.subscriptionPlan as SubscriptionPlan,
      };
    });
  },

  async logout(principal: AuthPrincipal): Promise<void> {
    await tokenService.revokeSession(principal.sessionId);
  },
};
