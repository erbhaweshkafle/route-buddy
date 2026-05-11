import { OAuth2Client } from 'google-auth-library';
import { env } from '../../../config/env.js';
import {
  BadRequestError,
  ExternalServiceError,
  UnauthorizedError,
} from '../../../shared/exceptions/AppError.js';
import { logger } from '../../../utils/logger.js';

/**
 * Verifies Google ID tokens server-side.
 *
 * Production: uses OAuth2Client.verifyIdToken with the configured audience.
 * Stub: accepts tokens of the form "stub:<email>" and returns a synthetic
 * profile. This lets mobile/admin dev flows work without real Google creds.
 */

const useGoogle = env.providers.google;
const client = useGoogle ? new OAuth2Client(env.GOOGLE_OAUTH_CLIENT_ID) : null;

export interface GoogleProfile {
  sub: string;           // Google user id (stable)
  email: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
}

export const googleService = {
  async verifyIdToken(idToken: string): Promise<GoogleProfile> {
    if (!idToken || typeof idToken !== 'string') {
      throw new BadRequestError('idToken is required');
    }

    if (useGoogle && client) {
      try {
        const ticket = await client.verifyIdToken({
          idToken,
          audience: env.GOOGLE_OAUTH_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        if (!payload || !payload.sub || !payload.email) {
          throw new UnauthorizedError('Google token missing required claims');
        }
        const profile: GoogleProfile = {
          sub: payload.sub,
          email: payload.email.toLowerCase(),
          emailVerified: Boolean(payload.email_verified),
        };
        if (payload.name) profile.name = payload.name;
        if (payload.picture) profile.picture = payload.picture;
        return profile;
      } catch (err) {
        if (err instanceof UnauthorizedError) throw err;
        logger.error('[auth.google] verify failed', { err });
        throw new ExternalServiceError('Google', 'Could not verify ID token');
      }
    }

    // Stub: "stub:<email>" — dev-only
    if (env.isProd) {
      throw new UnauthorizedError('Google OAuth not configured');
    }
    if (!idToken.startsWith('stub:')) {
      throw new BadRequestError(
        'Dev stub expects idToken of the form "stub:<email>". Configure GOOGLE_OAUTH_CLIENT_ID for real verification.'
      );
    }
    const email = idToken.slice(5).toLowerCase().trim();
    if (!email.includes('@')) throw new BadRequestError('Invalid stub email');
    const profile: GoogleProfile = {
      sub: `stub-${email}`,
      email,
      emailVerified: true,
      name: email.split('@')[0] ?? email,
    };
    logger.warn('[auth.google] STUB MODE — accepted token for', { email });
    return profile;
  },
};
