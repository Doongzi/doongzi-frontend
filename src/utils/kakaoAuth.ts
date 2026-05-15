declare global {
  interface Window {
    Kakao: {
      init: (key: string) => void;
      isInitialized: () => boolean;
      Auth: {
        authorize: (params: { redirectUri: string; scope?: string; state?: string; nonce?: string }) => void;
      };
    };
  }
}

const KAKAO_SDK_URL = 'https://developers.kakao.com/sdk/js/kakao.min.js';
const STATE_KEY = 'kakao_oauth_state';
const NONCE_KEY = 'kakao_oidc_nonce';

const generateKakaoRandomValue = (): string => {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
};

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
  const state = generateKakaoRandomValue();
  const nonce = generateKakaoRandomValue();
  sessionStorage.setItem(STATE_KEY, state);
  sessionStorage.setItem(NONCE_KEY, nonce);

  window.Kakao.Auth.authorize({
    redirectUri: kakaoRedirectUri(),
    scope: 'openid account_email profile_nickname profile_image',
    state,
    nonce,
  });
};

export const consumeKakaoState = (): string | null => {
  const state = sessionStorage.getItem(STATE_KEY);
  sessionStorage.removeItem(STATE_KEY);
  return state;
};

export const consumeKakaoNonce = (): string | null => {
  const nonce = sessionStorage.getItem(NONCE_KEY);
  sessionStorage.removeItem(NONCE_KEY);
  return nonce;
};
