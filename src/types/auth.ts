export type EmailPurpose = 'SIGNUP' | 'PASSWORD_RESET';

export interface EmailSendRequest {
  email: string;
  purpose: EmailPurpose;
}

export interface EmailSendData {
  expires_in_sec: number;
}

export interface EmailVerifyRequest {
  email: string;
  code: string;
}

export type EmailVerifyData = null;

export interface RandomNicknameData {
  nickname: string;
}

export interface SignUpRequest {
  email: string;
  password: string;
  nickname: string;
  birth: string;
  terms_agreed: boolean;
  privacy_agreed: boolean;
  marketing_agreed: boolean;
}

export interface SocialLoginConsent {
  terms_agreed: boolean;
  privacy_agreed: boolean;
  marketing_agreed: boolean;
}

export type SignUpData = LoginData;

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginData {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  has_nest: boolean;
  is_new_user: boolean;
}

export interface TokenRefreshRequest {
  refresh_token: string;
}

export interface TokenRefreshData {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export type LogoutData = null;

export interface PasswordResetTokenVerifyRequest {
  email: string;
  token: string;
}

export interface PasswordResetRequest {
  email: string;
  token: string;
  new_password: string;
}

export type PasswordResetData = null;

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  issuedAt: number;
}
