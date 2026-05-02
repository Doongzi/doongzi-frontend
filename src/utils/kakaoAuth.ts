declare global {
  interface Window {
    Kakao: {
      init: (key: string) => void;
      isInitialized: () => boolean;
      Auth: {
        authorize: (params: { redirectUri: string; scope?: string; state?: string }) => void;
      };
    };
  }
}

const KAKAO_SDK_URL = 'https://developers.kakao.com/sdk/js/kakao.min.js';

const loadKakaoSDK = (): Promise<void> => {
  if (typeof window.Kakao !== 'undefined') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = KAKAO_SDK_URL;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Kakao SDK 로드 실패'));
    document.head.appendChild(script);
  });
};

const kakaoRedirectUri = () => `${window.location.origin}/oauth/kakao/callback`;

export const authorizeWithKakao = async (jsKey: string): Promise<void> => {
  await loadKakaoSDK();
  if (!window.Kakao.isInitialized()) {
    window.Kakao.init(jsKey);
  }
  window.Kakao.Auth.authorize({
    redirectUri: kakaoRedirectUri(),
    scope: 'openid account_email profile_nickname profile_image',
  });
};

export const exchangeKakaoCodeForIdToken = async (code: string, jsKey: string): Promise<string> => {
  const res = await fetch('https://kauth.kakao.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: jsKey,
      redirect_uri: kakaoRedirectUri(),
      code,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error_description?: string }).error_description ?? 'Kakao 토큰 교환 실패');
  }
  const data = await res.json() as { id_token?: string };
  if (!data.id_token) throw new Error('id_token이 없습니다');
  return data.id_token;
};
