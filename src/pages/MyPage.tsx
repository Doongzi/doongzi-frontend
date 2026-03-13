import { ExternalLink, FileText, MapPinned, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navigation from '../components/common/Navigation';
import { useAuth } from '../context/AuthContext';
import { routes } from '../routes/paths';

const COLORS = {
  bg: '#F2E5D5',
  card: '#FFFFFF',
  textMain: '#402211',
  textSub: '#857162',
  primary: '#A68263',
  primaryDark: '#8C6F5D',
  border: '#E6D8CC',
  white: '#FFFFFF',
  mutedBg: 'rgba(166, 130, 99, 0.12)',
  successBg: 'rgba(59, 122, 87, 0.08)',
  successText: '#3B7A57',
  warningBg: 'rgba(140, 7, 7, 0.08)',
  warningText: '#8C0707',
} as const;

const cardStyle = {
  backgroundColor: COLORS.card,
  borderRadius: '20px',
  border: `1px solid ${COLORS.border}`,
  boxShadow: '0 10px 30px rgba(64, 34, 17, 0.08)',
} as const;

const formatDateTime = (value: number) =>
  new Date(value).toLocaleString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export default function MyPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const accessTokenExpiresAt = session ? session.issuedAt + session.expiresIn * 1000 : null;

  const actionCards = [
    {
      title: '체크리스트 이어가기',
      description: '현재 프론트와 백엔드에서 가장 먼저 맞춰야 하는 핵심 사용자 흐름입니다.',
      buttonLabel: '체크리스트로 이동',
      onClick: () => navigate(routes.checklist),
      icon: FileText,
    },
    {
      title: '문서 발급/스캔 확인',
      description: '문서 업로드와 발급 흐름은 scan 영역에서 먼저 이어갈 수 있습니다.',
      buttonLabel: 'scan 화면으로 이동',
      onClick: () => navigate(routes.scan),
      icon: ExternalLink,
    },
    {
      title: '둥지 등록 진입',
      description: '실제 nests API는 아직 비어 있어서, 현재는 전용 진입 페이지에서 다음 단계를 안내합니다.',
      buttonLabel: '둥지 진입 페이지 보기',
      onClick: () => navigate(routes.profileNestNew),
      icon: MapPinned,
    },
  ] as const;

  const readyItems = [
    '로그인 세션 유지와 보호 라우트 동작',
    '회원가입 후 profile/nests/new 진입 흐름',
    '체크리스트와 scan 화면으로의 공용 진입',
  ];

  const blockedItems = [
    '사용자 상세 프로필 조회/수정 API',
    '둥지 생성/조회/선택 API',
    '가짜 대화기록, 저장 링크, 관심주택 같은 레거시 mock 섹션',
  ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: COLORS.bg }}>
      <Navigation />

      <main
        style={{
          maxWidth: '1080px',
          margin: '0 auto',
          padding: '48px 24px 72px',
        }}
      >
        <section
          style={{
            ...cardStyle,
            padding: '40px 32px',
            marginBottom: '24px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '24px',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ flex: '1 1 420px' }}>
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
                로그인 세션 활성
              </div>

              <h1
                style={{
                  margin: '0 0 12px',
                  fontSize: '34px',
                  lineHeight: '1.2',
                  fontWeight: '800',
                  color: COLORS.textMain,
                }}
              >
                프로필 허브
              </h1>
              <p
                style={{
                  margin: 0,
                  fontSize: '16px',
                  lineHeight: '1.7',
                  color: COLORS.textSub,
                }}
              >
                기존 마이페이지의 목업 탭과 가짜 데이터를 걷어내고, 현재 실제로 연결 가능한 동선과 상태만 남긴
                최소 화면입니다. 사용자 상세 프로필과 둥지 CRUD는 백엔드 API가 준비되면 이 영역에 다시 붙일 예정입니다.
              </p>
            </div>

            <div
              style={{
                ...cardStyle,
                flex: '0 1 320px',
                padding: '24px',
                backgroundColor: '#FFFDFC',
              }}
            >
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  backgroundColor: COLORS.mutedBg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '16px',
                  color: COLORS.primary,
                }}
              >
                <UserRound size={28} />
              </div>
              <div style={{ display: 'grid', gap: '12px' }}>
                <div>
                  <div style={{ fontSize: '13px', color: COLORS.textSub, marginBottom: '4px' }}>토큰 타입</div>
                  <div style={{ fontSize: '15px', color: COLORS.textMain, fontWeight: '700' }}>
                    {session?.tokenType ?? 'Bearer'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '13px', color: COLORS.textSub, marginBottom: '4px' }}>세션 발급 시각</div>
                  <div style={{ fontSize: '15px', color: COLORS.textMain, fontWeight: '700' }}>
                    {session ? formatDateTime(session.issuedAt) : '확인 불가'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '13px', color: COLORS.textSub, marginBottom: '4px' }}>액세스 토큰 만료</div>
                  <div style={{ fontSize: '15px', color: COLORS.textMain, fontWeight: '700' }}>
                    {accessTokenExpiresAt ? formatDateTime(accessTokenExpiresAt) : '확인 불가'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          {actionCards.map(({ title, description, buttonLabel, onClick, icon: Icon }) => (
            <article key={title} style={{ ...cardStyle, padding: '24px' }}>
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '16px',
                  backgroundColor: COLORS.mutedBg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: COLORS.primary,
                  marginBottom: '16px',
                }}
              >
                <Icon size={24} />
              </div>
              <h2
                style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  color: COLORS.textMain,
                  margin: '0 0 10px',
                }}
              >
                {title}
              </h2>
              <p
                style={{
                  fontSize: '14px',
                  lineHeight: '1.6',
                  color: COLORS.textSub,
                  margin: '0 0 20px',
                }}
              >
                {description}
              </p>
              <button
                onClick={onClick}
                style={{
                  width: '100%',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: COLORS.primary,
                  color: COLORS.white,
                  fontSize: '14px',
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
                {buttonLabel}
              </button>
            </article>
          ))}
        </section>

        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '16px',
          }}
        >
          <article style={{ ...cardStyle, padding: '24px' }}>
            <h2
              style={{
                fontSize: '18px',
                fontWeight: '700',
                color: COLORS.textMain,
                margin: '0 0 14px',
              }}
            >
              지금 가능한 것
            </h2>
            <ul
              style={{
                margin: 0,
                paddingLeft: '18px',
                color: COLORS.textSub,
                fontSize: '14px',
                lineHeight: '1.8',
              }}
            >
              {readyItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>

          <article style={{ ...cardStyle, padding: '24px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '14px',
                padding: '8px 12px',
                borderRadius: '999px',
                backgroundColor: COLORS.warningBg,
                color: COLORS.warningText,
                fontSize: '13px',
                fontWeight: '700',
              }}
            >
              백엔드 대기 상태
            </div>
            <ul
              style={{
                margin: 0,
                paddingLeft: '18px',
                color: COLORS.textSub,
                fontSize: '14px',
                lineHeight: '1.8',
              }}
            >
              {blockedItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        </section>
      </main>
    </div>
  );
}
