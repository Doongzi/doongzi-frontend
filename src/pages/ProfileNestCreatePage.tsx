import { Home, LockKeyhole, MapPinned, UserRound } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import Navigation from '../components/common/Navigation';
import { useAuth } from '../context/AuthContext';
import { routes } from '../routes/paths';

type ProfileNestCreateLocationState = {
  fromSignup?: boolean;
  signupEmail?: string;
};

export default function ProfileNestCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isBootstrapped, isLoggedIn } = useAuth();
  const locationState = location.state as ProfileNestCreateLocationState | null;
  const isFromSignup = locationState?.fromSignup === true;
  const signupEmail = typeof locationState?.signupEmail === 'string' ? locationState.signupEmail : '';

  const COLORS = {
    bg: '#F2E5D5',
    card: '#FFFFFF',
    textMain: '#402211',
    textSub: '#857162',
    primary: '#A68263',
    primaryDark: '#8C6F5D',
    border: '#E6D8CC',
    white: '#FFFFFF',
    successBg: 'rgba(59, 122, 87, 0.08)',
    successText: '#3B7A57',
    mutedBg: 'rgba(166, 130, 99, 0.12)',
  } as const;

  if (!isBootstrapped) {
    return null;
  }

  const cardStyle = {
    backgroundColor: COLORS.card,
    borderRadius: '20px',
    border: `1px solid ${COLORS.border}`,
    boxShadow: '0 10px 30px rgba(64, 34, 17, 0.08)',
  } as const;

  const primaryActionLabel = isLoggedIn ? '마이페이지로 이동' : '로그인하고 계속하기';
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
    ? '회원가입이 완료되었습니다'
    : isLoggedIn
      ? '둥지 정보 등록 준비 중입니다'
      : '로그인 후 둥지 정보를 등록할 수 있어요';

  const description = isFromSignup
    ? '현재 백엔드에는 실제 둥지 생성 API가 아직 연결되지 않아, 먼저 로그인 후 프로필 영역으로 진입할 수 있게 흐름만 정리해두었습니다.'
    : isLoggedIn
      ? '프로필과 둥지 생성 흐름을 새 백엔드 기준으로 재정리하는 중입니다. 실제 생성 API가 붙기 전까지는 이 진입 페이지에서 다음 동선만 안내합니다.'
      : '이 경로는 회원가입 직후나 둥지 등록 진입용으로 사용됩니다. 로그인하면 같은 경로로 다시 돌아와 다음 단계를 이어갈 수 있습니다.';

  const steps = isLoggedIn
    ? [
        '현재 로그인 상태를 유지한 채 프로필 영역으로 이동할 수 있습니다.',
        '실제 둥지 생성 API가 준비되면 이 경로에서 바로 생성 폼으로 연결할 예정입니다.',
        '그 전까지는 체크리스트와 문서 분석 흐름만 먼저 사용할 수 있습니다.',
      ]
    : [
        '로그인하면 다시 이 경로로 돌아오도록 연결해두었습니다.',
        '실제 둥지 생성은 백엔드 nests API가 준비된 뒤 연결됩니다.',
        '지금은 인증 흐름과 진입 경로만 먼저 안정화한 상태입니다.',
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
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = COLORS.primaryDark;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = COLORS.primary;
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
                ? '로그인된 상태입니다. 다만 실제 둥지 생성 API는 아직 연결 전입니다.'
                : '아직 로그인 전입니다. 로그인 후 같은 경로로 다시 돌아오게 됩니다.'}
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
              연결 계획
            </h2>
            <p style={{ fontSize: '14px', lineHeight: '1.6', color: COLORS.textSub }}>
              백엔드 `nests` API가 구현되면 이 페이지는 안내 화면이 아니라 실제 둥지 생성/선택 화면으로 바뀔 예정입니다.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}
