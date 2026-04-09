import { CheckSquare, ChevronRight, FileText, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navigation from '../components/common/Navigation';
import { useAuth } from '../context/AuthContext';
import { routes } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_SHADOWS, WARM_THEME_RADII } from '../styles/theme';
import type { LucideIcon } from 'lucide-react';

const COLORS = WARM_THEME_COLORS;
const RADII = WARM_THEME_RADII;

const FEATURES: Array<{ icon: LucideIcon; title: string; desc: string }> = [
  { icon: FileText, title: '문서 자동 발급', desc: '등기부등본, 건축물대장을 클릭 한 번으로 발급하고 다운로드할 수 있어요.' },
  { icon: CheckSquare, title: '체크리스트', desc: '전문가 기준의 점검 항목을 하나씩 확인하며 안전하게 준비하세요.' },
  { icon: Shield, title: '위험 분석', desc: 'AI가 문서를 분석하고 계약 전 주의해야 할 위험 요소를 알려줘요.' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '80px', backgroundColor: COLORS.bg }}>
      <Navigation />

      {/* Hero */}
      <div style={{ textAlign: 'center', padding: '80px 20px 48px' }}>
        <div
          style={{
            display: 'inline-block',
            padding: '8px 16px',
            borderRadius: '30px',
            backgroundColor: COLORS.mutedBg,
            color: COLORS.primary,
            fontSize: '15px',
            fontWeight: '600',
            marginBottom: '20px',
          }}
        >
          전월세 계약 전 점검 흐름
        </div>
        <h1
          style={{
            fontSize: '42px',
            fontWeight: '800',
            color: COLORS.textMain,
            marginBottom: '16px',
            letterSpacing: '-0.5px',
          }}
        >
          안전한 전월세 계약, 둥지에서 시작하세요
        </h1>
        <p
          style={{
            fontSize: '17px',
            color: COLORS.textSub,
            fontWeight: 500,
            lineHeight: 1.7,
            marginBottom: '36px',
            maxWidth: '560px',
            marginLeft: 'auto',
            marginRight: 'auto',
          }}
        >
          등기부등본·건축물대장 자동 발급, AI 위험 분석, 체크리스트까지 한 곳에서.
        </p>

        {/* CTA */}
        {isLoggedIn ? (
          <button
            onClick={() => navigate(routes.nests)}
            style={{
              padding: '14px 32px',
              borderRadius: RADII.lg,
              border: 'none',
              backgroundColor: COLORS.primary,
              color: COLORS.white,
              fontSize: '17px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: WARM_THEME_SHADOWS.card,
            }}
          >
            내 둥지 보기
            <ChevronRight size={20} />
          </button>
        ) : (
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button
              onClick={() => navigate(routes.login)}
              style={{
                padding: '14px 28px',
                borderRadius: RADII.lg,
                border: `1px solid ${COLORS.border}`,
                backgroundColor: COLORS.card,
                color: COLORS.textMain,
                fontSize: '16px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              로그인
            </button>
            <button
              onClick={() => navigate(routes.signup)}
              style={{
                padding: '14px 28px',
                borderRadius: RADII.lg,
                border: 'none',
                backgroundColor: COLORS.primary,
                color: COLORS.white,
                fontSize: '16px',
                fontWeight: '700',
                cursor: 'pointer',
                boxShadow: WARM_THEME_SHADOWS.card,
              }}
            >
              회원가입
            </button>
          </div>
        )}
      </div>

      {/* 특징 카드 */}
      <div
        style={{
          maxWidth: '900px',
          margin: '0 auto',
          padding: '0 24px',
          display: 'flex',
          gap: '24px',
          justifyContent: 'center',
        }}
      >
        {FEATURES.map((f) => (
          <div
            key={f.title}
            style={{
              flex: 1,
              padding: '32px 24px',
              borderRadius: RADII.lg,
              backgroundColor: COLORS.card,
              border: `1px solid ${COLORS.border}`,
              boxShadow: WARM_THEME_SHADOWS.card,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                margin: '0 auto 16px',
                borderRadius: '50%',
                backgroundColor: COLORS.mutedBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: COLORS.primary,
              }}
            >
              <f.icon size={24} />
            </div>
            <h3
              style={{
                fontSize: '18px',
                fontWeight: 800,
                color: COLORS.textMain,
                marginBottom: '8px',
              }}
            >
              {f.title}
            </h3>
            <p
              style={{
                fontSize: '14px',
                color: COLORS.textSub,
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              {f.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
