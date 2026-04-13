import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { routes } from '../routes/paths';
import {
  ShieldCheck,
  FileSearch,
  FileText,
  ArrowRight,
  CheckCircle,
  ChevronRight,
  AlertTriangle,
  BarChart3,
  Lock,
  Zap,
  ClipboardList,
  Home,
  Building2,
  TrendingUp,
} from 'lucide-react';
import { WARM_THEME_COLORS, WARM_THEME_SHADOWS, WARM_THEME_RADII } from '../styles/theme';

const COLORS = WARM_THEME_COLORS;
const SHADOWS = WARM_THEME_SHADOWS;
const RADII = WARM_THEME_RADII;

// 테마에 없는 랜딩 전용 색상
const LOCAL = {
  iconBg:  '#E0D5CD',
  warn:    '#A1887F',
  warnBg:  '#EFEBE9',
} as const;

// ─── 데이터 ────────────────────────────────────────────────────────────────────
const STATS = [
  { value: '14단계+', label: 'HUG 보증보험 요건 자동 검증' },
  { value: '3종', label: '서류 즉시 발급 및 AI 분석' },
  { value: '0회', label: '사이트 이탈 없이 전 과정 처리' },
];

const CHECKLIST_TABS = [
  {
    label: '오피스텔 전세',
    icon: Building2,
    badge: '전세 2억',
    items: [
      { text: '위반건축물 여부 확인 (업무용/주거용 구분)', level: 'danger' },
      { text: '선순위 채권 및 근저당권 말소 조건 확인', level: 'danger' },
      { text: 'HUG 전세보증보험 가입 가능 여부', level: 'amber' },
      { text: '임대인 세금 체납 내역 요청', level: 'amber' },
      { text: '확정일자·전입신고 우선순위 점검', level: 'success' },
    ],
  },
  {
    label: '아파트 월세',
    icon: Home,
    badge: '월세',
    items: [
      { text: '근저당권 설정 금액 대비 보증금 비율 확인', level: 'danger' },
      { text: '임차권등기명령 이력 조회', level: 'amber' },
      { text: '관리비 연체 여부 확인', level: 'success' },
      { text: '계약 갱신 요구권 사용 여부 확인', level: 'success' },
      { text: '특약 사항 법적 효력 점검', level: 'success' },
    ],
  },
];

const FLOW_STEPS = [
  { icon: Home, label: '주택 정보 입력', sub: '유형·보증금·주소' },
  { icon: ClipboardList, label: '맞춤 체크리스트 생성', sub: '계약 조건 반영' },
  { icon: FileText, label: '서류 발급 & AI 분석', sub: '등기부등본 자동 처리' },
  { icon: ShieldCheck, label: '위험 리포트 확인', sub: '보증보험 가능 여부 포함' },
];

const PROBLEMS = [
  {
    icon: FileSearch,
    title: '서류 해석의 어려움',
    body: '등기부등본을 발급받아도 어디를 봐야 할지, 무엇이 위험한지 판단하기 어렵습니다.',
  },
  {
    icon: ClipboardList,
    title: '일반적인 체크리스트의 한계',
    body: '오피스텔과 아파트, 전세와 월세는 확인 항목이 다르지만 PDF는 모두에게 같은 리스트를 줍니다.',
  },
  {
    icon: BarChart3,
    title: '보증보험 요건의 복잡함',
    body: '14단계 이상의 가입 요건을 사용자가 직접 하나씩 확인하는 것은 현실적으로 불가능합니다.',
  },
];

const TRUST_ITEMS = [
  {
    icon: Lock,
    title: '공식 데이터 기반',
    body: '인터넷등기소, 국토교통부 등 공공 데이터를 직접 활용해 분석합니다.',
  },
  {
    icon: ShieldCheck,
    title: 'AI 교차 검증',
    body: '단순 OCR이 아닌 복수의 서류를 상호 비교·검증해 오류 가능성을 최소화합니다.',
  },
  {
    icon: BarChart3,
    title: '전문가 기준 체계',
    body: 'HUG 보증보험 요건, 법원 등기 기준 등 실무 체계를 정확히 반영합니다.',
  },
];

// ─── 헬퍼 ──────────────────────────────────────────────────────────────────────
function levelStyle(level: string): { bg: string; border: string; text: string; dot: string; label: string } {
  if (level === 'danger') return { bg: COLORS.errorBg,   border: 'rgba(140,7,7,0.15)',    text: COLORS.error,   dot: COLORS.error,   label: '필수 확인' };
  if (level === 'amber')  return { bg: LOCAL.warnBg,     border: 'rgba(161,136,127,0.25)', text: LOCAL.warn,    dot: LOCAL.warn,     label: '주의' };
  return                         { bg: COLORS.successBg, border: 'rgba(59,122,87,0.15)',   text: COLORS.success, dot: COLORS.success, label: '권장' };
}

// ─── 공통 섹션 레이블 ───────────────────────────────────────────────────────────
function SectionBadge({ icon: Icon, text }: { icon: React.ElementType; text: string }) {
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '6px 14px', borderRadius: RADII.pill,
      background: COLORS.mutedBg, color: COLORS.primary,
      fontSize: 12, fontWeight: 700, letterSpacing: '0.04em',
      marginBottom: 16,
    }}>
      <Icon size={12} /> {text}
    </div>
  );
}

// ─── 체크리스트 데모 ────────────────────────────────────────────────────────────
function ChecklistDemo() {
  const [active, setActive] = useState(0);
  const tab = CHECKLIST_TABS[active];

  return (
    <div style={{ background: COLORS.card, borderRadius: RADII.xl, border: `1px solid ${COLORS.border}`, boxShadow: SHADOWS.floating, overflow: 'hidden' }}>
      {/* 탭 */}
      <div style={{ display: 'flex', borderBottom: `1px solid ${COLORS.border}` }}>
        {CHECKLIST_TABS.map((t, i) => {
          const Icon = t.icon;
          const isActive = active === i;
          return (
            <button key={t.label} onClick={() => setActive(i)} style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              padding: '14px 8px', border: 'none', cursor: 'pointer',
              background: isActive ? COLORS.mutedBg : 'transparent',
              color: isActive ? COLORS.primaryDark : COLORS.textMuted,
              fontSize: 13, fontWeight: isActive ? 700 : 500,
              borderBottom: isActive ? `2px solid ${COLORS.primary}` : '2px solid transparent',
              transition: 'all 0.15s',
            }}>
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* 필터 태그 */}
      <div style={{ padding: '14px 20px 0', display: 'flex', gap: 8 }}>
        <span style={{ padding: '4px 12px', borderRadius: RADII.pill, background: COLORS.mutedBg, color: COLORS.primary, fontSize: 12, fontWeight: 700 }}>
          {tab.label}
        </span>
        <span style={{ padding: '4px 12px', borderRadius: RADII.pill, background: COLORS.mutedBg, color: COLORS.primary, fontSize: 12, fontWeight: 700 }}>
          {tab.badge}
        </span>
      </div>

      {/* 아이템 */}
      <div style={{ padding: '14px 20px 8px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {tab.items.map((item, i) => {
          const s = levelStyle(item.level);
          return (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '11px 14px', borderRadius: RADII.md,
              background: s.bg, border: `1px solid ${s.border}`,
            }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
              <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: COLORS.textMain }}>{item.text}</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: s.text, flexShrink: 0 }}>{s.label}</span>
            </div>
          );
        })}
      </div>

      <p style={{ padding: '10px 20px 16px', fontSize: 11, color: COLORS.textMuted }}>
        * 입력하신 계약 조건에 맞게 자동 생성된 항목입니다.
      </p>
    </div>
  );
}

// ─── 보증보험 데모 ──────────────────────────────────────────────────────────────
function InsuranceDemo() {
  const rows = [
    { label: '공시가격 대비 전세금 비율', result: '126% → 적정', ok: true },
    { label: '선순위 채권 합산 금액', result: '0원 (해당 없음)', ok: true },
    { label: '임대인 국세 체납 여부', result: '추가 확인 필요', ok: false },
    { label: '건물 위반건축물 등록 여부', result: '해당 없음', ok: true },
    { label: '임차권등기 이력', result: '없음', ok: true },
    { label: '전세금 반환보증 이력', result: '해당 없음', ok: true },
  ];
  return (
    <div style={{ background: COLORS.card, borderRadius: RADII.xl, border: `1px solid ${COLORS.border}`, boxShadow: SHADOWS.floating, overflow: 'hidden' }}>
      <div style={{ padding: '16px 20px', borderBottom: `1px solid ${COLORS.border}`, display: 'flex', alignItems: 'center', gap: 8, background: COLORS.cardSoft }}>
        <ShieldCheck size={15} color={COLORS.primary} />
        <span style={{ fontSize: 13, fontWeight: 600, color: COLORS.textMain }}>HUG 전세보증보험 가입 요건 검토</span>
        <span style={{ marginLeft: 'auto', fontSize: 11, color: COLORS.textMuted }}>14개 항목</span>
      </div>
      <div style={{ padding: '12px 20px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {rows.map((row) => (
          <div key={row.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: `1px solid ${COLORS.border}` }}>
            <span style={{ fontSize: 13, color: COLORS.textSub }}>{row.label}</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: row.ok ? COLORS.success : LOCAL.warn, display: 'flex', alignItems: 'center', gap: 4 }}>
              {row.ok ? <CheckCircle size={13} /> : <AlertTriangle size={13} />} {row.result}
            </span>
          </div>
        ))}
      </div>
      <div style={{ margin: '0 20px 20px', padding: '14px 18px', background: COLORS.successBg, border: `1px solid rgba(59,122,87,0.2)`, borderRadius: RADII.md, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: COLORS.textMain }}>가입 가능 여부</span>
        <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.success, display: 'flex', alignItems: 'center', gap: 4 }}>
          <CheckCircle size={14} /> 조건부 가능 (1개 항목 추가 확인)
        </span>
      </div>
    </div>
  );
}

// ─── 원스톱 데모 ────────────────────────────────────────────────────────────────
function OnestopDemo() {
  const steps = [
    '등기부등본 발급 요청',
    'OCR 텍스트 자동 추출',
    '권리관계 교차 검증',
    '위험 요소 분류',
    '최종 리포트 생성',
  ];
  return (
    <div style={{ background: COLORS.card, borderRadius: RADII.xl, border: `1px solid ${COLORS.border}`, boxShadow: SHADOWS.floating, overflow: 'hidden' }}>
      <div style={{ padding: '16px 20px', borderBottom: `1px solid ${COLORS.border}`, display: 'flex', alignItems: 'center', gap: 8, background: COLORS.cardSoft }}>
        <FileSearch size={15} color={COLORS.primary} />
        <span style={{ fontSize: 13, fontWeight: 600, color: COLORS.textMain }}>분석 진행 상황</span>
        <span style={{ marginLeft: 'auto', fontSize: 11, color: COLORS.success, fontWeight: 700 }}>완료</span>
      </div>
      <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {steps.map((step, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: COLORS.success, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <CheckCircle size={16} color="#fff" />
            </div>
            <div style={{ flex: 1 }}>
              <span style={{ fontSize: 13, fontWeight: 500, color: COLORS.textMain }}>{step}</span>
            </div>
            <span style={{ fontSize: 11, fontWeight: 700, color: COLORS.success, background: COLORS.successBg, padding: '3px 10px', borderRadius: RADII.pill }}>완료</span>
          </div>
        ))}
      </div>
      <div style={{ margin: '0 20px 20px', padding: '16px 18px', background: COLORS.primary, borderRadius: RADII.md, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>근저당권 위험도</span>
        <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.bg, display: 'flex', alignItems: 'center', gap: 4 }}>
          <ShieldCheck size={14} /> 안전
        </span>
      </div>
    </div>
  );
}

// ─── 차별점 섹션 아이템 ─────────────────────────────────────────────────────────
interface DiffItem {
  icon: React.ElementType;
  badge: string;
  title: string;
  body: string;
  point: string;
  pointBody: string;
  visual: React.ReactNode;
  reverse?: boolean;
}

function DiffRow({ icon: Icon, badge, title, body, point, pointBody, visual, reverse }: DiffItem) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      gap: 48,
      alignItems: 'center',
    }}>
      <div style={{ order: reverse ? 2 : 1 }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '6px 14px', borderRadius: RADII.pill,
          background: COLORS.mutedBg, color: COLORS.primary,
          fontSize: 12, fontWeight: 700, marginBottom: 16,
        }}>
          <Icon size={12} /> {badge}
        </div>
        <h3 style={{ fontSize: 24, fontWeight: 800, color: COLORS.textMain, lineHeight: 1.3, marginBottom: 16 }}>
          {title}
        </h3>
        <p style={{ fontSize: 15, color: COLORS.textSub, lineHeight: 1.75, marginBottom: 20 }}>{body}</p>
        <div style={{ background: COLORS.cardSoft, border: `1px solid ${COLORS.border}`, borderRadius: RADII.lg, padding: '16px 20px' }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: COLORS.textMain, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <TrendingUp size={13} color={COLORS.primary} /> {point}
          </p>
          <p style={{ fontSize: 13, color: COLORS.textSub }}>{pointBody}</p>
        </div>
      </div>
      <div style={{ order: reverse ? 1 : 2 }}>{visual}</div>
    </div>
  );
}

// 섹션 공통 스타일 헬퍼
const fullSection = (bg: string, extra?: React.CSSProperties): React.CSSProperties => ({
  minHeight: '100vh',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  background: bg,
  padding: '80px 24px 80px',
  boxSizing: 'border-box',
  ...extra,
});

// ─── 랜딩 전용 헤더 ────────────────────────────────────────────────────────────
function LandingHeader() {
  const navigate = useNavigate();

  const NAV_LINKS = [
    { label: '서비스 소개', href: '#problem' },
    { label: '핵심 기능', href: '#diff1' },
    { label: '신뢰 기반', href: '#trust' },
  ];

  return (
    <nav style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 100,
      backgroundColor: 'rgba(255, 255, 255, 0.85)',
      backdropFilter: 'blur(10px)',
      WebkitBackdropFilter: 'blur(10px)',
      borderBottom: `1px solid ${COLORS.borderTranslucent}`,
      padding: '16px 40px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      boxShadow: SHADOWS.subtle,
    }}>
      {/* 좌측: 앵커 링크 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
        {NAV_LINKS.map((item) => (
          <a key={item.label} href={item.href} style={{
            fontSize: 14, fontWeight: 500, color: COLORS.textSub,
            textDecoration: 'none',
          }}>
            {item.label}
          </a>
        ))}
      </div>

      {/* 중앙: 로고 */}
      <div
        onClick={() => navigate('/')}
        style={{
          position: 'absolute',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          cursor: 'pointer',
        }}
      >
        <img src="/logo.png" alt="둥지 로고" style={{ width: 50, height: 50, objectFit: 'contain' }} />
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ fontSize: 24, fontWeight: 800, color: COLORS.textMain, letterSpacing: '-0.5px' }}>둥지</span>
          <span style={{ fontSize: 20, fontWeight: 500, color: COLORS.textSub }}>전세 사기 예방</span>
        </div>
      </div>

      {/* 우측: 로그인 / 회원가입 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          onClick={() => navigate('/login')}
          style={{
            background: 'none', border: 'none',
            color: COLORS.textSub, fontSize: 14, fontWeight: 600,
            cursor: 'pointer', padding: '8px 16px',
          }}
        >
          로그인
        </button>
        <button
          onClick={() => navigate('/signup')}
          style={{
            backgroundColor: COLORS.primary, border: 'none',
            color: COLORS.white, fontSize: 14, fontWeight: 600,
            cursor: 'pointer', padding: '10px 24px',
            borderRadius: 20, boxShadow: SHADOWS.subtle,
            transition: 'transform 0.2s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.backgroundColor = COLORS.primaryDark;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.backgroundColor = COLORS.primary;
          }}
        >
          회원가입
        </button>
      </div>
    </nav>
  );
}

// ─── 메인 페이지 ───────────────────────────────────────────────────────────────
export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div style={{ fontFamily: "'Pretendard Variable', Pretendard, -apple-system, sans-serif", color: COLORS.textMain, overflowX: 'hidden' }}>

      <LandingHeader />

      {/* ── 1. Hero ── */}
      <section style={{ ...fullSection('#ffffff'), position: 'relative', overflow: 'hidden', paddingTop: 162 }}>
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '800px', height: '800px',
          background: 'radial-gradient(circle, rgba(166,130,99,0.09) 0%, rgba(140,7,7,0.04) 45%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        <div style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center', position: 'relative', width: '100%' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '7px 16px', borderRadius: RADII.pill,
            border: `1px solid ${COLORS.border}`, background: COLORS.mutedBg,
            color: COLORS.primary, fontSize: 12, fontWeight: 700,
            letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 28,
          }}>
            <Lock size={12} /> 전세사기 예방 솔루션
          </div>

          <h1 style={{ fontSize: 'clamp(34px, 5vw, 56px)', fontWeight: 900, color: COLORS.textMain, lineHeight: 1.15, letterSpacing: '-1.5px', marginBottom: 24 }}>
            복잡한 임대차 계약,<br />
            <span style={{ color: COLORS.error }}>AI가 빠짐없이 검토</span>합니다
          </h1>

          <p style={{ fontSize: 'clamp(15px, 2vw, 18px)', color: COLORS.textSub, margin: '0 auto 44px', lineHeight: 1.8 }}>
            서류 발급부터 권리 분석, 보증보험 가입 가능 여부까지.<br />
            전문가 수준의 계약 전 검토를 누구나 쉽게.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
            <button
              onClick={() => navigate(routes.login)}
              style={{
                padding: '16px 36px', borderRadius: RADII.lg, border: 'none', cursor: 'pointer',
                background: COLORS.error, color: '#fff', fontSize: 16, fontWeight: 800,
                display: 'flex', alignItems: 'center', gap: 8,
                boxShadow: '0 6px 20px rgba(140,7,7,0.25)',
              }}
            >
              지금 바로 시작하기 <ArrowRight size={18} />
            </button>
            <button
              onClick={() => document.getElementById('problem')?.scrollIntoView({ behavior: 'smooth' })}
              style={{
                padding: '16px 36px', borderRadius: RADII.lg, cursor: 'pointer',
                background: 'transparent', color: COLORS.textMain, fontSize: 16, fontWeight: 600,
                border: `1px solid ${COLORS.border}`,
              }}
            >
              서비스 둘러보기
            </button>
          </div>
        </div>
      </section>

      {/* ── 2. 문제 제기 ── */}
      <section id="problem" style={fullSection('linear-gradient(to bottom, #ffffff 0%, #F4F0EC 100%)')}>
        <div style={{ maxWidth: 860, margin: '0 auto', textAlign: 'center', width: '100%' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: RADII.pill, background: COLORS.errorBg, color: COLORS.error, fontSize: 12, fontWeight: 700, marginBottom: 20 }}>
            <AlertTriangle size={12} /> 전세 계약, 혼자 하기엔 너무 복잡합니다
          </div>
          <h2 style={{ fontSize: 'clamp(24px, 3.5vw, 34px)', fontWeight: 900, marginBottom: 20, lineHeight: 1.3 }}>
            인터넷 검색만으론<br />알 수 없는 것들이 있습니다
          </h2>
          <p style={{ fontSize: 16, color: COLORS.textSub, lineHeight: 1.8, maxWidth: 540, margin: '0 auto 56px' }}>
            전세사기의 대부분은 '몰라서' 생기는 피해입니다. 선순위 채권이 얼마인지, 보증보험에 가입할 수 있는지, 이 집이 위반건축물인지—혼자 확인하기에는 너무 많고 복잡합니다.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24 }}>
            {PROBLEMS.map(({ icon: Icon, title, body }) => (
              <div key={title} style={{ background: COLORS.cardSoft, border: `1px solid ${COLORS.border}`, borderRadius: RADII.xl, padding: '32px 28px', textAlign: 'left' }}>
                <div style={{ width: 48, height: 48, background: COLORS.errorBg, borderRadius: RADII.md, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                  <Icon size={22} color={COLORS.error} />
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10, color: COLORS.textMain }}>{title}</h3>
                <p style={{ fontSize: 14, color: COLORS.textSub, lineHeight: 1.7 }}>{body}</p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ── 2-B. 통계 & 이용 흐름 ── */}
      <section style={fullSection('linear-gradient(to bottom, #F4F0EC 0%, #EDE7DF 100%)')}>
        <div style={{ maxWidth: 800, margin: '0 auto', textAlign: 'center', width: '100%' }}>

          {/* 섹션 헤드 */}
          <SectionBadge icon={ShieldCheck} text="둥지가 만드는 변화" />
          <h2 style={{ fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: 900, color: COLORS.textMain, marginBottom: 12, lineHeight: 1.3 }}>
            전세 계약, 이제 혼자서도 빈틈없이
          </h2>
          <p style={{ fontSize: 15, color: COLORS.textSub, lineHeight: 1.75, maxWidth: 480, margin: '0 auto 52px' }}>
            둥지는 복잡한 임대차 계약 과정을 단계별로 안내하고,<br />놓치기 쉬운 항목을 자동으로 짚어줍니다.
          </p>

          {/* 통계 */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 16, marginBottom: 80 }}>
            {STATS.map((s) => (
              <div key={s.label} style={{
                flex: '1 1 180px', maxWidth: 240,
                padding: '28px 20px', borderRadius: RADII.xl,
                background: COLORS.card, border: `1px solid ${COLORS.border}`,
                boxShadow: SHADOWS.subtle, textAlign: 'center',
              }}>
                <p style={{ fontSize: 32, fontWeight: 900, color: COLORS.primary, letterSpacing: '-1px', marginBottom: 8 }}>{s.value}</p>
                <p style={{ fontSize: 13, color: COLORS.textSub, lineHeight: 1.5 }}>{s.label}</p>
              </div>
            ))}
          </div>

          {/* 이용 흐름 */}
          <p style={{ fontSize: 14, color: COLORS.textSub, marginBottom: 40 }}>
            정보 입력부터 최종 리포트까지, 4단계로 끝납니다.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'center', gap: 8 }}>
            {FLOW_STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <React.Fragment key={step.label}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, minWidth: 110 }}>
                    <div style={{
                      width: 52, height: 52, borderRadius: '50%',
                      background: LOCAL.iconBg,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      position: 'relative',
                    }}>
                      <Icon size={22} color={COLORS.primary} />
                      <span style={{
                        position: 'absolute', top: -6, right: -6,
                        width: 18, height: 18, borderRadius: '50%',
                        background: COLORS.primary, color: '#fff',
                        fontSize: 10, fontWeight: 800,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>{i + 1}</span>
                    </div>
                    <p style={{ fontSize: 13, fontWeight: 700, color: COLORS.textMain, textAlign: 'center' }}>{step.label}</p>
                    <p style={{ fontSize: 12, color: COLORS.textMuted, textAlign: 'center' }}>{step.sub}</p>
                  </div>
                  {i < FLOW_STEPS.length - 1 && (
                    <ChevronRight size={18} color={COLORS.border} style={{ flexShrink: 0, marginTop: 16 }} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 3. 차별점 ① 맞춤형 체크리스트 ── */}
      <section id="diff1" style={fullSection(COLORS.bg)}>
        <div style={{ maxWidth: 960, margin: '0 auto', width: '100%' }}>
          <div style={{ textAlign: 'center', marginBottom: 52 }}>
            <SectionBadge icon={Zap} text="둥지만의 차별점 01" />
          </div>
          <DiffRow
            icon={ClipboardList}
            badge="맞춤형 체크리스트"
            title={`주택 유형과 계약 조건에 따라\n꼭 필요한 항목만`}
            body="오피스텔 전세와 아파트 월세는 확인해야 할 항목이 완전히 다릅니다. 둥지는 사용자의 주택 유형·보증금 규모를 반영해 불필요한 항목을 걷어내고 지금 당장 확인해야 할 핵심만 동적으로 생성합니다."
            point="기존 PDF 체크리스트와의 차이"
            pointBody="모든 사람에게 동일한 수십 개의 리스트 대신, 나의 계약에 꼭 맞는 항목만 제공합니다."
            visual={<ChecklistDemo />}
          />
        </div>
      </section>

      {/* ── 4. 차별점 ② 보증보험 자동 판별 ── */}
      <section style={fullSection(COLORS.card)}>
        <div style={{ maxWidth: 960, margin: '0 auto', width: '100%' }}>
          <div style={{ textAlign: 'center', marginBottom: 52 }}>
            <SectionBadge icon={Zap} text="둥지만의 차별점 02" />
          </div>
          <DiffRow
            icon={ShieldCheck}
            badge="보증보험 자동 판별"
            title={`14단계 이상의 HUG 요건,\n사용자 입력 없이 자동 검증`}
            body="전세보증보험 가입 가능 여부를 확인하려면 공시가격 비율, 선순위 채권, 임대인 요건 등 복잡한 기준을 일일이 확인해야 합니다. 둥지는 발급된 서류 데이터를 기반으로 이 과정을 완전히 자동화합니다."
            point="직접 알아보는 수고 없이"
            pointBody="서류 분석 결과로 가입 가능 여부를 즉시 산출합니다."
            visual={<InsuranceDemo />}
            reverse
          />
        </div>
      </section>

      {/* ── 5. 차별점 ③ 원스톱 발급·분석 ── */}
      <section style={fullSection(COLORS.bg)}>
        <div style={{ maxWidth: 960, margin: '0 auto', width: '100%' }}>
          <div style={{ textAlign: 'center', marginBottom: 52 }}>
            <SectionBadge icon={Zap} text="둥지만의 차별점 03" />
          </div>
          <DiffRow
            icon={FileText}
            badge="원스톱 발급·분석"
            title={`인터넷등기소 접속 없이\n발급부터 리포트까지 한 화면에`}
            body="등기부등본 발급을 위해 다른 사이트로 이동하고, 그 내용을 직접 해석해야 했던 불편함을 없앴습니다. 둥지 안에서 서류를 즉시 발급하고, AI가 권리관계를 분석한 위험 리포트를 바로 확인하세요."
            point="사이트 이탈 제로"
            pointBody="발급 → OCR 추출 → 교차 검증 → 위험 분석까지 한 번에 처리됩니다."
            visual={<OnestopDemo />}
          />
        </div>
      </section>

      {/* ── 6. 신뢰 ── */}
      <section id="trust" style={fullSection(COLORS.card)}>
        <div style={{ maxWidth: 800, margin: '0 auto', textAlign: 'center', width: '100%' }}>
          <SectionBadge icon={ShieldCheck} text="신뢰할 수 있는 분석 기반" />
          <h2 style={{ fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: 900, marginBottom: 56 }}>정확성과 전문성을 기반으로 합니다</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 40 }}>
            {TRUST_ITEMS.map(({ icon: Icon, title, body }) => (
              <div key={title} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 16 }}>
                <div style={{ width: 60, height: 60, borderRadius: RADII.xl, background: COLORS.mutedBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={26} color={COLORS.primary} />
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: COLORS.textMain }}>{title}</h3>
                <p style={{ fontSize: 14, color: COLORS.textSub, lineHeight: 1.7 }}>{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 7. CTA ── */}
      <section style={fullSection('linear-gradient(to bottom, #F4F0EC 0%, #EDE7DF 100%)')}>
        <div style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center', width: '100%' }}>
          <div style={{ width: 68, height: 68, borderRadius: '50%', background: COLORS.mutedBg, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 28px' }}>
            <ShieldCheck size={30} color={COLORS.primary} />
          </div>
          <h2 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 900, color: COLORS.textMain, lineHeight: 1.3, marginBottom: 20 }}>
            계약서에 서명하기 전,<br />
            <span style={{ color: COLORS.error }}>한 번만 더 확인하세요.</span>
          </h2>
          <p style={{ fontSize: 17, color: COLORS.textSub, marginBottom: 40, lineHeight: 1.8 }}>
            5분의 진단이 수천만 원의 보증금을 지킵니다.
          </p>
          <button
            onClick={() => navigate(routes.login)}
            style={{
              padding: '18px 52px', borderRadius: RADII.lg, border: 'none', cursor: 'pointer',
              background: COLORS.error, color: '#fff', fontSize: 17, fontWeight: 800,
              display: 'inline-flex', alignItems: 'center', gap: 10,
              boxShadow: '0 6px 20px rgba(140,7,7,0.22)',
            }}
          >
            지금 바로 시작하기 <ArrowRight size={20} />
          </button>

          {/* 면책 조항 */}
          <div style={{ marginTop: 64, paddingTop: 36, borderTop: `1px solid ${COLORS.border}` }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: COLORS.textMuted, marginBottom: 10, letterSpacing: '0.05em' }}>확인하세요</p>
            <p style={{ fontSize: 12, color: COLORS.textMuted, lineHeight: 1.9 }}>
              본 서비스에서 제공하는 위반건축물 판별, 보증보험 가입 가능 여부 및 권리 분석 리포트는 입력된 서류 정보와 공공 데이터를 기반으로 한 참고용 자료입니다. 법적 효력을 갖지 않으며, 최종적인 계약 진행 전 반드시 공인중개사 및 법률 전문가와 상담하시기 바랍니다.
            </p>
          </div>
        </div>
      </section>

    </div>
  );
}
