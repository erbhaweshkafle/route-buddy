import { Router } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { authController } from '../controllers/auth.controller.js';
import { requireAuth } from '../../../middleware/requireAuth.js';
import { makeRateLimiter } from '../../../middleware/rateLimit.js';

export const authRouter = Router();

// Auth endpoints are sensitive; apply a stricter limiter on top of the
// default one already mounted in app.ts.
const authLimiter = makeRateLimiter({
  windowMs: 60_000,
  limit: 20, // 20 auth attempts / minute / IP
});

authRouter.post('/register', authLimiter, asyncHandler(authController.register));
authRouter.post('/login', authLimiter, asyncHandler(authController.login));
authRouter.post('/send-otp', authLimiter, asyncHandler(authController.sendOtp));
authRouter.post('/verify-otp', authLimiter, asyncHandler(authController.verifyOtp));
authRouter.post('/google', authLimiter, asyncHandler(authController.googleLogin));
authRouter.post('/refresh', authLimiter, asyncHandler(authController.refresh));
authRouter.post('/logout', requireAuth, asyncHandler(authController.logout));
