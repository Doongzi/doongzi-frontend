import { isAxiosError } from 'axios';
import { Lock, Mail } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { authAPI, createAuthSession } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { routes } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_SHADOWS } from '../styles/theme';
import { env } from '../config/env';
import InlineFeedback from '../components/common/InlineFeedback';
import { authorizeWithKakao } from '../utils/kakaoAuth';
import { authorizeWithGoogle } from '../utils/googleAuth';
import { authorizeWithNaver } from '../utils/naverAuth';

type RedirectTarget = {
  pathname?: string;
  search?: string;
  hash?: string;
};

type LoginPageLocationState = {
  from?: RedirectTarget;
};

const COLORS = WARM_THEME_COLORS;

const buildRedirectTarget = (
  redirectState: LoginPageLocationState | null,
  hasNest = true,
): string | { pathname: string; state?: Record<string, unknown> } => {
  if (!hasNest) {
    return { pathname: routes.nests, state: { openCreateModal: true } };
  }

  const from = redirectState?.from;

  if (from?.pathname) {
    return `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`;
  }

  return routes.nests;
};

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const redirectState = location.state as LoginPageLocationState | null;

  useEffect(() => {
    if (isLoggedIn) {
      navigate(buildRedirectTarget(redirectState), { replace: true });
    }
  }, [isLoggedIn, navigate, redirectState]);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const loginData = await authAPI.login({
        email: email.trim(),
        password,
      });

      login(createAuthSession(loginData));
      navigate(buildRedirectTarget(redirectState, loginData.has_nest), { replace: true });
    } catch (error) {
      if (isAxiosError(error)) {
        const message =
          typeof error.response?.data?.message === 'string'
            ? error.response.data.message
            : '로그인에 실패했습니다. 이메일과 비밀번호를 다시 확인해 주세요.';
        setErrorMessage(message);
      } else if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('로그인 중 알 수 없는 오류가 발생했습니다.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: COLORS.bg,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        onClick={() => navigate(routes.home)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '40px',
          cursor: 'pointer',
        }}
      >
        <img
          src="/logo.png"
          alt="둥지 로고"
          style={{
            width: '56px',
            height: '56px',
            objectFit: 'contain',
          }}
        />
        <span
          style={{
            fontSize: '28px',
            fontWeight: '700',
            color: COLORS.textMain,
          }}
        >
          둥지
        </span>
      </div>

      <div
        style={{
          backgroundColor: COLORS.card,
          borderRadius: '16px',
          padding: '40px',
          boxShadow: WARM_THEME_SHADOWS.card,
          width: '100%',
          maxWidth: '400px',
        }}
      >
        <h2
          style={{
            fontSize: '24px',
            fontWeight: '700',
            color: COLORS.textMain,
            marginBottom: '8px',
            textAlign: 'center',
          }}
        >
          로그인
        </h2>
        <p
          style={{
            fontSize: '14px',
            color: COLORS.textSub,
            marginBottom: '32px',
            textAlign: 'center',
          }}
        >
          둥지 서비스에 접속하려면 계정으로 로그인해 주세요.
        </p>

        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: '20px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '600',
                color: COLORS.textMain,
                marginBottom: '8px',
              }}
            >
              이메일
            </label>
            <div
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Mail
                size={18}
                style={{
                  position: 'absolute',
                  left: '14px',
                  color: COLORS.placeholder,
                }}
              />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="이메일을 입력해 주세요"
                required
                style={{
                  width: '100%',
                  padding: '12px 12px 12px 44px',
                  border: `1px solid ${COLORS.border}`,
                  borderRadius: '8px',
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'border-color 0.2s',
                  color: COLORS.textMain,
                }}
                onFocus={(event) => {
                  event.target.style.borderColor = COLORS.primary;
                }}
                onBlur={(event) => {
                  event.target.style.borderColor = COLORS.border;
                }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '28px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '600',
                color: COLORS.textMain,
                marginBottom: '8px',
              }}
            >
              비밀번호
            </label>
            <div
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Lock
                size={18}
                style={{
                  position: 'absolute',
                  left: '14px',
                  color: COLORS.placeholder,
                }}
              />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="비밀번호를 입력해 주세요"
                required
                style={{
                  width: '100%',
                  padding: '12px 12px 12px 44px',
                  border: `1px solid ${COLORS.border}`,
                  borderRadius: '8px',
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'border-color 0.2s',
                  color: COLORS.textMain,
                }}
                onFocus={(event) => {
                  event.target.style.borderColor = COLORS.primary;
                }}
                onBlur={(event) => {
                  event.target.style.borderColor = COLORS.border;
                }}
              />
            </div>
          </div>

          {errorMessage ? (
            <div style={{ marginBottom: '16px' }}>
              <InlineFeedback kind="error" message={errorMessage} size="md" />
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              width: '100%',
              padding: '14px',
              backgroundColor: COLORS.primary,
              border: 'none',
              borderRadius: '8px',
              color: COLORS.white,
              fontSize: '16px',
              fontWeight: '600',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.2s',
              opacity: isSubmitting ? 0.7 : 1,
            }}
            onMouseEnter={(event) => {
              if (!isSubmitting) {
                event.currentTarget.style.backgroundColor = COLORS.primaryDark;
              }
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.backgroundColor = COLORS.primary;
            }}
          >
            {isSubmitting ? '로그인 중...' : '로그인'}
          </button>
        </form>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            margin: '24px 0',
            gap: '12px',
          }}
        >
          <div style={{ flex: 1, height: '1px', backgroundColor: COLORS.border }} />
          <span style={{ fontSize: '13px', color: COLORS.placeholder }}>또는</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: COLORS.border }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
          {/* 카카오 */}
          <button
            type="button"
            onClick={() => { const key = env.kakaoJsAppKey; if (key) authorizeWithKakao(key); }}
            style={{
              width: '100%',
              padding: '13px',
              border: 'none',
              borderRadius: '8px',
              backgroundColor: '#FEE500',
              color: 'rgba(0,0,0,0.85)',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="rgba(0,0,0,0.85)" aria-hidden="true">
              <path d="M12 3C6.477 3 2 6.617 2 11.08c0 2.85 1.818 5.357 4.566 6.82l-.947 3.538a.3.3 0 0 0 .461.316L10.29 19.2A12.1 12.1 0 0 0 12 19.16c5.523 0 10-3.617 10-8.08S17.523 3 12 3z"/>
            </svg>
            카카오로 로그인
          </button>

          {/* Google */}
          <button
            type="button"
            onClick={() => { const id = env.googleClientId; if (id) authorizeWithGoogle(id); }}
            style={{
              width: '100%',
              padding: '13px',
              border: `1px solid ${COLORS.border}`,
              borderRadius: '8px',
              backgroundColor: COLORS.card,
              color: COLORS.textMain,
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Google로 로그인
          </button>

          {/* 네이버 */}
          <button
            type="button"
            onClick={() => { const id = env.naverClientId; if (id) authorizeWithNaver(id); }}
            style={{
              width: '100%',
              padding: '13px',
              border: 'none',
              borderRadius: '8px',
              backgroundColor: '#03C75A',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
              <path d="M16.273 12.845L7.376 0H0v24h7.727V11.155L16.624 24H24V0h-7.727z"/>
            </svg>
            네이버로 로그인
          </button>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ marginBottom: '8px' }}>
            <span style={{ fontSize: '14px', color: COLORS.textSub }}>비밀번호를 잊으셨나요?{' '}</span>
            <button
              type="button"
              onClick={() => navigate(routes.passwordReset)}
              style={{
                background: 'none',
                border: 'none',
                color: COLORS.primary,
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              비밀번호 찾기
            </button>
          </div>
          <span style={{ fontSize: '14px', color: COLORS.textSub }}>
            아직 계정이 없으신가요?{' '}
          </span>
          <button
            onClick={() => navigate(routes.signupTerms)}
            style={{
              background: 'none',
              border: 'none',
              color: COLORS.primary,
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            회원가입
          </button>
        </div>
      </div>
    </div>
  );
}
