import { apiClient } from './index';
import type { ApiEnvelope, UserProfile } from '../types';

const unwrapRequiredResponseData = <T>(response: ApiEnvelope<T>) => {
  if (response.data === null) {
    throw new Error('API response data is missing.');
  }

  return response.data;
};

export interface ProfileImagePresignedUrlData {
  upload_url: string;
  profile_url: string;
  s3_key: string;
}

export const usersAPI = {
  getMe: async (): Promise<UserProfile> => {
    const response = await apiClient.get<ApiEnvelope<UserProfile>>('/users/me');
    return unwrapRequiredResponseData(response.data);
  },

  updateNickname: async (nickname: string): Promise<void> => {
    await apiClient.patch('/users/me/nickname', { nickname });
  },

  updatePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    await apiClient.patch('/users/me/password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },

  getProfileImagePresignedUrl: async (contentType: string): Promise<ProfileImagePresignedUrlData> => {
    const response = await apiClient.post<ApiEnvelope<ProfileImagePresignedUrlData>>(
      '/users/me/profile-image/presigned-url',
      { content_type: contentType },
    );
    return unwrapRequiredResponseData(response.data);
  },

  updateProfileImage: async (profileUrl: string, s3Key: string): Promise<void> => {
    await apiClient.patch('/users/me/profile-image', {
      profile_url: profileUrl,
      s3_key: s3Key,
    });
  },

  deleteProfileImage: async (): Promise<void> => {
    await apiClient.delete('/users/me/profile-image');
  },

  updateMarketingConsent: async (marketingAgreed: boolean): Promise<void> => {
    await apiClient.patch('/users/me/marketing-consent', { marketing_agreed: marketingAgreed });
  },

  withdraw: async (socialAccessToken?: string | null): Promise<void> => {
    await apiClient.delete('/users/me', {
      data: socialAccessToken ? { social_access_token: socialAccessToken } : {},
    });
  },
};
