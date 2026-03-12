import { useNavigate } from 'react-router-dom';
import { Home, MapPinned, UserRound } from 'lucide-react';
import Navigation from '../components/common/Navigation';
import { routes } from '../routes/paths';

export default function ProfileNestCreatePage() {
  const navigate = useNavigate();

  const COLORS = {
    bg: '#F2E5D5',
    card: '#FFFFFF',
    textMain: '#402211',
    textSub: '#857162',
    primary: '#A68263',
    primaryDark: '#8C6F5D',
    border: '#E6D8CC',
    white: '#FFFFFF',
  };

  const cardStyle = {
    backgroundColor: COLORS.card,
    borderRadius: '20px',
    border: `1px solid ${COLORS.border}`,
    boxShadow: '0 10px 30px rgba(64, 34, 17, 0.08)',
  } as const;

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
              backgroundColor: 'rgba(166, 130, 99, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: COLORS.primary,
            }}
          >
            <MapPinned size={36} />
          </div>

          <h1
            style={{
              fontSize: '32px',
              fontWeight: '800',
              color: COLORS.textMain,
              marginBottom: '12px',
            }}
          >
            둥지 정보를 먼저 준비해 주세요
          </h1>
          <p
            style={{
              fontSize: '16px',
              lineHeight: '1.6',
              color: COLORS.textSub,
              marginBottom: '28px',
            }}
          >
            백엔드 로그인 응답이 이 경로를 사용하고 있어서 프론트에도 route shell을 먼저 연결했습니다.
            실제 둥지 생성 연동은 다음 단계에서 `nests` API 기준으로 붙일 예정입니다.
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
              onClick={() => navigate(routes.profile)}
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
              프로필 화면으로 이동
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
            <UserRound size={22} color={COLORS.primary} style={{ marginBottom: '12px' }} />
            <h2
              style={{
                fontSize: '18px',
                fontWeight: '700',
                color: COLORS.textMain,
                marginBottom: '8px',
              }}
            >
              사용자 정보
            </h2>
            <p style={{ fontSize: '14px', lineHeight: '1.6', color: COLORS.textSub }}>
              `/profile` 영역을 기준으로 인증 이후 화면 흐름을 맞춥니다.
            </p>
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
              둥지 생성
            </h2>
            <p style={{ fontSize: '14px', lineHeight: '1.6', color: COLORS.textSub }}>
              실제 `POST /api/v1/nests` 연동 전까지는 placeholder 상태를 명시적으로 보여줍니다.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}
