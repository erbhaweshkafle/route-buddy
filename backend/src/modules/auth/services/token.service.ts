import { randomUUID } from 'node:crypto';
import jwt, { type Secret, type SignOptions } from 'jsonwebtoken';
import { env } from '../../../config/env.js';
import { redis } from '../../../db/redis.js';
import { UnauthorizedError } from '../../../shared/exceptions/AppError.js';
import { logger } from '../../../utils/logger.js';
import type { AuthPrincipal } from '../../../shared/types/domain.js';

/**
 * JWT + refresh-token rotation.
 *
 * Access token: stateless JWT, short-lived (15m default). Carries the full
 * AuthPrincipal so middleware never hits the DB.
 *
 * Refresh token: opaque JWT, medium-lived (7d default), tied to a "family"
 * id that lives in Redis. Every refresh rotates the jti within the family;
 * if a stolen token is ever replayed we detect it (jti mismatch for the
 * family) and nuke the whole family, logging the user out everywhere.
 *
 * Redis keys:
 *   rt:family:<familyId>        -> current active jti          (TTL = refresh TTL)
 *   rt:revoked:<jti>            -> '1' marker for replayed/logged-out jtis
 */

const ACCESS_ISS = 'route-buddy';
const ACCESS_AUD = 'route-buddy-api';

export interface AccessTokenPayload {
  sub: string;            // userId
  role: AuthPrincipal['role'];
  plan: AuthPrincipal['plan'];
  sid: string;            // familyId (session id)
}

export interface RefreshTokenPayload {
  sub: string;
  sid: string;
  jti: string;
}

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number; // seconds, for client convenience
}

function familyKey(familyId: string): string {
  return `rt:family:${familyId}`;
}

function revokedKey(jti: string): string {
  return `rt:revoked:${jti}`;
}

function ttlSecondsFromDuration(duration: string): number {
  // Tiny parser for formats like '15m', '7d', '3600'. Keeps us off another dep.
  const m = /^(\d+)\s*([smhd])?$/i.exec(duration);
  if (!m) return 900;
  const n = parseInt(m[1] ?? '0', 10);
  const unit = (m[2] ?? 's').toLowerCase();
  switch (unit) {
    case 's': return n;
    case 'm': return n * 60;
    case 'h': return n * 3600;
    case 'd': return n * 86400;
    default:  return n;
  }
}

function signAccessToken(principal: AuthPrincipal): string {
  const payload: AccessTokenPayload = {
    sub: principal.userId,
    role: principal.role,
    plan: principal.plan,
    sid: principal.sessionId,
  };
  const options: SignOptions = {
    expiresIn: env.JWT_ACCESS_TTL as SignOptions['expiresIn'],
    issuer: ACCESS_ISS,
    audience: ACCESS_AUD,
  };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET as Secret, options);
}

function signRefreshToken(principal: AuthPrincipal, jti: string): string {
  const payload: RefreshTokenPayload = {
    sub: principal.userId,
    sid: principal.sessionId,
    jti,
  };
  const options: SignOptions = {
    expiresIn: env.JWT_REFRESH_TTL as SignOptions['expiresIn'],
    issuer: ACCESS_ISS,
    audience: ACCESS_AUD,
  };
  return jwt.sign(payload, env.JWT_REFRESH_SECRET as Secret, options);
}

export const tokenService = {
  async issueInitialTokens(principal: Omit<AuthPrincipal, 'sessionId'>): Promise<IssuedTokens> {
    const sessionId = randomUUID();
    const jti = randomUUID();
    const refreshTtl = ttlSecondsFromDuration(env.JWT_REFRESH_TTL);
    const accessTtl = ttlSecondsFromDuration(env.JWT_ACCESS_TTL);

    const full: AuthPrincipal = { ...principal, sessionId };
    const accessToken = signAccessToken(full);
    const refreshToken = signRefreshToken(full, jti);

    await redis.set(familyKey(sessionId), jti, 'EX', refreshTtl);
    return { accessToken, refreshToken, expiresIn: accessTtl };
  },

  /**
   * Rotates a refresh token: validates it, checks the family's current jti,
   * and issues a new pair. Detects replay and revokes the family on mismatch.
   */
  async rotate(refreshToken: string, resolve: (userId: string) => Promise<Pick<AuthPrincipal, 'role' | 'plan'> | null>): Promise<IssuedTokens> {
    let payload: RefreshTokenPayload;
    try {
      payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET as Secret, {
        issuer: ACCESS_ISS,
        audience: ACCESS_AUD,
      }) as RefreshTokenPayload;
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    // Explicit revocation marker (e.g. from logout).
    if (await redis.get(revokedKey(payload.jti))) {
      throw new UnauthorizedError('Refresh token revoked');
    }

    const activeJti = await redis.get(familyKey(payload.sid));
    if (!activeJti) {
      // Family expired or never existed.
      throw new UnauthorizedError('Session expired');
    }

    if (activeJti !== payload.jti) {
      // Replay detected → nuke the family entirely.
      logger.warn('[auth] refresh token replay detected; revoking family', {
        userId: payload.sub,
        familyId: payload.sid,
      });
      await redis.del(familyKey(payload.sid));
      await redis.set(revokedKey(payload.jti), '1', 'EX', ttlSecondsFromDuration(env.JWT_REFRESH_TTL));
      throw new UnauthorizedError('Refresh token reuse detected');
    }

    const principalBase = await resolve(payload.sub);
    if (!principalBase) {
      throw new UnauthorizedError('User no longer exists');
    }

    const newJti = randomUUID();
    const refreshTtl = ttlSecondsFromDuration(env.JWT_REFRESH_TTL);
    const accessTtl = ttlSecondsFromDuration(env.JWT_ACCESS_TTL);

    const principal: AuthPrincipal = {
      userId: payload.sub,
      sessionId: payload.sid,
      role: principalBase.role,
      plan: principalBase.plan,
    };

    const accessToken = signAccessToken(principal);
    const newRefreshToken = signRefreshToken(principal, newJti);

    await redis.set(familyKey(payload.sid), newJti, 'EX', refreshTtl);
    // Mark the old jti revoked so a duplicate refresh attempt trips the replay check.
    await redis.set(revokedKey(payload.jti), '1', 'EX', refreshTtl);

    return { accessToken, refreshToken: newRefreshToken, expiresIn: accessTtl };
  },

  verifyAccessToken(token: string): AccessTokenPayload {
    try {
      return jwt.verify(token, env.JWT_ACCESS_SECRET as Secret, {
        issuer: ACCESS_ISS,
        audience: ACCESS_AUD,
      }) as AccessTokenPayload;
    } catch {
      throw new UnauthorizedError('Invalid or expired access token');
    }
  },

  /** Log out a specific session (family). */
  async revokeSession(familyId: string): Promise<void> {
    await redis.del(familyKey(familyId));
  },
};
