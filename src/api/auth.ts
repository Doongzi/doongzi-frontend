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
  PasswordResetTokenVerifyRequest,
  RandomNicknameData,
  SignUpData,
  SignUpRequest,
  SocialLoginConsent,
  TokenRefreshData,
  TokenRefreshRequest,
} from '../types/auth';

type SocialLoginProvider = 'GOOGLE' | 'KAKAO' | 'NAVER';

type SocialLoginOptions = {
  nonce?: string;
};

type NaverLoginPayload = {
  code: string;
  state: string;
  redirect_uri: string;
  terms_agreed: boolean;
  privacy_agreed: boolean;
  marketing_agreed: boolean;
};

type KakaoLoginPayload = {
  code: string;
  state: string;
  nonce: string;
  redirect_uri: string;
  terms_agreed: boolean;
  privacy_agreed: boolean;
  marketing_agreed: boolean;
};

const unwrapRequiredResponseData = <T>(response: ApiEnvelope<T>) => {
  if (response.data === null) {
    throw new Error('API response data is missing.');
  }

  return response.data;
};

const unwrapNullableSuccess = (response: ApiEnvelope<null>) => {
  if (response.status < 200 || response.status >= 300) {
    throw new Error(response.message || 'API request failed.');
  }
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
    return unwrapRequiredResponseData(response.data);
  },

  verifyEmailCode: async (payload: EmailVerifyRequest): Promise<void> => {
    const response = await apiClient.post<ApiEnvelope<EmailVerifyData>>('/auth/email/verify', payload);
    unwrapNullableSuccess(response.data);
  },

  getRandomNickname: async (): Promise<RandomNicknameData> => {
    const response = await apiClient.get<ApiEnvelope<RandomNicknameData>>('/auth/nickname/random');
    return unwrapRequiredResponseData(response.data);
  },

  signup: async (payload: SignUpRequest): Promise<SignUpData> => {
    const response = await apiClient.post<ApiEnvelope<SignUpData>>('/auth/signup', payload);
    return unwrapRequiredResponseData(response.data);
  },

  login: async (payload: LoginRequest): Promise<LoginData> => {
    const response = await apiClient.post<ApiEnvelope<LoginData>>('/auth/login', payload);
    return unwrapRequiredResponseData(response.data);
  },

  loginWithProvider: async (
    provider: SocialLoginProvider,
    idToken: string,
    consent: SocialLoginConsent,
    options: SocialLoginOptions = {},
  ): Promise<LoginData> => {
    const response = await apiClient.post<ApiEnvelope<LoginData>>(`/auth/login/${provider}`, {
      id_token: idToken,
      ...options,
      ...consent,
    });
    return unwrapRequiredResponseData(response.data);
  },

  loginWithNaverCode: async (
    payload: NaverLoginPayload,
  ): Promise<LoginData> => {
    const response = await apiClient.post<ApiEnvelope<LoginData>>('/auth/login/NAVER', payload);
    return unwrapRequiredResponseData(response.data);
  },

  loginWithKakaoCode: async (
    payload: KakaoLoginPayload,
  ): Promise<LoginData> => {
    const response = await apiClient.post<ApiEnvelope<LoginData>>('/auth/login/KAKAO', payload);
    return unwrapRequiredResponseData(response.data);
  },

  refreshToken: async (payload: TokenRefreshRequest): Promise<TokenRefreshData> => {
    const response = await apiClient.post<ApiEnvelope<TokenRefreshData>>('/auth/token/refresh', payload);
    return unwrapRequiredResponseData(response.data);
  },

  logout: async (): Promise<void> => {
    const response = await apiClient.post<ApiEnvelope<LogoutData>>('/auth/logout', {});
    unwrapNullableSuccess(response.data);
  },

  verifyPasswordResetToken: async (payload: PasswordResetTokenVerifyRequest): Promise<void> => {
    const response = await apiClient.post<ApiEnvelope<null>>('/auth/password/token/verify', payload);
    unwrapNullableSuccess(response.data);
  },

  resetPassword: async (payload: PasswordResetRequest): Promise<void> => {
    const response = await apiClient.post<ApiEnvelope<PasswordResetData>>('/auth/password/reset', payload);
    unwrapNullableSuccess(response.data);
  },
};

export type { SocialLoginProvider, NaverLoginPayload, KakaoLoginPayload };
