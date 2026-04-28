import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI, createAuthSession } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { routes } from '../routes/paths';
import { readTermsConsent, clearTermsConsent } from '../utils/termsConsent';
import { consumeGoogleNonce } from '../utils/googleAuth';
import { WARM_THEME_COLORS } from '../styles/theme';

const COLORS = WARM_THEME_COLORS;

export default function GoogleCallbackPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const didRun = useRef(false);

  useEffect(() => {
    if (didRun.current) return;
    didRun.current = true;

    // Google implicit flow returns params in the URL hash fragment
    const hash = window.location.hash.slice(1);
    const params = new URLSearchParams(hash);
    const idToken = params.get('id_token');
    const error = params.get('error');

    if (error || !idToken) {
      navigate(routes.signupTerms, { replace: true });
      return;
    }

    consumeGoogleNonce();

    const consent = readTermsConsent();

    (async () => {
      try {
        const loginData = await authAPI.loginWithProvider('GOOGLE', idToken, consent ?? {
          terms_agreed: true,
          privacy_agreed: true,
          marketing_agreed: false,
        });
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
          borderTopColor: COLORS.primary,
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }}
      />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <p style={{ color: COLORS.textSub, fontSize: '14px' }}>Google 로그인 처리 중...</p>
    </div>
  );
}
