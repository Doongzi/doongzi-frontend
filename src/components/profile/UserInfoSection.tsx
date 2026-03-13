import { UserRound } from 'lucide-react';
import { PROFILE_COLORS, profileCardStyle } from './profileTheme';

type UserInfoSectionProps = {
  tokenType: string | null;
  issuedAtLabel: string;
  expiresAtLabel: string;
};

export default function UserInfoSection({
  tokenType,
  issuedAtLabel,
  expiresAtLabel,
}: UserInfoSectionProps) {
  return (
    <section
      style={{
        ...profileCardStyle,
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
              backgroundColor: PROFILE_COLORS.successBg,
              color: PROFILE_COLORS.successText,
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
              color: PROFILE_COLORS.textMain,
            }}
          >
            프로필 허브
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: '16px',
              lineHeight: '1.7',
              color: PROFILE_COLORS.textSub,
            }}
          >
            기존 마이페이지의 목업 탭과 가짜 데이터를 걷어내고, 현재 실제로 연결 가능한 동선과 상태만 남긴
            최소 화면입니다. 사용자 상세 프로필과 둥지 CRUD는 백엔드 API가 준비되면 이 영역에 다시 붙을 예정입니다.
          </p>
        </div>

        <div
          style={{
            ...profileCardStyle,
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
              backgroundColor: PROFILE_COLORS.mutedBg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px',
              color: PROFILE_COLORS.primary,
            }}
          >
            <UserRound size={28} />
          </div>
          <div style={{ display: 'grid', gap: '12px' }}>
            <div>
              <div style={{ fontSize: '13px', color: PROFILE_COLORS.textSub, marginBottom: '4px' }}>토큰 타입</div>
              <div style={{ fontSize: '15px', color: PROFILE_COLORS.textMain, fontWeight: '700' }}>
                {tokenType ?? 'Bearer'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', color: PROFILE_COLORS.textSub, marginBottom: '4px' }}>세션 발급 시각</div>
              <div style={{ fontSize: '15px', color: PROFILE_COLORS.textMain, fontWeight: '700' }}>
                {issuedAtLabel}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', color: PROFILE_COLORS.textSub, marginBottom: '4px' }}>액세스 토큰 만료</div>
              <div style={{ fontSize: '15px', color: PROFILE_COLORS.textMain, fontWeight: '700' }}>
                {expiresAtLabel}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
