import axios from 'axios';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { nestsAPI } from '../api/nests';
import { usersAPI } from '../api/users';
import Navigation from '../components/common/Navigation';
import NestListSection from '../components/profile/NestListSection';
import ProfileActionCardsSection from '../components/profile/ProfileActionCardsSection';
import {
  PROFILE_ACTION_CARDS,
  PROFILE_BLOCKED_ITEMS,
  PROFILE_READY_ITEMS,
} from '../components/profile/profileCopy';
import ProfileStatusSection from '../components/profile/ProfileStatusSection';
import { PROFILE_COLORS, formatProfileDateTime } from '../components/profile/profileTheme';
import type { ProfileLoadState } from '../components/profile/types';
import UserInfoSection from '../components/profile/UserInfoSection';
import { useAuth } from '../context/AuthContext';
import { useNest } from '../context/NestContext';
import { routes } from '../routes/paths';
import type { NestSummary, UserProfile } from '../types';

const formatProfileApiError = (path: string, error: unknown) => {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    if (status === 404 || status === 405) {
      return `GET /api/v1/${path} 응답이 없습니다. 백엔드 ${path.split('/')[0]} 라우터가 아직 비어 있습니다.`;
    }

    if (status) {
      return `GET /api/v1/${path} 호출이 ${status} 응답으로 종료됐습니다.`;
    }

    if (error.message) {
      return `GET /api/v1/${path} 호출 실패: ${error.message}`;
    }
  }

  if (error instanceof Error) {
    return `GET /api/v1/${path} 호출 실패: ${error.message}`;
  }

  return `GET /api/v1/${path} 호출 실패: 원인을 확인하지 못했습니다.`;
};

export default function ProfilePage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { draftNests, selectedNestId, selectNest } = useNest();
  const accessTokenExpiresAt = session ? session.issuedAt + session.expiresIn * 1000 : null;
  const [userState, setUserState] = useState<ProfileLoadState>('loading');
  const [nestState, setNestState] = useState<ProfileLoadState>('loading');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [nests, setNests] = useState<NestSummary[]>([]);
  const [userError, setUserError] = useState<string | null>(null);
  const [nestError, setNestError] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    const loadProfileData = async () => {
      setUserState('loading');
      setNestState('loading');

      const [userResult, nestResult] = await Promise.allSettled([
        usersAPI.getMe(),
        nestsAPI.list(),
      ]);

      if (isCancelled) {
        return;
      }

      if (userResult.status === 'fulfilled') {
        setUserProfile(userResult.value);
        setUserError(null);
        setUserState('ready');
      } else {
        setUserProfile(null);
        setUserError(formatProfileApiError('users/me', userResult.reason));
        setUserState('blocked');
      }

      if (nestResult.status === 'fulfilled') {
        setNests(nestResult.value);
        setNestError(null);
        setNestState('ready');
      } else {
        setNests([]);
        setNestError(formatProfileApiError('nests', nestResult.reason));
        setNestState('blocked');
      }
    };

    void loadProfileData();

    return () => {
      isCancelled = true;
    };
  }, [session?.accessToken]);

  const liveApiItems = [
    userState === 'ready'
      ? `users/me 응답 확인 완료: ${userProfile?.nickname ?? '사용자'}`
      : userState === 'loading'
        ? 'users/me 응답 확인 중'
        : userError ?? 'users/me 연동 대기',
    nestState === 'ready'
      ? nests.length > 0
        ? `nests 응답 확인 완료: ${nests.length}개 둥지`
        : 'nests 응답 확인 완료: 등록된 둥지가 아직 없습니다.'
      : nestState === 'loading'
        ? 'nests 응답 확인 중'
        : nestError ?? 'nests 연동 대기',
    draftNests.length > 0
      ? `local draft 둥지 ${draftNests.length}개 저장됨`
      : 'local draft 둥지 없음',
  ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: PROFILE_COLORS.bg }}>
      <Navigation />

      <main
        style={{
          maxWidth: '1080px',
          margin: '0 auto',
          padding: '48px 24px 72px',
        }}
      >
        <UserInfoSection
          nickname={userProfile?.nickname ?? '프로필 허브'}
          email={userProfile?.email ?? null}
          provider={userProfile?.provider ?? null}
          tokenType={session?.tokenType ?? null}
          issuedAtLabel={session ? formatProfileDateTime(session.issuedAt) : '미확인'}
          expiresAtLabel={accessTokenExpiresAt ? formatProfileDateTime(accessTokenExpiresAt) : '미확인'}
          userApiState={userState}
          errorMessage={userError}
        />

        <ProfileActionCardsSection
          cards={PROFILE_ACTION_CARDS}
          onActionClick={(route) => navigate(route)}
        />

        <NestListSection
          state={nestState}
          nests={nests}
          draftNests={draftNests}
          selectedNestId={selectedNestId}
          errorMessage={nestError}
          onCreateNest={() => navigate(routes.profileNestNew)}
          onSelectNest={selectNest}
        />

        <ProfileStatusSection
          readyItems={PROFILE_READY_ITEMS}
          liveApiItems={liveApiItems}
          blockedItems={PROFILE_BLOCKED_ITEMS}
        />
      </main>
    </div>
  );
}
