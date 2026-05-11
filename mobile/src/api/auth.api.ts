import type {
  AuthResponse,
  GoogleLoginRequest,
  LoginRequest,
  RefreshTokenResponse,
  RegisterRequest,
  SendOtpRequest,
  SendOtpResponse,
  VerifyOtpRequest,
} from '@route-buddy/contracts';
import { apiPost } from './client.js';

/**
 * Typed auth endpoints. All payload and response shapes come from
 * @route-buddy/contracts so backend + mobile can't drift silently.
 */
export const authApi = {
  register(body: RegisterRequest): Promise<AuthResponse> {
    return apiPost<AuthResponse>('/auth/register', body);
  },
  login(body: LoginRequest): Promise<AuthResponse> {
    return apiPost<AuthResponse>('/auth/login', body);
  },
  sendOtp(body: SendOtpRequest): Promise<SendOtpResponse> {
    return apiPost<SendOtpResponse>('/auth/send-otp', body);
  },
  verifyOtp(body: VerifyOtpRequest): Promise<AuthResponse> {
    return apiPost<AuthResponse>('/auth/verify-otp', body);
  },
  google(body: GoogleLoginRequest): Promise<AuthResponse> {
    return apiPost<AuthResponse>('/auth/google', body);
  },
  refresh(refreshToken: string): Promise<RefreshTokenResponse> {
    return apiPost<RefreshTokenResponse>('/auth/refresh', { refreshToken });
  },
  logout(): Promise<{ success: boolean }> {
    return apiPost<{ success: boolean }>('/auth/logout');
  },
};
