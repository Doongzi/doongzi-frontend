import { isAxiosError } from 'axios';
import { Lock, Mail } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { authAPI, createAuthSession } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { routes } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_SHADOWS } from '../styles/theme';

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
            <div
              style={{
                marginBottom: '16px',
                padding: '12px 14px',
                borderRadius: '8px',
                backgroundColor: COLORS.errorBg,
                color: COLORS.errorText,
                fontSize: '13px',
                lineHeight: '1.5',
              }}
            >
              {errorMessage}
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

        <div style={{ textAlign: 'center' }}>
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
