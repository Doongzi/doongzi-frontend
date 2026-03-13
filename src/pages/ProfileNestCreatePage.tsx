import { Home, LockKeyhole, MapPinned, UserRound } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import Navigation from '../components/common/Navigation';
import { useAuth } from '../context/AuthContext';
import { routes } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_SHADOWS } from '../styles/theme';

type ProfileNestCreateLocationState = {
  fromSignup?: boolean;
  signupEmail?: string;
};

const COLORS = WARM_THEME_COLORS;

export default function ProfileNestCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isBootstrapped, isLoggedIn } = useAuth();
  const locationState = location.state as ProfileNestCreateLocationState | null;
  const isFromSignup = locationState?.fromSignup === true;
  const signupEmail = typeof locationState?.signupEmail === 'string' ? locationState.signupEmail : '';

  if (!isBootstrapped) {
    return null;
  }

  const cardStyle = {
    backgroundColor: COLORS.card,
    borderRadius: '20px',
    border: `1px solid ${COLORS.border}`,
    boxShadow: WARM_THEME_SHADOWS.floating,
  } as const;

  const primaryActionLabel = isLoggedIn ? '프로필 허브로 이동' : '로그인하고 둥지 흐름 보기';
  const primaryAction = () => {
    if (isLoggedIn) {
      navigate(routes.profile);
      return;
    }

    navigate(routes.login, {
      state: {
        from: {
          pathname: routes.profileNestNew,
        },
      },
    });
  };

  const headline = isFromSignup
    ? '회원가입이 완료됐습니다'
    : isLoggedIn
      ? '둥지 등록 흐름은 아직 준비 중입니다'
      : '로그인 후 둥지 등록 흐름을 확인할 수 있습니다';

  const description = isFromSignup
    ? '현재 백엔드에는 실제 둥지 생성 API가 아직 열려 있지 않습니다. 대신 가입 직후 사용자가 어디로 들어와야 하는지와 이후 동선을 이 페이지에서 먼저 안내합니다.'
    : isLoggedIn
      ? '프로필과 인증 흐름은 정리됐지만, 실제 둥지 생성 API는 아직 백엔드 구현 대기 상태입니다. 이 페이지는 그 사이의 진입점 역할만 합니다.'
      : '둥지 등록은 로그인 이후 진행됩니다. 로그인 후 다시 이 페이지로 돌아오도록 연결돼 있습니다.';

  const steps = isLoggedIn
    ? [
        '현재 로그인 세션 기준으로 프로필 허브와 체크리스트, 스캔 화면으로 이동할 수 있습니다.',
        '실제 둥지 생성 API가 열리면 이 페이지가 프로필 생성 폼의 시작점으로 바뀔 예정입니다.',
        '그 전까지는 문서 발급 테스트와 체크리스트 흐름을 먼저 확인하면 됩니다.',
      ]
    : [
        '로그인 후 다시 이 경로로 복귀하도록 보호 라우트 흐름이 연결돼 있습니다.',
        '실제 둥지 등록은 백엔드 nests API 구현 이후 활성화됩니다.',
        '지금은 인증과 체크리스트, 스캔 흐름부터 먼저 확인할 수 있습니다.',
      ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: COLORS.bg }}>
      <Navigation />

      <main
        style={{
          maxWidth: '960px',
          margin: '0 auto',
          padding: '48px 24px 64px',
        }}
      >
        <section
          style={{
            ...cardStyle,
            padding: '40px 32px',
            marginBottom: '24px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '84px',
              height: '84px',
              margin: '0 auto 20px',
              borderRadius: '50%',
              backgroundColor: COLORS.mutedBg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: COLORS.primary,
            }}
          >
            <MapPinned size={36} />
          </div>

          {isFromSignup ? (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '16px',
                padding: '10px 14px',
                borderRadius: '999px',
                backgroundColor: COLORS.successBg,
                color: COLORS.successText,
                fontSize: '13px',
                fontWeight: '700',
              }}
            >
              회원가입 완료
              {signupEmail ? ` · ${signupEmail}` : ''}
            </div>
          ) : null}

          <h1
            style={{
              fontSize: '32px',
              fontWeight: '800',
              color: COLORS.textMain,
              marginBottom: '12px',
            }}
          >
            {headline}
          </h1>
          <p
            style={{
              fontSize: '16px',
              lineHeight: '1.6',
              color: COLORS.textSub,
              marginBottom: '28px',
            }}
          >
            {description}
          </p>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <button
              onClick={primaryAction}
              style={{
                padding: '14px 22px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: COLORS.primary,
                color: COLORS.white,
                fontSize: '15px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.backgroundColor = COLORS.primaryDark;
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.backgroundColor = COLORS.primary;
              }}
            >
              {primaryActionLabel}
            </button>
            <button
              onClick={() => navigate(routes.checklist)}
              style={{
                padding: '14px 22px',
                borderRadius: '12px',
                border: `1px solid ${COLORS.border}`,
                backgroundColor: COLORS.card,
                color: COLORS.textMain,
                fontSize: '15px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              체크리스트로 이동
            </button>
            <button
              onClick={() => navigate(routes.home)}
              style={{
                padding: '14px 22px',
                borderRadius: '12px',
                border: `1px solid ${COLORS.border}`,
                backgroundColor: COLORS.card,
                color: COLORS.textMain,
                fontSize: '15px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              홈으로 이동
            </button>
          </div>
        </section>

        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '16px',
          }}
        >
          <article style={{ ...cardStyle, padding: '24px' }}>
            <LockKeyhole size={22} color={COLORS.primary} style={{ marginBottom: '12px' }} />
            <h2
              style={{
                fontSize: '18px',
                fontWeight: '700',
                color: COLORS.textMain,
                marginBottom: '8px',
              }}
            >
              현재 상태
            </h2>
            <p style={{ fontSize: '14px', lineHeight: '1.6', color: COLORS.textSub }}>
              {isLoggedIn
                ? '로그인 세션은 살아 있지만 실제 둥지 생성 API는 아직 백엔드에서 준비 중입니다.'
                : '먼저 로그인해야 이후 둥지 등록 흐름을 확인할 수 있습니다.'}
            </p>
          </article>

          <article style={{ ...cardStyle, padding: '24px' }}>
            <UserRound size={22} color={COLORS.primary} style={{ marginBottom: '12px' }} />
            <h2
              style={{
                fontSize: '18px',
                fontWeight: '700',
                color: COLORS.textMain,
                marginBottom: '8px',
              }}
            >
              다음 단계
            </h2>
            <ul
              style={{
                margin: 0,
                paddingLeft: '18px',
                color: COLORS.textSub,
                fontSize: '14px',
                lineHeight: '1.7',
              }}
            >
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </article>

          <article style={{ ...cardStyle, padding: '24px' }}>
            <Home size={22} color={COLORS.primary} style={{ marginBottom: '12px' }} />
            <h2
              style={{
                fontSize: '18px',
                fontWeight: '700',
                color: COLORS.textMain,
                marginBottom: '8px',
              }}
            >
              연결 상태
            </h2>
            <p style={{ fontSize: '14px', lineHeight: '1.6', color: COLORS.textSub }}>
              실제 둥지 생성과 조회는 백엔드 nests API가 준비되면 붙습니다. 그 전까지는 프로필, 스캔, 체크리스트 흐름만 먼저 확인합니다.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}
