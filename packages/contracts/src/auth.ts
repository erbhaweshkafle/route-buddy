import { z } from 'zod';
import { EmailSchema, PhoneSchema, PublicUserSchema, TokenPairSchema } from './domain.js';

export const RegisterRequestSchema = z.object({
  fullName: z.string().trim().min(1).max(120).optional(),
  email: EmailSchema,
  password: z.string().min(8).max(128),
  phone: PhoneSchema.optional(),
});
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LoginRequestSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1).max(128),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const SendOtpRequestSchema = z.object({ phone: PhoneSchema });
export type SendOtpRequest = z.infer<typeof SendOtpRequestSchema>;

export const VerifyOtpRequestSchema = z.object({
  phone: PhoneSchema,
  code: z.string().regex(/^\d{6}$/, 'Code must be 6 digits'),
  fullName: z.string().trim().min(1).max(120).optional(),
});
export type VerifyOtpRequest = z.infer<typeof VerifyOtpRequestSchema>;

export const GoogleLoginRequestSchema = z.object({
  idToken: z.string().min(1).max(4096),
});
export type GoogleLoginRequest = z.infer<typeof GoogleLoginRequestSchema>;

export const RefreshTokenRequestSchema = z.object({
  refreshToken: z.string().min(1).max(4096),
});
export type RefreshTokenRequest = z.infer<typeof RefreshTokenRequestSchema>;

// Responses
export const AuthResponseSchema = z.object({
  user: PublicUserSchema,
  tokens: TokenPairSchema,
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;

export const SendOtpResponseSchema = z.object({
  mode: z.enum(['twilio', 'stub']),
  devCode: z.string().optional(), // only present in dev stub mode
});
export type SendOtpResponse = z.infer<typeof SendOtpResponseSchema>;

export const RefreshTokenResponseSchema = z.object({
  tokens: TokenPairSchema,
});
export type RefreshTokenResponse = z.infer<typeof RefreshTokenResponseSchema>;
