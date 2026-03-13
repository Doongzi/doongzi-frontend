import { ShieldCheck, UserRound } from 'lucide-react';
import type { UserProvider } from '../../types/profile';
import type { ProfileLoadState } from './types';
import { PROFILE_COLORS, profileCardStyle } from './profileTheme';

type UserInfoSectionProps = {
  nickname: string;
  email: string | null;
  provider: UserProvider | null;
  tokenType: string | null;
  issuedAtLabel: string;
  expiresAtLabel: string;
  userApiState: ProfileLoadState;
  errorMessage: string | null;
};

const PROVIDER_LABELS: Record<UserProvider, string> = {
  LOCAL: '이메일',
  GOOGLE: 'Google',
  KAKAO: 'Kakao',
  NAVER: 'Naver',
};

const USER_STATE_META: Record<
  ProfileLoadState,
  { label: string; backgroundColor: string; color: string }
> = {
  ready: {
    label: 'users/me 응답 확인됨',
    backgroundColor: PROFILE_COLORS.successBg,
    color: PROFILE_COLORS.successText,
  },
  loading: {
    label: 'users/me 확인 중',
    backgroundColor: PROFILE_COLORS.mutedBg,
    color: PROFILE_COLORS.primary,
  },
  blocked: {
    label: 'users/me 연동 대기',
    backgroundColor: PROFILE_COLORS.warningBg,
    color: PROFILE_COLORS.warningText,
  },
};

export default function UserInfoSection({
  nickname,
  email,
  provider,
  tokenType,
  issuedAtLabel,
  expiresAtLabel,
  userApiState,
  errorMessage,
}: UserInfoSectionProps) {
  const stateMeta = USER_STATE_META[userApiState];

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
              backgroundColor: stateMeta.backgroundColor,
              color: stateMeta.color,
              fontSize: '13px',
              fontWeight: '700',
            }}
          >
            <ShieldCheck size={16} />
            {stateMeta.label}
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
            {nickname}
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: '16px',
              lineHeight: '1.7',
              color: PROFILE_COLORS.textSub,
            }}
          >
            {userApiState === 'ready'
              ? `${email ?? '이메일 미확인'} 계정으로 로그인되어 있습니다. users API 응답을 기준으로 프로필 정보를 표시하고 있으며, 둥지와 체크리스트 진입 허브로 사용합니다.`
              : userApiState === 'loading'
                ? '세션은 복원됐고, users API 응답을 확인하는 중입니다.'
                : '세션은 살아 있지만 users API는 아직 미구현이거나 응답 형식이 고정되지 않았습니다. 아래 카드에는 현재 확인 가능한 세션 정보와 연동 상태를 함께 표시합니다.'}
          </p>
          {errorMessage && userApiState === 'blocked' && (
            <p
              style={{
                margin: '12px 0 0',
                fontSize: '13px',
                lineHeight: '1.6',
                color: PROFILE_COLORS.warningText,
              }}
            >
              {errorMessage}
            </p>
          )}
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
              <div style={{ fontSize: '13px', color: PROFILE_COLORS.textSub, marginBottom: '4px' }}>
                로그인 이메일
              </div>
              <div style={{ fontSize: '15px', color: PROFILE_COLORS.textMain, fontWeight: '700' }}>
                {email ?? '미확인'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', color: PROFILE_COLORS.textSub, marginBottom: '4px' }}>
                로그인 방식
              </div>
              <div style={{ fontSize: '15px', color: PROFILE_COLORS.textMain, fontWeight: '700' }}>
                {provider ? PROVIDER_LABELS[provider] : '세션 기준 미확인'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', color: PROFILE_COLORS.textSub, marginBottom: '4px' }}>
                토큰 타입
              </div>
              <div style={{ fontSize: '15px', color: PROFILE_COLORS.textMain, fontWeight: '700' }}>
                {tokenType ?? 'Bearer'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', color: PROFILE_COLORS.textSub, marginBottom: '4px' }}>
                세션 발급 시각
              </div>
              <div style={{ fontSize: '15px', color: PROFILE_COLORS.textMain, fontWeight: '700' }}>
                {issuedAtLabel}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', color: PROFILE_COLORS.textSub, marginBottom: '4px' }}>
                액세스 토큰 만료 예정
              </div>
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
