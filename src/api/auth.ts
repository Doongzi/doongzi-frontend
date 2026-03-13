import { apiClient } from './index';
import type { ApiEnvelope } from '../types/common';
import type {
  AuthSession,
  EmailSendData,
  EmailSendRequest,
  EmailVerifyData,
  EmailVerifyRequest,
  LoginData,
  LoginRequest,
  LogoutData,
  PasswordResetData,
  PasswordResetRequest,
  RandomNicknameData,
  SignUpData,
  SignUpRequest,
  TokenRefreshData,
  TokenRefreshRequest,
} from '../types/auth';

type SocialLoginProvider = 'GOOGLE' | 'KAKAO' | 'NAVER';

const unwrapResponseData = <T>(response: ApiEnvelope<T>) => {
  if (response.data === null) {
    throw new Error('API response data is missing.');
  }

  return response.data;
};

export const createAuthSession = (
  payload: Pick<LoginData | TokenRefreshData, 'access_token' | 'refresh_token' | 'token_type' | 'expires_in'>
): AuthSession => ({
  accessToken: payload.access_token,
  refreshToken: payload.refresh_token,
  tokenType: payload.token_type,
  expiresIn: payload.expires_in,
  issuedAt: Date.now(),
});

export const authAPI = {
  sendVerificationEmail: async (payload: EmailSendRequest): Promise<EmailSendData> => {
    const response = await apiClient.post<ApiEnvelope<EmailSendData>>('/auth/email/send', payload);
    return unwrapResponseData(response.data);
  },

  verifyEmailCode: async (payload: EmailVerifyRequest): Promise<EmailVerifyData> => {
    const response = await apiClient.post<ApiEnvelope<EmailVerifyData>>('/auth/email/verify', payload);
    return unwrapResponseData(response.data);
  },

  getRandomNickname: async (): Promise<RandomNicknameData> => {
    const response = await apiClient.get<ApiEnvelope<RandomNicknameData>>('/auth/nickname/random');
    return unwrapResponseData(response.data);
  },

  signup: async (payload: SignUpRequest): Promise<SignUpData> => {
    const response = await apiClient.post<ApiEnvelope<SignUpData>>('/auth/signup', payload);
    return unwrapResponseData(response.data);
  },

  login: async (payload: LoginRequest): Promise<LoginData> => {
    const response = await apiClient.post<ApiEnvelope<LoginData>>('/auth/login', payload);
    return unwrapResponseData(response.data);
  },

  loginWithProvider: async (
    provider: SocialLoginProvider,
    idToken: string
  ): Promise<LoginData> => {
    const response = await apiClient.post<ApiEnvelope<LoginData>>(`/auth/login/${provider}`, {
      id_token: idToken,
    });
    return unwrapResponseData(response.data);
  },

  refreshToken: async (payload: TokenRefreshRequest): Promise<TokenRefreshData> => {
    const response = await apiClient.post<ApiEnvelope<TokenRefreshData>>('/auth/token/refresh', payload);
    return unwrapResponseData(response.data);
  },

  logout: async (): Promise<LogoutData> => {
    const response = await apiClient.post<ApiEnvelope<LogoutData>>('/auth/logout', {});
    return unwrapResponseData(response.data);
  },

  resetPassword: async (payload: PasswordResetRequest): Promise<PasswordResetData> => {
    const response = await apiClient.post<ApiEnvelope<PasswordResetData>>('/auth/password/reset', payload);
    return unwrapResponseData(response.data);
  },
};

export type { SocialLoginProvider };
