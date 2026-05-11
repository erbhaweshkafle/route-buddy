import type { Request, Response } from 'express';
import {
  GoogleLoginDto,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  SendOtpDto,
  VerifyOtpDto,
} from '../dto/auth.dto.js';
import { authService } from '../services/auth.service.js';
import { ok } from '../../../utils/response.js';
import { toPublicUser } from '../../users/mappers/user.mapper.js';
import { UnauthorizedError } from '../../../shared/exceptions/AppError.js';
import type { AuthedRequest } from '../../../middleware/requireAuth.js';

/**
 * Controllers:
 *  - parse/validate input via zod
 *  - delegate business logic to services
 *  - format response via `ok`
 * No Mongoose, no Redis, no JWT here.
 */

export const authController = {
  async register(req: Request, res: Response) {
    const input = RegisterDto.parse(req.body);
    const { user, tokens } = await authService.register(input, req.ip);
    return ok(res, { user: toPublicUser(user), tokens }, 'Registered', 201);
  },

  async login(req: Request, res: Response) {
    const input = LoginDto.parse(req.body);
    const { user, tokens } = await authService.loginWithPassword(input, req.ip);
    return ok(res, { user: toPublicUser(user), tokens }, 'Logged in');
  },

  async sendOtp(req: Request, res: Response) {
    const { phone } = SendOtpDto.parse(req.body);
    const result = await authService.requestOtp(phone);
    return ok(res, result, 'OTP sent');
  },

  async verifyOtp(req: Request, res: Response) {
    const input = VerifyOtpDto.parse(req.body);
    const { user, tokens } = await authService.loginWithOtp(input, req.ip);
    return ok(res, { user: toPublicUser(user), tokens }, 'Verified');
  },

  async googleLogin(req: Request, res: Response) {
    const { idToken } = GoogleLoginDto.parse(req.body);
    const { user, tokens } = await authService.loginWithGoogle(idToken, req.ip);
    return ok(res, { user: toPublicUser(user), tokens }, 'Logged in with Google');
  },

  async refresh(req: Request, res: Response) {
    const { refreshToken } = RefreshTokenDto.parse(req.body);
    const tokens = await authService.refresh(refreshToken);
    return ok(res, { tokens }, 'Refreshed');
  },

  async logout(req: AuthedRequest, res: Response) {
    if (!req.auth) throw new UnauthorizedError();
    await authService.logout(req.auth);
    return ok(res, { success: true }, 'Logged out');
  },
};
