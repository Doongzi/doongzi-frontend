import { type CSSProperties, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { routes } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_SHADOWS } from '../styles/theme';
import { writeTermsConsent } from '../utils/termsConsent';
import { env } from '../config/env';
import { authorizeWithKakao } from '../utils/kakaoAuth';
import { authorizeWithGoogle } from '../utils/googleAuth';
import { authorizeWithNaver } from '../utils/naverAuth';

const COLORS = WARM_THEME_COLORS;

type TermsModalKey = 'terms' | 'privacy' | 'marketing' | null;

const TERMS_CONTENT = {
  terms: {
    title: '서비스 이용약관',
    body: `제1조(목적)
이 약관은 프로젝트 팀 둥지(이하 "회사"라 한다)가 운영하는 주택 임대차 계약 지원 플랫폼 '둥지'(이하 "서비스"라 한다)를 이용함에 있어 팀과 회원 간의 권리·의무 및 책임사항, 기타 필요한 사항을 규정함을 목적으로 합니다.

제2조(용어의 정리)
① "둥지"라 함은 주택 임대차 계약 단계별 체크리스트 등을 제공하는 플랫폼을 총칭합니다.
② "회원"이라 함은 둥지에 접속하여 본 약관에 동의하고 계정을 등록한 만 14세 이상의 자를 의미합니다.
③ "체크리스트"라 함은 주택 임대차 계약의 각 단계(가계약, 본계약, 잔금 등)에서 확인해야 할 필수 항목들을 안내하는 기능을 의미합니다.

제3조(약관의 효력 및 변경)
① 본 약관은 회원이 알 수 있도록 둥지 웹사이트 내에 게시함으로써 효력이 발생합니다.
② 운영팀은 관련 법령에 위배되지 않는 범위에서 본 약관을 개정할 수 있으며, 개정 시 최소 7일 이전부터 공지합니다. 회원에게 불리한 변경의 경우 30일 이전 통지합니다.

제4조(이용계약의 성립 및 제한)
① 이용계약은 가입신청자가 본 약관 및 개인정보 처리방침에 동의하고 가입 양식을 제출한 뒤, 이메일 인증을 완료함으로써 성립됩니다.
② 만 14세 미만의 아동은 서비스 가입 및 이용이 제한됩니다. 생년월일 확인 시 14세 미만으로 판별될 경우 가입이 거절됩니다.

제5조(서비스의 제공 및 한계)
① 둥지는 임대차 계약 체크리스트, 등기부등본 조회 및 분석 등의 서비스를 제공합니다.
② [중요] 둥지가 제공하는 체크리스트 및 기타 모든 정보는 회원의 의사결정을 돕기 위한 참고 자료일 뿐입니다. 변호사, 공인중개사 등 국가 공인 자격자의 법률/중개 상담을 대체하지 않습니다.

제6조(유료서비스 및 환불)
① 회원이 둥지 내에서 유료 서비스에 대한 결제를 완료하는 시점에 해당 서비스 이용 계약이 성립됩니다.
② 시스템을 통해 등기부등본 발급이 완료되어 회원이 내용을 열람할 수 있게 된 경우, 디지털 재화의 특성상 단순 변심에 의한 청약철회 및 환불은 불가합니다. 단, 시스템 오류로 발급에 실패한 경우 전액 환불 조치합니다.

제7조(회원의 의무 및 제3자 정보 관리)
① 회원은 본인의 계정 및 비밀번호를 관리할 책임이 있으며, 제3자에게 이용하게 해서는 안 됩니다.
② 회원은 서비스의 비정상적 이용 및 운영 방해 행위를 하여서는 안 되며, 제3자의 동의 없이 불필요한 개인정보를 수집·입력하거나 타인의 정보를 도용하여 발생하는 법적 책임은 회원이 부담합니다.
③ 회원은 임대차 계약서 등 사적 문서를 서비스에 업로드하거나 입력할 때, 타인(임대인 등)의 고유식별정보(주민등록번호 전체 등)가 포함되지 않도록 주의해야 할 의무가 있습니다.
④ 회원은 등기부등본 조회 및 분석 서비스를 이용함에 있어, 출력된 결과물을 본인의 개인적 의사결정 참고용으로만 사용해야 합니다. 회원은 결과물을 영리 목적으로 재판매하거나 제3자에게 유포하여서는 안 되며, 이를 위반하여 발생한 분쟁 및 손해에 대해 회사는 책임을 지지 않습니다.

제8조(서비스의 한계 및 면책)
① 운영팀은 천재지변, 서버 장애 및 공공기관(대법원 등) 시스템의 점검·장애로 인해 서비스를 제공할 수 없는 경우 책임이 면제됩니다.
② 서비스가 제공하는 등본 분석 결과는 '조회 시점'의 공공데이터를 기반으로 하며, 조회 이후 실시간으로 발생하는 권리 변동 사항(근저당 추가 설정 등)까지 반영하지 않습니다.
③ 둥지의 분석 결과는 법적 증빙 자료로 사용할 수 없으며, 실제 계약 시에는 반드시 공인중개사나 변호사의 확인을 거쳐야 합니다. 회원이 서비스의 정보를 맹신하여 체결한 계약의 결과(보증금 손실 등)에 대해 운영팀은 일체의 보상 책임을 지지 않습니다.

제9조(재판권 및 준거법)
서비스 이용과 관련하여 발생한 분쟁에 대해서는 대한민국 법률을 적용하며, 관할 법원은 민사소송법에 따릅니다.`,
  },
  privacy: {
    title: '개인정보 수집 및 이용 동의',
    body: `둥지는 「개인정보 보호법」 제15조에 따라 아래와 같이 개인정보를 수집 및 이용합니다.

제1조(수집 항목 및 이용 목적)
① 이메일, 비밀번호, 닉네임, 생년월일
    - 목적: 회원 식별 및 가입 자격 확인(만 14세 이상), 서비스 이용 본인 인증
② 결제 기록, 서비스 이용 기록(체크리스트)
    - 목적: 유료 서비스 제공 및 결제 처리, 맞춤형 주거 가이드 제공
③ 접속 로그, IP 정보
    - 목적: 부정이용 방지 및 서비스 품질 개선

제2조(보유 및 이용 기간)
① 이메일, 비밀번호, 닉네임, 생년월일, 결제 기록, 서비스 이용 기록: 회원 탈퇴 시까지
    - 단, 관련 법령에 따라 보존이 필요한 경우 해당 기간까지 보유합니다.
② 접속 로그, IP 정보: 3개월 (통신비밀보호법)

제3조(동의 거부 권리)
이용자는 개인정보 수집 및 이용에 대한 동의를 거부할 권리가 있습니다.
다만, 동의를 거부하실 경우 회원가입 및 서비스 이용이 제한될 수 있습니다.`,
  },
  marketing: {
    title: '마케팅 정보 수신 동의',
    body: `수집 목적
둥지의 신규 기능(챗봇 업데이트 등) 안내, 맞춤형 이벤트 정보 제공

수집 항목
이메일

보유 기간
회원 탈퇴 또는 동의 철회 시까지

본 동의는 선택 사항이며, 동의하지 않아도 서비스 이용에는 제한이 없습니다.
동의 후에도 프로필 설정에서 언제든지 철회할 수 있습니다.`,
  },
} as const;

const checkboxStyle = (checked: boolean, size: 16 | 18 = 16): CSSProperties => ({
  width: `${size}px`,
  height: `${size}px`,
  borderRadius: '4px',
  border: `2px solid ${checked ? COLORS.primary : COLORS.border}`,
  backgroundColor: checked ? COLORS.primary : 'transparent',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  transition: 'all 0.15s',
});

export default function TermsPage() {
  const navigate = useNavigate();

  const [termsAgreed, setTermsAgreed] = useState(false);
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [marketingAgreed, setMarketingAgreed] = useState(false);
  const [termsModal, setTermsModal] = useState<TermsModalKey>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const allAgreed = termsAgreed && privacyAgreed && marketingAgreed;

  const handleAllAgree = () => {
    const next = !allAgreed;
    setTermsAgreed(next);
    setPrivacyAgreed(next);
    setMarketingAgreed(next);
    if (next) setErrorMsg('');
  };

  const handleNext = (method: 'email' | 'kakao' | 'google' | 'naver') => {
    if (!termsAgreed || !privacyAgreed) {
      setErrorMsg('필수 약관에 동의해 주세요.');
      return;
    }

    writeTermsConsent({
      terms_agreed: true,
      privacy_agreed: true,
      marketing_agreed: marketingAgreed,
    });

    if (method === 'email') {
      navigate(routes.signup);
    } else if (method === 'kakao') {
      const jsKey = env.kakaoJsAppKey;
      if (!jsKey) {
        setErrorMsg('카카오 로그인 설정이 누락되었습니다.');
        return;
      }
      authorizeWithKakao(jsKey);
    } else if (method === 'google') {
      const clientId = env.googleClientId;
      if (!clientId) {
        setErrorMsg('Google 로그인 설정이 누락되었습니다.');
        return;
      }
      authorizeWithGoogle(clientId);
    } else if (method === 'naver') {
      const clientId = env.naverClientId;
      if (!clientId) {
        setErrorMsg('네이버 로그인 설정이 누락되었습니다.');
        return;
      }
      authorizeWithNaver(clientId);
    }
  };

  const items = [
    { key: 'terms' as const, label: '[필수] 서비스 이용약관 동의', checked: termsAgreed, onChange: setTermsAgreed },
    { key: 'privacy' as const, label: '[필수] 개인정보 수집 및 이용 동의', checked: privacyAgreed, onChange: setPrivacyAgreed },
    { key: 'marketing' as const, label: '[선택] 마케팅 정보 수신 동의', checked: marketingAgreed, onChange: setMarketingAgreed },
  ];

  const requiredAgreed = termsAgreed && privacyAgreed;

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
        style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '40px', cursor: 'pointer' }}
      >
        <img src="/logo.png" alt="둥지 로고" style={{ width: '56px', height: '56px', objectFit: 'contain' }} />
        <span style={{ fontSize: '28px', fontWeight: '700', color: COLORS.textMain }}>둥지</span>
      </div>

      <div
        style={{
          backgroundColor: COLORS.card,
          borderRadius: '16px',
          padding: '40px',
          boxShadow: WARM_THEME_SHADOWS.card,
          width: '100%',
          maxWidth: '440px',
        }}
      >
        <h2 style={{ fontSize: '24px', fontWeight: '700', color: COLORS.textMain, marginBottom: '8px', textAlign: 'center' }}>
          약관 동의
        </h2>
        <p style={{ fontSize: '14px', color: COLORS.textSub, marginBottom: '32px', textAlign: 'center' }}>
          둥지 서비스 이용을 위해 약관에 동의해 주세요.
        </p>

        {/* 약관 동의 섹션 */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ border: `1px solid ${COLORS.border}`, borderRadius: '8px', overflow: 'hidden' }}>
            {/* 전체 동의 */}
            <button
              type="button"
              onClick={handleAllAgree}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '14px 16px',
                backgroundColor: allAgreed ? COLORS.successBg : COLORS.mutedBg,
                border: 'none',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '700',
                color: COLORS.textMain,
                textAlign: 'left',
              }}
            >
              <span style={checkboxStyle(allAgreed, 18)}>
                {allAgreed && <span style={{ color: COLORS.white, fontSize: '11px', fontWeight: 'bold' }}>✓</span>}
              </span>
              전체 동의
            </button>

            <div style={{ borderTop: `1px solid ${COLORS.border}` }}>
              {items.map((item) => (
                <div
                  key={item.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '11px 16px',
                    borderBottom: item.key !== 'marketing' ? `1px solid ${COLORS.border}` : undefined,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      item.onChange(!item.checked);
                      if (errorMsg) setErrorMsg('');
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      flex: 1,
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 0,
                      fontSize: '13px',
                      color: COLORS.textMain,
                      textAlign: 'left',
                    }}
                  >
                    <span style={checkboxStyle(item.checked)}>
                      {item.checked && <span style={{ color: COLORS.white, fontSize: '10px', fontWeight: 'bold' }}>✓</span>}
                    </span>
                    {item.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTermsModal(item.key)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '12px',
                      color: COLORS.textSub,
                      textDecoration: 'underline',
                      padding: '0 0 0 8px',
                      flexShrink: 0,
                    }}
                  >
                    보기
                  </button>
                </div>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '6px',
                marginTop: '8px',
                padding: '10px 14px',
                border: '1px solid rgba(180,40,40,0.18)',
                borderRadius: '12px',
                backgroundColor: COLORS.errorBg,
                color: COLORS.error,
                fontSize: '13px',
                lineHeight: '1.6',
              }}
            >
              {errorMsg}
            </div>
          )}
        </div>

        {/* 가입 방법 선택 */}
        <p style={{ fontSize: '13px', color: COLORS.textSub, marginBottom: '12px', textAlign: 'center' }}>
          가입 방법을 선택해 주세요
        </p>

        <button
          type="button"
          onClick={() => handleNext('email')}
          style={{
            width: '100%',
            padding: '14px',
            backgroundColor: requiredAgreed ? COLORS.primary : COLORS.border,
            border: 'none',
            borderRadius: '8px',
            color: COLORS.white,
            fontSize: '16px',
            fontWeight: '600',
            cursor: requiredAgreed ? 'pointer' : 'not-allowed',
            transition: 'background-color 0.2s',
            opacity: requiredAgreed ? 1 : 0.6,
            marginBottom: '12px',
          }}
          onMouseEnter={(e) => { if (requiredAgreed) e.currentTarget.style.backgroundColor = COLORS.primaryDark; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = requiredAgreed ? COLORS.primary : COLORS.border; }}
        >
          이메일로 가입
        </button>

        <div style={{ display: 'flex', alignItems: 'center', margin: '16px 0', gap: '12px' }}>
          <div style={{ flex: 1, height: '1px', backgroundColor: COLORS.border }} />
          <span style={{ fontSize: '13px', color: COLORS.placeholder }}>또는</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: COLORS.border }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* 카카오 */}
          <button
            type="button"
            onClick={() => handleNext('kakao')}
            style={{
              width: '100%',
              padding: '13px',
              border: 'none',
              borderRadius: '8px',
              backgroundColor: '#FEE500',
              color: 'rgba(0,0,0,0.85)',
              fontSize: '14px',
              fontWeight: '600',
              cursor: requiredAgreed ? 'pointer' : 'not-allowed',
              opacity: requiredAgreed ? 1 : 0.6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="rgba(0,0,0,0.85)" aria-hidden="true">
              <path d="M12 3C6.477 3 2 6.617 2 11.08c0 2.85 1.818 5.357 4.566 6.82l-.947 3.538a.3.3 0 0 0 .461.316L10.29 19.2A12.1 12.1 0 0 0 12 19.16c5.523 0 10-3.617 10-8.08S17.523 3 12 3z"/>
            </svg>
            카카오로 가입
          </button>

          {/* Google */}
          <button
            type="button"
            onClick={() => handleNext('google')}
            style={{
              width: '100%',
              padding: '13px',
              border: `1px solid ${COLORS.border}`,
              borderRadius: '8px',
              backgroundColor: COLORS.card,
              color: COLORS.textMain,
              fontSize: '14px',
              fontWeight: '500',
              cursor: requiredAgreed ? 'pointer' : 'not-allowed',
              opacity: requiredAgreed ? 1 : 0.6,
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
            Google로 가입
          </button>

          {/* 네이버 */}
          <button
            type="button"
            onClick={() => handleNext('naver')}
            style={{
              width: '100%',
              padding: '13px',
              border: `1px solid ${COLORS.border}`,
              borderRadius: '8px',
              backgroundColor: COLORS.card,
              color: COLORS.textMain,
              fontSize: '14px',
              fontWeight: '500',
              cursor: requiredAgreed ? 'pointer' : 'not-allowed',
              opacity: requiredAgreed ? 1 : 0.6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#03C75A" aria-hidden="true">
              <path d="M16.273 12.845L7.376 0H0v24h7.727V11.155L16.624 24H24V0h-7.727z"/>
            </svg>
            네이버로 가입
          </button>
        </div>

        <div style={{ textAlign: 'center', marginTop: '24px' }}>
          <span style={{ fontSize: '14px', color: COLORS.textSub }}>이미 계정이 있으신가요? </span>
          <button
            onClick={() => navigate(routes.login)}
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
            로그인
          </button>
        </div>
      </div>

      {/* 약관 모달 */}
      {termsModal && (
        <div
          onClick={() => setTermsModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: COLORS.card,
              borderRadius: '16px',
              padding: '28px',
              maxWidth: '560px',
              width: '100%',
              maxHeight: '70vh',
              overflow: 'auto',
              boxShadow: '0 24px 56px rgba(0,0,0,0.2)',
            }}
          >
            <h3 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '700', color: COLORS.textMain }}>
              {TERMS_CONTENT[termsModal].title}
            </h3>
            <div style={{ fontSize: '13px', color: COLORS.textSub, lineHeight: '1.8', whiteSpace: 'pre-wrap' }}>
              {TERMS_CONTENT[termsModal].body}
            </div>
            <button
              type="button"
              onClick={() => {
                if (termsModal === 'terms') setTermsAgreed(true);
                else if (termsModal === 'privacy') setPrivacyAgreed(true);
                else if (termsModal === 'marketing') setMarketingAgreed(true);
                setErrorMsg('');
                setTermsModal(null);
              }}
              style={{
                marginTop: '20px',
                width: '100%',
                padding: '12px',
                backgroundColor: COLORS.primary,
                border: 'none',
                borderRadius: '8px',
                color: COLORS.white,
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              동의하기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
