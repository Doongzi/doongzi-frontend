import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI, createAuthSession, type NaverLoginPayload } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { routes } from '../routes/paths';
import { readTermsConsent, clearTermsConsent } from '../utils/termsConsent';
import { consumeNaverState } from '../utils/naverAuth';
import { WARM_THEME_COLORS } from '../styles/theme';

const COLORS = WARM_THEME_COLORS;

export default function NaverCallbackPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const didRun = useRef(false);

  useEffect(() => {
    if (didRun.current) return;
    didRun.current = true;

    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    const error = params.get('error');

    const savedState = consumeNaverState();

    if (error || !code || !state || state !== savedState) {
      navigate(routes.signupTerms, { replace: true });
      return;
    }

    const consent = readTermsConsent() ?? { terms_agreed: false, privacy_agreed: false, marketing_agreed: false };

    const naverPayload: NaverLoginPayload = {
      code,
      state,
      redirect_uri: `${window.location.origin}/oauth/naver/callback`,
      ...consent,
    };

    (async () => {
      try {
        const loginData = await authAPI.loginWithNaverCode(naverPayload);
        const session = createAuthSession(loginData);
        login(session);
        clearTermsConsent();
        navigate(routes.nests, { replace: true });
      } catch {
        clearTermsConsent();
        navigate(routes.signupTerms, { replace: true });
      }
    })();
  }, [navigate, login]);

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: COLORS.bg,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
      }}
    >
      <div
        style={{
          width: '40px',
          height: '40px',
          border: `3px solid ${COLORS.border}`,
          borderTopColor: '#03C75A',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }}
      />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <p style={{ color: COLORS.textSub, fontSize: '14px' }}>네이버 로그인 처리 중...</p>
    </div>
  );
}
