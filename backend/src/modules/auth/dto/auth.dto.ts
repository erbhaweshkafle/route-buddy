import { z } from 'zod';
import {
  EmailSchema,
  PasswordSchema,
  PhoneSchema,
} from '../../../shared/validators/common.js';

export const RegisterDto = z.object({
  fullName: z.string().trim().min(1).max(120).optional(),
  email: EmailSchema,
  password: PasswordSchema,
  phone: PhoneSchema.optional(),
});
export type RegisterInput = z.infer<typeof RegisterDto>;

export const LoginDto = z.object({
  email: EmailSchema,
  password: z.string().min(1).max(128),
});
export type LoginInput = z.infer<typeof LoginDto>;

export const SendOtpDto = z.object({
  phone: PhoneSchema,
});

export const VerifyOtpDto = z.object({
  phone: PhoneSchema,
  code: z.string().regex(/^\d{6}$/, 'Code must be 6 digits'),
  fullName: z.string().trim().min(1).max(120).optional(),
});

export const GoogleLoginDto = z.object({
  idToken: z.string().min(1).max(4096),
});

export const RefreshTokenDto = z.object({
  refreshToken: z.string().min(1).max(4096),
});
