import { Building2, MapPinned, Plus, Wallet } from 'lucide-react';
import type { NestSummary, PropertyType } from '../../types/profile';
import type { ProfileLoadState } from './types';
import { PROFILE_COLORS, profileCardStyle } from './profileTheme';

type NestListSectionProps = {
  state: ProfileLoadState;
  nests: NestSummary[];
  errorMessage: string | null;
  onCreateNest: () => void;
};

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  APARTMENT: '아파트',
  OFFICETEL: '오피스텔',
  VILLA: '연립·다세대',
  DETACHED: '단독주택',
  MULTI_FAMILY: '다가구주택',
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

export default function NestListSection({
  state,
  nests,
  errorMessage,
  onCreateNest,
}: NestListSectionProps) {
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
          `GET /api/v1/nests`를 실제로 호출한 결과를 그대로 보여줍니다.
        </p>
      </div>

      {state === 'loading' && (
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
            백엔드 `nests` 라우터 응답을 확인하는 중입니다.
          </p>
        </article>
      )}

      {state === 'blocked' && (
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
            {errorMessage ?? '백엔드 nests 라우터가 아직 비어 있어 실데이터를 불러오지 못했습니다.'}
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
            둥지 등록 안내 보기
          </button>
        </article>
      )}

      {state === 'ready' && nests.length === 0 && (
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
            첫 둥지 등록 흐름 보기
          </button>
        </article>
      )}

      {state === 'ready' && nests.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '16px',
          }}
        >
          {nests.map((nest) => (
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
                {formatNestType(nest)}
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
                    {formatNestAddress(nest) || '주소 미입력'}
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
            </article>
          ))}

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
                실제 생성 API는 아직 대기 상태지만, 등록 진입 흐름은 지금 확인할 수 있습니다.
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
              둥지 등록 안내 보기
            </button>
          </article>
        </div>
      )}
    </section>
  );
}
