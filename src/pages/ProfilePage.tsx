import axios from 'axios';
import {
  Bookmark,
  ChevronRight,
  CirclePlus,
  House,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { nestsAPI } from '../api/nests';
import { usersAPI } from '../api/users';
import Navigation from '../components/common/Navigation';
import { useAuth } from '../context/AuthContext';
import { useNest } from '../context/NestContext';
import { nestDetailPath, routes } from '../routes/paths';
import type { LocalNestDraft } from '../types/nestDraft';
import type { NestSummary, PropertyType, UserProfile } from '../types/profile';
import './ProfilePage.css';

type LoadState = 'loading' | 'ready' | 'blocked';
type ProfileTab = 'profile' | 'nests' | 'saved';
type LocationState = {
  firstNestCreated?: boolean;
  justCreatedNestId?: string;
  savedMode?: 'local';
};

type DisplayNest = {
  id: string;
  name: string;
  address: string;
  source: 'server' | 'draft';
  badgeLabel: string;
  metaLabel: string;
  updatedAt: string;
};

const USER_STATE_LABELS: Record<LoadState, string> = {
  ready: '정상 연동',
  loading: '불러오는 중',
  blocked: '제한됨',
};

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  APARTMENT: '아파트',
  OFFICETEL: '오피스텔',
  VILLA: '빌라',
  DETACHED: '단독주택',
  MULTI_FAMILY: '다가구',
  OTHERS: '기타',
};

const NEST_PALETTES = [
  ['#8cbf9f', '#d9efde'],
  ['#62749c', '#c8d3f0'],
  ['#d6966c', '#f6d8c3'],
  ['#8f7abd', '#ddd3f4'],
  ['#d2af59', '#f5e7bf'],
];

const formatApiError = (target: 'user' | 'nest', error: unknown) => {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    if (status === 404 || status === 405) {
      return target === 'user'
        ? '마이페이지 API는 아직 준비 중이에요. 로그인 정보와 로컬 상태를 먼저 보여드릴게요.'
        : '둥지 목록 API는 아직 준비 중이에요. 이 브라우저에 저장한 둥지를 먼저 보여드릴게요.';
    }

    if (status === 401 || status === 403) {
      return '세션이 만료되었거나 권한 확인이 필요해요. 다시 로그인한 뒤 확인해 주세요.';
    }

    if (status && status >= 500) {
      return '서버에서 정보를 불러오는 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.';
    }

    if (status) {
      return `요청 처리 중 오류가 발생했어요. (HTTP ${status})`;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return '알 수 없는 오류가 발생했어요.';
};

const formatDate = (value: string | null | undefined) => {
  if (!value) {
    return '기록이 없어요';
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(parsed);
};

const formatCurrency = (value: number | null | undefined, suffix: string) => {
  if (value === null || value === undefined) {
    return null;
  }

  return `${new Intl.NumberFormat('ko-KR').format(value)}${suffix}`;
};

const pickNestPalette = (seed: string) => {
  const sum = Array.from(seed).reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return NEST_PALETTES[sum % NEST_PALETTES.length];
};

const getNestMonogram = (name: string) => {
  const trimmed = name.trim();

  if (!trimmed) {
    return '둥지';
  }

  if (trimmed.length === 1) {
    return trimmed;
  }

  return trimmed.slice(0, 2);
};

const mapServerNest = (nest: NestSummary): DisplayNest => {
  const rentLabel = formatCurrency(nest.rent, '원');
  const depositLabel = formatCurrency(nest.deposit, '원');
  const paymentLabel =
    depositLabel || rentLabel
      ? [depositLabel ? `보증금 ${depositLabel}` : null, rentLabel ? `월세 ${rentLabel}` : null]
          .filter(Boolean)
          .join(' · ')
      : '금액 정보 미입력';

  return {
    id: nest.id,
    name: nest.name,
    address: [nest.address_road, nest.address_detail].filter(Boolean).join(' ') || '주소 정보 준비 중',
    source: 'server',
    badgeLabel: 'SERVER',
    metaLabel: nest.property_type ? PROPERTY_TYPE_LABELS[nest.property_type] : paymentLabel,
    updatedAt: nest.updated_at ?? nest.created_at,
  };
};

const mapDraftNest = (nest: LocalNestDraft): DisplayNest => {
  const rentLabel = formatCurrency(nest.rent, '원');
  const depositLabel = formatCurrency(nest.deposit, '원');
  const paymentLabel =
    depositLabel || rentLabel
      ? [depositLabel ? `보증금 ${depositLabel}` : null, rentLabel ? `월세 ${rentLabel}` : null]
          .filter(Boolean)
          .join(' · ')
      : nest.detailValidated
        ? '상세주소 확인 완료'
        : '상세주소 원문 저장';

  return {
    id: nest.id,
    name: nest.name,
    address:
      nest.fullAddress || [nest.addressRoad, nest.addressDetail].filter(Boolean).join(' ') || '주소 정보 준비 중',
    source: 'draft',
    badgeLabel: 'LOCAL',
    metaLabel: paymentLabel,
    updatedAt: nest.updatedAt,
  };
};

export default function ProfilePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { session } = useAuth();
  const { draftNests, selectedNestId, selectNest } = useNest();
  const [activeTab, setActiveTab] = useState<ProfileTab>('profile');
  const [refreshTick, setRefreshTick] = useState(0);
  const [userState, setUserState] = useState<LoadState>('loading');
  const [nestState, setNestState] = useState<LoadState>('loading');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [nests, setNests] = useState<NestSummary[]>([]);
  const [userError, setUserError] = useState<string | null>(null);
  const [nestError, setNestError] = useState<string | null>(null);

  const locationState = (location.state as LocationState | null) ?? null;

  useEffect(() => {
    if (locationState?.firstNestCreated || locationState?.justCreatedNestId) {
      setActiveTab('nests');
    }
  }, [locationState?.firstNestCreated, locationState?.justCreatedNestId]);

  useEffect(() => {
    if (!session?.accessToken) {
      setUserProfile(null);
      setNests([]);
      setUserState('blocked');
      setNestState('blocked');
      setUserError('마이페이지 정보를 불러올 세션이 아직 준비되지 않았어요.');
      setNestError('둥지 목록은 서버 저장본 대신 현재 브라우저의 로컬 둥지를 우선 보여드려요.');
      return;
    }

    let cancelled = false;

    const loadProfileData = async () => {
      setUserState('loading');
      setNestState('loading');

      const [userResult, nestResult] = await Promise.allSettled([usersAPI.getMe(), nestsAPI.list()]);

      if (cancelled) {
        return;
      }

      if (userResult.status === 'fulfilled') {
        setUserProfile(userResult.value);
        setUserState('ready');
        setUserError(null);
      } else {
        setUserProfile(null);
        setUserState('blocked');
        setUserError(formatApiError('user', userResult.reason));
      }

      if (nestResult.status === 'fulfilled') {
        setNests(nestResult.value);
        setNestState('ready');
        setNestError(null);
      } else {
        setNests([]);
        setNestState('blocked');
        setNestError(formatApiError('nest', nestResult.reason));
      }
    };

    void loadProfileData();

    return () => {
      cancelled = true;
    };
  }, [refreshTick, session?.accessToken]);

  const combinedNests = useMemo(() => {
    const serverNests = nests.map(mapServerNest);
    const localNests = draftNests.map(mapDraftNest);
    return [...serverNests, ...localNests];
  }, [draftNests, nests]);

  useEffect(() => {
    if (combinedNests.length === 0) {
      if (selectedNestId) {
        selectNest(null);
      }

      return;
    }

    if (!selectedNestId || !combinedNests.some((nest) => nest.id === selectedNestId)) {
      selectNest(combinedNests[0].id);
    }
  }, [combinedNests, selectNest, selectedNestId]);

  const selectedNest = useMemo(
    () => combinedNests.find((nest) => nest.id === selectedNestId) ?? null,
    [combinedNests, selectedNestId]
  );

  const displayName = userProfile?.nickname || '둥지 사용자';
  const displayEmail = userProfile?.email || '이메일 정보를 아직 불러오지 못했어요';
  const joinedAtLabel = formatDate(userProfile?.created_at);
  const noticeMessage =
    locationState?.savedMode === 'local'
      ? '둥지 저장 API 연결 전이라 현재 브라우저에 임시 보관했어요.'
      : null;
  const storageModeLabel =
    nests.length > 0 ? '서버 + 로컬' : draftNests.length > 0 ? '로컬 임시 저장' : '연동 대기';
  const selectedNestSummary = selectedNest
    ? `${selectedNest.name} · ${selectedNest.address}`
    : '선택된 둥지가 없어요';
  const heroChips = [
    USER_STATE_LABELS[userState],
    combinedNests.length > 0 ? `${combinedNests.length}개 둥지` : '둥지 없음',
    selectedNest ? `${selectedNest.name} 사용 중` : '둥지 미선택',
  ];
  const profileMetrics = [
    {
      label: '마이페이지 연동 상태',
      value: USER_STATE_LABELS[userState],
      toneClass: userState === 'ready' ? 'positive' : 'muted',
    },
    {
      label: '저장된 둥지 수',
      value: combinedNests.length > 0 ? `${combinedNests.length}개` : '0개',
      toneClass: 'default',
    },
    {
      label: '현재 저장 방식',
      value: storageModeLabel,
      toneClass: 'default',
    },
  ] as const;
  const profileInfoRows = [
    { label: '이메일', value: displayEmail },
    { label: '가입일', value: joinedAtLabel },
    { label: '마이페이지 연동', value: USER_STATE_LABELS[userState] },
    { label: '현재 작업 둥지', value: selectedNestSummary },
  ];

  const renderProfileTab = () => (
    <>
      <div className="profile-content-grid">
        <section className="profile-card">
          <span className="profile-card__eyebrow">Account overview</span>
          <div className="profile-card__header">
            <div>
              <h2 className="profile-card__title">마이페이지와 작업 기준을 한 번에 확인하세요</h2>
              <p className="profile-card__description">
                가입 정보, 현재 선택된 둥지, 연동 상태를 같은 톤으로 정리해 화면설계에 가까운 밀도로
                다듬었습니다.
              </p>
            </div>
            <div className={`profile-status-pill profile-status-pill--${userState}`}>
              {USER_STATE_LABELS[userState]}
            </div>
          </div>

          <div className="profile-info-list">
            {profileInfoRows.map((item) => (
              <div key={item.label} className="profile-info-item">
                <span className="profile-info-label">{item.label}</span>
                <span className="profile-info-value">{item.value}</span>
              </div>
            ))}
          </div>

          {userError ? <div className="profile-banner profile-banner--soft">{userError}</div> : null}
        </section>

        <aside className="profile-side-stack">
          <section className="profile-card">
            <span className="profile-card__eyebrow">Current nest</span>
            {selectedNest ? (
              <div className="profile-current-nest">
                <div className="profile-current-nest__preview">
                  <div className="profile-current-nest__eyebrow">
                    {selectedNest.source === 'server' ? '서버 저장 둥지' : '로컬 임시 둥지'}
                  </div>
                  <div className="profile-current-nest__name">{selectedNest.name}</div>
                  <p className="profile-current-nest__address">{selectedNest.address}</p>
                  <div className="profile-current-nest__meta">
                    <span className="profile-badge">{selectedNest.badgeLabel}</span>
                    <span className="profile-badge">{selectedNest.metaLabel}</span>
                  </div>
                </div>
                <div className="profile-inline-note">
                  마지막 업데이트: {formatDate(selectedNest.updatedAt)}
                </div>
              </div>
            ) : (
              <div className="profile-empty-copy">
                선택된 둥지가 없어요. 새 둥지를 만들거나 목록에서 하나를 골라 체크리스트 흐름을
                이어가세요.
              </div>
            )}
          </section>

          <section className="profile-card">
            <span className="profile-card__eyebrow">Quick actions</span>
            <div className="profile-quick-actions">
              <button
                type="button"
                className="profile-inline-action"
                onClick={() => navigate(routes.checklist)}
              >
                <span>체크리스트 열기</span>
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                className="profile-inline-action"
                onClick={() => navigate(routes.profileNestNew)}
              >
                <span>새 둥지 등록하기</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </section>
        </aside>
      </div>

      <section className="profile-metric-grid">
        {profileMetrics.map((item) => (
          <article key={item.label} className="profile-metric">
            <div className="profile-metric__label">{item.label}</div>
            <strong className={`profile-metric__value profile-metric__value--${item.toneClass}`}>
              {item.value}
            </strong>
          </article>
        ))}
      </section>
    </>
  );

  const renderNestCard = (nest: DisplayNest) => {
    const [fromColor, toColor] = pickNestPalette(nest.id);
    const isSelected = selectedNestId === nest.id;

    const handleCardClick = () => {
      selectNest(nest.id);
      if (nest.source === 'server') {
        navigate(nestDetailPath(nest.id));
      }
    };

    return (
      <button
        key={nest.id}
        type="button"
        className={`profile-nest-card${isSelected ? ' is-selected' : ''}`}
        onClick={handleCardClick}
      >
        <div className="profile-nest-card__shell">
          <div
            className="profile-nest-card__cover"
            style={{ background: `linear-gradient(155deg, ${fromColor} 0%, ${toColor} 100%)` }}
          >
            <span className="profile-nest-card__monogram">{getNestMonogram(nest.name)}</span>
          </div>
          <div className="profile-nest-card__body">
            <div className="profile-nest-card__title-row">
              <strong className="profile-nest-card__title">{nest.name}</strong>
              {isSelected ? <span className="profile-badge profile-badge--surface">현재</span> : null}
            </div>
            <p className="profile-nest-card__address">{nest.address}</p>
            <div className="profile-nest-card__meta">
              <span className="profile-badge profile-badge--surface">{nest.badgeLabel}</span>
              <span>{nest.metaLabel}</span>
            </div>
            <span className="profile-nest-card__updated">
              {nest.source === 'server' ? '서버 저장' : '로컬 저장'} · {formatDate(nest.updatedAt)}
            </span>
          </div>
        </div>
      </button>
    );
  };

  const renderNestsTab = () => (
    <section className="profile-card profile-card--nests">
      <div className="profile-card__header">
        <div>
          <span className="profile-card__eyebrow">Nest library</span>
          <h2 className="profile-card__title">작업할 둥지를 고르고 흐름을 이어가세요</h2>
          <p className="profile-card__description">
            서버에 저장된 둥지와 이 브라우저에 임시 보관된 둥지를 같은 카드 체계 안에서 정리했습니다.
          </p>
        </div>

        <div className="profile-header-actions">
          <button
            type="button"
            className="profile-button profile-button--secondary"
            onClick={() => setRefreshTick((value) => value + 1)}
          >
            목록 새로고침
          </button>
          <button
            type="button"
            className="profile-button profile-button--primary"
            onClick={() => navigate(routes.profileNestNew)}
          >
            새 둥지 등록
          </button>
        </div>
      </div>

      {nestError ? <div className="profile-banner profile-banner--soft">{nestError}</div> : null}

      {nestState === 'loading' && combinedNests.length === 0 ? (
        <div className="profile-banner profile-banner--info">둥지 목록을 불러오는 중이에요.</div>
      ) : null}

      {combinedNests.length === 0 ? (
        <div className="profile-empty-state">
          <div className="profile-empty-state__icon">
            <House size={28} />
          </div>
          <strong className="profile-empty-state__title">아직 등록된 둥지가 없어요</strong>
          <p className="profile-empty-state__description">
            주소를 검색해 첫 둥지를 만들면 체크리스트와 문서 발급 흐름이 더 자연스럽게 이어집니다.
          </p>
          <button
            type="button"
            className="profile-button profile-button--primary"
            onClick={() => navigate(routes.profileNestNew)}
          >
            둥지 만들기
          </button>
        </div>
      ) : (
        <div className="profile-nest-grid">
          {combinedNests.map(renderNestCard)}

          <button
            type="button"
            className="profile-nest-card profile-nest-card--create"
            onClick={() => navigate(routes.profileNestNew)}
          >
            <div className="profile-nest-card__shell">
              <div className="profile-nest-card__cover">
                <CirclePlus size={46} />
              </div>
              <div className="profile-nest-card__body">
                <div className="profile-nest-card__title-row">
                  <strong className="profile-nest-card__title">새 둥지</strong>
                </div>
                <p className="profile-nest-card__address">주소를 검색해 새 둥지를 추가합니다.</p>
                <div className="profile-nest-card__meta">
                  <span className="profile-badge profile-badge--surface">NEW</span>
                </div>
              </div>
            </div>
          </button>
        </div>
      )}
    </section>
  );

  const renderSavedTab = () => (
    <section className="profile-card">
      <div className="profile-placeholder">
        <div className="profile-placeholder__icon">
          <Bookmark size={28} />
        </div>
        <div>
          <span className="profile-card__eyebrow">Saved items</span>
          <h2 className="profile-card__title">보관함은 다음 단계에서 연결할 예정입니다</h2>
          <p className="profile-card__description">
            문서 발급 링크나 자주 열어보는 체크포인트를 이 영역에 다시 모을 수 있게 준비 중입니다.
          </p>
          <button
            type="button"
            className="profile-button profile-button--secondary"
            onClick={() => navigate(routes.checklist)}
          >
            체크리스트로 이동
          </button>
        </div>
      </div>
    </section>
  );

  return (
    <div className="profile-page">
      <Navigation />

      <main className="profile-page__main">
        <section className="profile-hero">
          <div className="profile-panel profile-hero__main">
            <div className="profile-eyebrow">
              <Sparkles size={16} />
              내 정보와 둥지를 한 화면에서 관리해요
            </div>
            <h1 className="profile-hero__title">마이페이지</h1>
            <p className="profile-hero__description">
              마이페이지 정보, 현재 작업 중인 둥지, 다음 액션을 같은 화면 안에서 더 깔끔하게 이어지도록
              재정리했습니다.
            </p>

            <div className="profile-chip-row">
              {heroChips.map((chip) => (
                <span key={chip} className="profile-chip">
                  {chip}
                </span>
              ))}
            </div>

            <div className="profile-hero__actions">
              <button
                type="button"
                className="profile-button profile-button--primary"
                onClick={() => navigate(routes.profileNestNew)}
              >
                새 둥지 등록
              </button>
              <button
                type="button"
                className="profile-button profile-button--secondary"
                onClick={() => navigate(routes.checklist)}
              >
                체크리스트 열기
              </button>
            </div>
          </div>

          <aside className="profile-panel profile-identity-card">
            <div className="profile-avatar">
              {userProfile?.profile_url ? (
                <img src={userProfile.profile_url} alt={`${displayName} 마이페이지 이미지`} />
              ) : (
                displayName.slice(0, 1)
              )}
            </div>
            <div>
              <h2 className="profile-identity-card__name">{displayName}</h2>
              <p className="profile-identity-card__email">{displayEmail}</p>
            </div>
            <div className="profile-identity-grid">
              <div className="profile-identity-grid__item">
                <div className="profile-identity-grid__label">가입일</div>
                <div className="profile-identity-grid__value">{joinedAtLabel}</div>
              </div>
              <div className="profile-identity-grid__item">
                <div className="profile-identity-grid__label">현재 둥지</div>
                <div className="profile-identity-grid__value">
                  {selectedNest ? selectedNest.name : '미선택'}
                </div>
              </div>
              <div className="profile-identity-grid__item">
                <div className="profile-identity-grid__label">저장 방식</div>
                <div className="profile-identity-grid__value">{storageModeLabel}</div>
              </div>
            </div>
            {userError ? <div className="profile-banner profile-banner--soft">{userError}</div> : null}
          </aside>
        </section>

        {noticeMessage ? (
          <div className="profile-banner profile-banner--success">
            <Sparkles size={16} />
            <span>{noticeMessage}</span>
          </div>
        ) : null}

        <section className="profile-tab-bar" aria-label="마이페이지 탭">
          {[
            { key: 'profile' as const, label: '마이페이지', icon: UserRound },
            { key: 'nests' as const, label: '둥지', icon: House },
            { key: 'saved' as const, label: '보관함', icon: Bookmark },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;

            return (
              <button
                key={tab.key}
                type="button"
                className={`profile-tab-button${isActive ? ' is-active' : ''}`}
                aria-pressed={isActive}
                onClick={() => setActiveTab(tab.key)}
              >
                <Icon size={18} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </section>

        {activeTab === 'profile' ? renderProfileTab() : null}
        {activeTab === 'nests' ? renderNestsTab() : null}
        {activeTab === 'saved' ? renderSavedTab() : null}

        <section className="profile-panel profile-footer-cta">
          <div>
            <strong className="profile-footer-cta__title">
              {selectedNest
                ? `${selectedNest.name} 기준으로 다음 단계를 이어갈 수 있어요`
                : '먼저 둥지를 선택하면 작업 흐름이 더 매끄러워져요'}
            </strong>
            <p className="profile-footer-cta__description">
              선택된 둥지를 기준으로 체크리스트를 열거나 새 둥지를 추가해 비교 흐름을 이어갈 수
              있습니다.
            </p>
          </div>
          <div className="profile-footer-cta__actions">
            <button
              type="button"
              className="profile-button profile-button--secondary"
              onClick={() => navigate(routes.checklist)}
            >
              체크리스트 이동
            </button>
            <button
              type="button"
              className="profile-button profile-button--dark"
              onClick={() => navigate(routes.profileNestNew)}
            >
              <span>둥지 추가하러 가기</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
