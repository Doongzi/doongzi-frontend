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

export interface EmailVerifyData {
  verified: boolean;
}

export interface RandomNicknameData {
  nickname: string;
}

export interface SignUpRequest {
  email: string;
  password: string;
  nickname: string;
  birth: string;
}

export interface SignUpData {
  url: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginData {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  redirect_url: string;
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

export interface LogoutData {
  logged_out: boolean;
}

export interface PasswordResetRequest {
  email: string;
  token: string;
  new_password: string;
}

export interface PasswordResetData {
  password_updated: boolean;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  issuedAt: number;
}
