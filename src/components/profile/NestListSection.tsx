import { Building2, CheckCircle2, MapPinned, Plus, Wallet } from 'lucide-react';
import type { LocalNestDraft } from '../../types/nestDraft';
import type { NestSummary } from '../../types/profile';
import { PROPERTY_TYPE_LABELS } from './profileCopy';
import type { ProfileLoadState } from './types';
import { PROFILE_COLORS, profileCardStyle } from './profileTheme';

type DisplayNest = {
  id: string;
  name: string;
  address: string;
  deposit: number | null;
  rent: number | null;
  memo: string | null;
  typeLabel: string;
  source: 'server' | 'local';
};

type NestListSectionProps = {
  state: ProfileLoadState;
  nests: NestSummary[];
  draftNests: LocalNestDraft[];
  selectedNestId: string | null;
  errorMessage: string | null;
  onCreateNest: () => void;
  onSelectNest: (nestId: string) => void;
};

const formatCurrency = (value: number | null) =>
  value === null ? '미입력' : `${new Intl.NumberFormat('ko-KR').format(value)}원`;

const formatNestType = (nest: NestSummary) => {
  if (nest.property_type) {
    return PROPERTY_TYPE_LABELS[nest.property_type];
  }

  if (nest.type_id !== null) {
    return `type_id ${nest.type_id}`;
  }

  return '미확인';
};

const formatNestAddress = (nest: NestSummary) =>
  [nest.address_road, nest.address_detail].filter(Boolean).join(' ');

const mapServerNestToDisplayNest = (nest: NestSummary): DisplayNest => ({
  id: nest.id,
  name: nest.name,
  address: formatNestAddress(nest),
  deposit: nest.deposit,
  rent: nest.rent,
  memo: nest.memo,
  typeLabel: formatNestType(nest),
  source: 'server',
});

const mapLocalNestToDisplayNest = (nest: LocalNestDraft): DisplayNest => ({
  id: nest.id,
  name: nest.name,
  address: [nest.addressRoad, nest.addressDetail].filter(Boolean).join(' '),
  deposit: nest.deposit,
  rent: nest.rent,
  memo: nest.memo,
  typeLabel: '임시 저장',
  source: 'local',
});

export default function NestListSection({
  state,
  nests,
  draftNests,
  selectedNestId,
  errorMessage,
  onCreateNest,
  onSelectNest,
}: NestListSectionProps) {
  const displayNests =
    state === 'ready' && nests.length > 0
      ? nests.map(mapServerNestToDisplayNest)
      : draftNests.map(mapLocalNestToDisplayNest);
  const hasDisplayNests = displayNests.length > 0;
  const selectedNest = displayNests.find((nest) => nest.id === selectedNestId) ?? null;
  const isUsingLocalFallback = !(state === 'ready' && nests.length > 0) && draftNests.length > 0;

  return (
    <section style={{ marginBottom: '24px' }}>
      <div style={{ marginBottom: '16px' }}>
        <h2
          style={{
            margin: '0 0 8px',
            fontSize: '24px',
            fontWeight: '800',
            color: PROFILE_COLORS.textMain,
          }}
        >
          둥지 상태
        </h2>
        <p
          style={{
            margin: 0,
            fontSize: '14px',
            lineHeight: '1.6',
            color: PROFILE_COLORS.textSub,
          }}
        >
          서버 `nests` 응답이 있으면 우선 사용하고, 없으면 프론트에 임시 저장한 둥지 목록을 대신 보여줍니다.
        </p>
      </div>

      {hasDisplayNests && (
        <article style={{ ...profileCardStyle, padding: '24px', marginBottom: '16px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '12px',
              padding: '8px 12px',
              borderRadius: '999px',
              backgroundColor: PROFILE_COLORS.successBg,
              color: PROFILE_COLORS.successText,
              fontSize: '13px',
              fontWeight: '700',
            }}
          >
            <CheckCircle2 size={16} />
            현재 선택된 둥지
          </div>
          <h3
            style={{
              margin: '0 0 8px',
              fontSize: '22px',
              fontWeight: '800',
              color: PROFILE_COLORS.textMain,
            }}
          >
            {selectedNest?.name ?? '아직 선택된 둥지가 없습니다'}
          </h3>
          <p
            style={{
              margin: '0 0 10px',
              fontSize: '14px',
              lineHeight: '1.6',
              color: PROFILE_COLORS.textSub,
            }}
          >
            {selectedNest?.address ?? '아래 목록에서 작업할 둥지를 선택해 주세요.'}
          </p>
          {selectedNest ? (
            <p
              style={{
                margin: 0,
                fontSize: '13px',
                lineHeight: '1.6',
                color: PROFILE_COLORS.textSub,
              }}
            >
              {selectedNest.source === 'local'
                ? '현재는 프론트 임시 저장 둥지를 기준으로 작업합니다.'
                : '서버에서 불러온 둥지를 기준으로 작업합니다.'}
            </p>
          ) : null}
        </article>
      )}

      {isUsingLocalFallback && (
        <article style={{ ...profileCardStyle, padding: '20px', marginBottom: '16px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '10px',
              padding: '8px 12px',
              borderRadius: '999px',
              backgroundColor: PROFILE_COLORS.mutedBg,
              color: PROFILE_COLORS.primary,
              fontSize: '13px',
              fontWeight: '700',
            }}
          >
            local draft fallback
          </div>
          <p
            style={{
              margin: 0,
              fontSize: '14px',
              lineHeight: '1.7',
              color: PROFILE_COLORS.textSub,
            }}
          >
            서버 `nests` 응답이 없어서 지금은 프론트에 임시 저장한 둥지 목록을 대신 보여주고 있습니다.
          </p>
        </article>
      )}

      {state === 'loading' && !hasDisplayNests && (
        <article style={{ ...profileCardStyle, padding: '24px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '12px',
              padding: '8px 12px',
              borderRadius: '999px',
              backgroundColor: PROFILE_COLORS.mutedBg,
              color: PROFILE_COLORS.primary,
              fontSize: '13px',
              fontWeight: '700',
            }}
          >
            둥지 API 확인 중
          </div>
          <p
            style={{
              margin: 0,
              fontSize: '14px',
              lineHeight: '1.7',
              color: PROFILE_COLORS.textSub,
            }}
          >
            백엔드 `nests` 라우터 응답과 로컬 저장 상태를 함께 확인하고 있습니다.
          </p>
        </article>
      )}

      {state === 'blocked' && !hasDisplayNests && (
        <article style={{ ...profileCardStyle, padding: '24px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '12px',
              padding: '8px 12px',
              borderRadius: '999px',
              backgroundColor: PROFILE_COLORS.warningBg,
              color: PROFILE_COLORS.warningText,
              fontSize: '13px',
              fontWeight: '700',
            }}
          >
            둥지 API 미구현 또는 연동 대기
          </div>
          <p
            style={{
              margin: '0 0 16px',
              fontSize: '14px',
              lineHeight: '1.7',
              color: PROFILE_COLORS.textSub,
            }}
          >
            {errorMessage ?? '백엔드 `nests` 라우터가 아직 비어 있어 둥지 데이터를 불러오지 못했습니다.'}
          </p>
          <button
            onClick={onCreateNest}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 16px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: PROFILE_COLORS.primary,
              color: PROFILE_COLORS.white,
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            <Plus size={16} />
            둥지 등록하러 가기
          </button>
        </article>
      )}

      {state === 'ready' && nests.length === 0 && !hasDisplayNests && (
        <article style={{ ...profileCardStyle, padding: '24px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '12px',
              padding: '8px 12px',
              borderRadius: '999px',
              backgroundColor: PROFILE_COLORS.successBg,
              color: PROFILE_COLORS.successText,
              fontSize: '13px',
              fontWeight: '700',
            }}
          >
            둥지 API 응답 확인됨
          </div>
          <p
            style={{
              margin: '0 0 16px',
              fontSize: '14px',
              lineHeight: '1.7',
              color: PROFILE_COLORS.textSub,
            }}
          >
            응답은 정상적으로 왔지만 아직 등록된 둥지가 없습니다.
          </p>
          <button
            onClick={onCreateNest}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 16px',
              borderRadius: '12px',
              border: `1px solid ${PROFILE_COLORS.border}`,
              backgroundColor: PROFILE_COLORS.card,
              color: PROFILE_COLORS.textMain,
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            <Plus size={16} />
            첫 둥지 등록하기
          </button>
        </article>
      )}

      {hasDisplayNests && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '16px',
          }}
        >
          {displayNests.map((nest) => {
            const isSelected = nest.id === selectedNestId;

            return (
              <article key={nest.id} style={{ ...profileCardStyle, padding: '24px' }}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '16px',
                    padding: '8px 12px',
                    borderRadius: '999px',
                    backgroundColor: PROFILE_COLORS.mutedBg,
                    color: PROFILE_COLORS.primary,
                    fontSize: '13px',
                    fontWeight: '700',
                  }}
                >
                  <Building2 size={16} />
                  {nest.typeLabel}
                </div>
                <h3
                  style={{
                    margin: '0 0 10px',
                    fontSize: '20px',
                    fontWeight: '800',
                    color: PROFILE_COLORS.textMain,
                  }}
                >
                  {nest.name}
                </h3>
                <div style={{ display: 'grid', gap: '10px' }}>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                    <MapPinned size={16} color={PROFILE_COLORS.textSub} style={{ marginTop: '2px' }} />
                    <span style={{ fontSize: '14px', lineHeight: '1.6', color: PROFILE_COLORS.textSub }}>
                      {nest.address || '주소 미입력'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                    <Wallet size={16} color={PROFILE_COLORS.textSub} style={{ marginTop: '2px' }} />
                    <span style={{ fontSize: '14px', lineHeight: '1.6', color: PROFILE_COLORS.textSub }}>
                      보증금 {formatCurrency(nest.deposit)} / 월세 {formatCurrency(nest.rent)}
                    </span>
                  </div>
                </div>
                {nest.memo && (
                  <p
                    style={{
                      margin: '14px 0 0',
                      fontSize: '13px',
                      lineHeight: '1.6',
                      color: PROFILE_COLORS.textSub,
                    }}
                  >
                    메모: {nest.memo}
                  </p>
                )}
                <button
                  onClick={() => onSelectNest(nest.id)}
                  disabled={isSelected}
                  style={{
                    marginTop: '16px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: isSelected ? 'none' : `1px solid ${PROFILE_COLORS.border}`,
                    backgroundColor: isSelected ? PROFILE_COLORS.primary : PROFILE_COLORS.card,
                    color: isSelected ? PROFILE_COLORS.white : PROFILE_COLORS.textMain,
                    fontSize: '14px',
                    fontWeight: '700',
                    cursor: isSelected ? 'default' : 'pointer',
                  }}
                >
                  {isSelected ? '현재 선택됨' : '이 둥지로 작업하기'}
                </button>
              </article>
            );
          })}

          <article
            style={{
              ...profileCardStyle,
              padding: '24px',
              borderStyle: 'dashed',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div>
              <h3
                style={{
                  margin: '0 0 10px',
                  fontSize: '20px',
                  fontWeight: '800',
                  color: PROFILE_COLORS.textMain,
                }}
              >
                새 둥지 추가
              </h3>
              <p
                style={{
                  margin: 0,
                  fontSize: '14px',
                  lineHeight: '1.6',
                  color: PROFILE_COLORS.textSub,
                }}
              >
                새 주소를 등록하면 바로 현재 작업 둥지로 선택해서 이어서 사용할 수 있습니다.
              </p>
            </div>
            <button
              onClick={onCreateNest}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '12px 16px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: PROFILE_COLORS.primary,
                color: PROFILE_COLORS.white,
                fontSize: '14px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              <Plus size={16} />
              둥지 등록하러 가기
            </button>
          </article>
        </div>
      )}
    </section>
  );
}
