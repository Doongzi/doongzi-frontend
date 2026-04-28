const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const NONCE_KEY = 'google_oidc_nonce';

const generateNonce = (): string => {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
};

const googleRedirectUri = () => `${window.location.origin}/oauth/google/callback`;

export const authorizeWithGoogle = (clientId: string): void => {
  const nonce = generateNonce();
  sessionStorage.setItem(NONCE_KEY, nonce);

  const params = new URLSearchParams({
    response_type: 'id_token',
    client_id: clientId,
    redirect_uri: googleRedirectUri(),
    scope: 'openid email',
    nonce,
  });

  window.location.href = `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`;
};

export const consumeGoogleNonce = (): string | null => {
  const nonce = sessionStorage.getItem(NONCE_KEY);
  sessionStorage.removeItem(NONCE_KEY);
  return nonce;
};
