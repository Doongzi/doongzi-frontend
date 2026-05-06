import { type CSSProperties, type ReactNode, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileWarning,
  ShieldAlert,
  UserCircle2,
} from 'lucide-react';
import InlineFeedback from '../common/InlineFeedback';
import { WARM_THEME_COLORS, WARM_THEME_RADII, WARM_THEME_SHADOWS } from '../../styles/theme';
import type { LlmReportData, RegistryLlmReportOutput } from '../../types/analysis';

const COLORS = WARM_THEME_COLORS;
const RADII = WARM_THEME_RADII;
const SHADOWS = WARM_THEME_SHADOWS;

type RawRecord = Record<string, unknown>;

const PROPERTY_FIELD_ORDER = [
  '지번주소',
  '도로명주소',
  '건물명',
  '건물유형',
  '구조',
  '총층수',
  '해당층',
  '호수',
  '전용면적_m2',
  '건물면적_m2',
  '지목',
  '토지면적_m2',
  '대지권종류',
  '대지권비율',
  '별도등기여부',
  '별도등기비고',
];

const LANDLORD_FIELD_ORDER = [
  '소유자명',
  '주민번호_앞자리',
  '소유형태',
  '지분',
  '취득원인',
  '취득일자',
  '주소',
];

type HouseInfoMeta = {
  key: string;
  label: string;
  description: string;
};

const OWNERSHIP_ISSUE_METAS: HouseInfoMeta[] = [
  {
    key: '가압류',
    label: '가압류',
    description: '채권자가 돈을 받기 위해 재산 처분을 임시로 막아 둔 상태입니다.',
  },
  {
    key: '압류',
    label: '압류',
    description: '국가나 채권자가 강제집행을 위해 재산 처분을 제한한 상태입니다.',
  },
  {
    key: '가등기',
    label: '가등기',
    description: '소유권 이전이나 담보 설정을 나중에 주장하기 위해 미리 해 둔 등기입니다.',
  },
  {
    key: '환매특약',
    label: '환매특약',
    description: '매도인이 일정 조건에서 다시 사 갈 수 있도록 둔 약정입니다.',
  },
  {
    key: '가처분',
    label: '가처분',
    description: '권리 다툼 중 임시로 처분이나 변경을 막는 조치입니다.',
  },
  {
    key: '질권',
    label: '질권',
    description: '채권 담보를 위해 특정 권리를 잡아 두는 담보권입니다.',
  },
];

const RIGHT_ISSUE_METAS: HouseInfoMeta[] = [
  {
    key: '근저당권',
    label: '근저당권',
    description: '대출 등 채무를 담보하기 위해 부동산에 설정된 권리입니다.',
  },
  {
    key: '신탁등기',
    label: '신탁등기',
    description: '부동산의 관리·처분 권한이 신탁회사에 맡겨진 상태입니다.',
  },
  {
    key: '전세권',
    label: '전세권',
    description: '전세금을 담보로 등기된 사용·우선변제 권리입니다.',
  },
  {
    key: '지상권',
    label: '지상권',
    description: '다른 사람의 토지 위 건물 등을 소유하기 위한 권리입니다.',
  },
  {
    key: '구분지상권',
    label: '구분지상권',
    description: '토지의 위아래 일부 공간을 나누어 사용하는 권리입니다.',
  },
  {
    key: '지역권',
    label: '지역권',
    description: '한 토지가 다른 토지의 편익을 위해 이용되는 권리입니다.',
  },
];

const AUCTION_META: HouseInfoMeta = {
  key: '경매공매내역',
  label: '경매·공매',
  description: '채무 변제 등을 위해 부동산이 강제 매각 절차에 들어갔는지 확인합니다.',
};

const MONEY_KEYWORDS = ['금액', '보증금', '채권최고액', '청구금액', '전세금', '합계'];

const isRecord = (value: unknown): value is RawRecord =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const asString = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed || trimmed === '-') return null;
    return trimmed;
  }
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : null;
  if (typeof value === 'boolean') return value ? '있음' : '없음';
  return null;
};

const asNumber = (value: unknown): number | null => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/[, ]/g, '');
  if (!cleaned || cleaned === '-') return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
};

const formatKrw = (value: unknown): string | null => {
  const num = asNumber(value);
  if (num === null) return null;
  return `${num.toLocaleString('ko-KR')}원`;
};

const normalizeKey = (value: string) => value.replace(/\s+/g, '');

const shouldFormatAsMoney = (key: string) =>
  MONEY_KEYWORDS.some((keyword) => key.includes(keyword));

const formatValue = (key: string, value: unknown): string | null => {
  if (shouldFormatAsMoney(key)) return formatKrw(value) ?? asString(value);
  return asString(value);
};

const formatLabel = (label: string) =>
  label
    .replace(/_m2\b/g, '(m²)')
    .replace(/_/g, ' ');

const hasMeaningfulValue = (value: unknown): boolean => {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return Boolean(asString(value));
  if (Array.isArray(value)) return value.some(hasMeaningfulValue);
  if (isRecord(value)) return Object.values(value).some(hasMeaningfulValue);
  return true;
};

const getRecord = (record: RawRecord, key: string): RawRecord | null => {
  const value = record[key];
  return isRecord(value) ? value : null;
};

const getRenderableItems = (value: unknown): unknown[] => {
  if (!Array.isArray(value)) return [];
  return value.filter(hasMeaningfulValue);
};

const orderedEntries = (record: RawRecord, preferredOrder: string[]) => {
  const seen = new Set(preferredOrder);
  const preferred = preferredOrder.map((key) => [key, record[key]] as const);
  const rest = Object.entries(record).filter(([key]) => !seen.has(key));
  return [...preferred, ...rest].filter(
    ([key, value]) =>
      Object.prototype.hasOwnProperty.call(record, key) &&
      (formatValue(key, value) !== null || hasMeaningfulValue(value)),
  );
};

type Tone = { bg: string; fg: string };

const REPORT = {
  panel: 'rgba(255, 255, 255, 0.72)',
  line: 'rgba(128, 107, 82, 0.18)',
  soft: 'rgba(250, 247, 241, 0.72)',
  safe: 'rgba(69, 126, 88, 0.1)',
  caution: 'rgba(151, 107, 45, 0.12)',
  danger: 'rgba(190, 76, 64, 0.1)',
} as const;

const TONE = {
  safe: { bg: COLORS.successBg, fg: COLORS.successText } satisfies Tone,
  caution: { bg: COLORS.mutedBg, fg: COLORS.primaryDark } satisfies Tone,
  danger: { bg: COLORS.errorBg, fg: COLORS.errorText } satisfies Tone,
  info: { bg: COLORS.infoBg, fg: COLORS.info } satisfies Tone,
  neutral: { bg: COLORS.bg, fg: COLORS.textSub } satisfies Tone,
} as const;

const RISK_LEVEL: Record<string, { tone: Tone; label: string }> = {
  안전: { tone: TONE.safe, label: '안전' },
  정상: { tone: TONE.safe, label: '정상' },
  완료: { tone: TONE.safe, label: '완료' },
  주의: { tone: TONE.caution, label: '주의' },
  위험: { tone: TONE.danger, label: '위험' },
  매우위험: { tone: TONE.danger, label: '매우 위험' },
  정보: { tone: TONE.info, label: '정보' },
  확인필요: { tone: TONE.info, label: '확인 필요' },
};

const CONTRACT_VERDICT: Record<string, { tone: Tone; label: string }> = {
  계약가능: { tone: TONE.safe, label: '계약 가능' },
  주의후계약: { tone: TONE.caution, label: '주의 후 계약' },
  계약보류: { tone: TONE.danger, label: '계약 보류' },
  계약불가: { tone: TONE.danger, label: '계약 중단 권장' },
};

const sectionStyle: CSSProperties = {
  backgroundColor: COLORS.card,
  border: `1px solid ${REPORT.line}`,
  borderRadius: RADII.lg,
  boxShadow: SHADOWS.subtle,
  padding: '28px 32px',
  pageBreakInside: 'avoid',
  breakInside: 'avoid',
};

const sectionHeaderStyle: CSSProperties = {
  display: 'grid',
  gap: 8,
  marginBottom: 18,
  paddingBottom: 16,
  borderBottom: `1px solid ${REPORT.line}`,
};

const sectionHeaderTopStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 14,
  flexWrap: 'wrap',
};

const sectionTitleRowStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 10,
  minWidth: 0,
};

const sectionHeadingStyle: CSSProperties = {
  margin: 0,
  fontSize: 22,
  lineHeight: 1.35,
  fontWeight: 900,
  color: COLORS.textMain,
};

const sectionDescriptionStyle: CSSProperties = {
  margin: 0,
  fontSize: 14,
  lineHeight: 1.7,
  color: COLORS.textSub,
};

const sectionMetaStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  flexWrap: 'wrap',
};

const groupTitleStyle: CSSProperties = {
  margin: 0,
  fontSize: 19,
  lineHeight: 1.4,
  fontWeight: 900,
  color: COLORS.textMain,
};

const detailTitleStyle: CSSProperties = {
  margin: 0,
  fontSize: 16,
  lineHeight: 1.45,
  fontWeight: 900,
  color: COLORS.textMain,
};

const cardStyle: CSSProperties = {
  border: `1px solid ${REPORT.line}`,
  borderRadius: RADII.md,
  padding: '14px 16px',
  backgroundColor: COLORS.bg,
};

const compactCardStyle: CSSProperties = {
  border: `1px solid ${REPORT.line}`,
  borderRadius: RADII.md,
  backgroundColor: REPORT.panel,
  padding: '11px 13px',
};

const tabListStyle: CSSProperties = {
  display: 'grid',
  gap: 10,
  gridTemplateColumns: 'repeat(auto-fit, minmax(136px, 1fr))',
};

const selectedPanelStyle: CSSProperties = {
  ...cardStyle,
  display: 'grid',
  gap: 14,
  backgroundColor: REPORT.panel,
};

const emptyPanelStyle: CSSProperties = {
  ...selectedPanelStyle,
  alignItems: 'center',
  minHeight: 96,
  color: COLORS.textSub,
};

const tooltipStyle: CSSProperties = {
  position: 'absolute',
  left: 0,
  bottom: 'calc(100% + 8px)',
  zIndex: 20,
  width: 'min(420px, calc(100vw - 64px))',
  padding: '14px 16px',
  borderRadius: RADII.md,
  border: `1px solid ${REPORT.line}`,
  backgroundColor: COLORS.card,
  boxShadow: SHADOWS.card,
  color: COLORS.textMain,
  fontSize: 15,
  fontWeight: 700,
  lineHeight: 1.7,
  pointerEvents: 'none',
};

function SectionHeader({
  icon,
  title,
  description,
  meta,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  meta?: ReactNode;
}) {
  return (
    <div style={sectionHeaderStyle}>
      <div style={sectionHeaderTopStyle}>
        <div style={sectionTitleRowStyle}>
          <span
            style={{
              width: 32,
              height: 32,
              borderRadius: RADII.md,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: REPORT.soft,
              color: COLORS.primary,
              flex: '0 0 auto',
            }}
          >
            {icon}
          </span>
          <h2 style={sectionHeadingStyle}>{title}</h2>
        </div>
        {meta ? <div style={sectionMetaStyle}>{meta}</div> : null}
      </div>
      {description ? <p style={sectionDescriptionStyle}>{description}</p> : null}
    </div>
  );
}

function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        backgroundColor: tone.bg,
        color: tone.fg,
        padding: '5px 11px',
        borderRadius: RADII.pill,
        fontSize: 13,
        fontWeight: 800,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  );
}

function Field({ label, value, wide = false }: { label: string; value: ReactNode; wide?: boolean }) {
  return (
    <div
      style={{
        display: 'grid',
        gap: 6,
        minWidth: 0,
        padding: '12px 0',
        borderBottom: `1px solid ${REPORT.line}`,
        gridColumn: wide ? '1 / -1' : undefined,
      }}
    >
      <span style={{ fontSize: 13, fontWeight: 800, color: COLORS.textSub }}>
        {formatLabel(label)}
      </span>
      <span
        style={{
          fontSize: 16,
          lineHeight: 1.55,
          color: COLORS.textMain,
          fontWeight: 800,
          overflowWrap: 'anywhere',
        }}
      >
        {value}
      </span>
    </div>
  );
}

function gridStyle(min = 220): CSSProperties {
  return {
    display: 'grid',
    columnGap: 38,
    rowGap: 4,
    gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))`,
  };
}

function RecordGrid({
  record,
  order = [],
  exclude = [],
  min = 180,
}: {
  record: RawRecord;
  order?: string[];
  exclude?: string[];
  min?: number;
}) {
  const entries = orderedEntries(record, order)
    .filter(([key]) => !exclude.includes(key))
    .map(([key, value]) => [key, formatValue(key, value)] as const)
    .filter((entry): entry is readonly [string, string] => Boolean(entry[1]));

  if (entries.length === 0) return null;

  return (
    <div style={gridStyle(min)}>
      {entries.map(([key, value]) => (
        <Field
          key={key}
          label={key}
          value={value}
          wide={value.length > 34 || key.includes('주소') || key.includes('비고')}
        />
      ))}
    </div>
  );
}

function RecordList({ items }: { items: unknown[] }) {
  const visibleItems = getRenderableItems(items);
  if (visibleItems.length === 0) return null;

  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
      {visibleItems.map((item, index) => {
        if (isRecord(item)) {
          return (
            <li key={index} style={cardStyle}>
              <RecordGrid record={item} min={140} />
            </li>
          );
        }

        const display = asString(item);
        if (!display) return null;
        return (
          <li key={index} style={cardStyle}>
            <span style={{ fontSize: 14, lineHeight: 1.75, color: COLORS.textMain }}>
              {display}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function SummaryList({
  title,
  items,
  valueKey,
  detailKey,
}: {
  title: string;
  items: unknown[];
  valueKey: string;
  detailKey: string;
}) {
  const visibleItems = getRenderableItems(items);
  if (visibleItems.length === 0) return null;

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <h3 style={groupTitleStyle}>{title}</h3>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
        {visibleItems.map((item, index) => {
          if (!isRecord(item)) {
            const display = asString(item);
            if (!display) return null;
            return (
              <li key={index} style={compactCardStyle}>
                <span style={{ fontSize: 14, lineHeight: 1.75, color: COLORS.textMain }}>
                  {display}
                </span>
              </li>
            );
          }

          const titleText =
            asString(item[valueKey]) ??
            asString(item['분류']) ??
            asString(item['항목']) ??
            asString(item['제목']);
          const bodyText =
            asString(item[detailKey]) ??
            asString(item['내용']) ??
            asString(item['상세']) ??
            asString(item['설명']);
          const level = asString(item['위험등급']) ?? asString(item['상태']);
          const meta = level ? RISK_LEVEL[normalizeKey(level)] ?? RISK_LEVEL[level] : null;

          if (!titleText && !bodyText && !meta) return null;

          return (
            <li key={index} style={compactCardStyle}>
              <div style={{ display: 'grid', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {titleText ? (
                    <strong style={{ fontSize: 15, lineHeight: 1.45, color: COLORS.textMain }}>{titleText}</strong>
                  ) : null}
                  {meta ? <Badge tone={meta.tone}>{meta.label}</Badge> : null}
                </div>
                {bodyText ? (
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.75, color: COLORS.textMain }}>
                    {bodyText}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SummarySection({ summary }: { summary: RawRecord | null }) {
  if (!summary) return null;

  const level = asString(summary['위험등급']);
  const risk = level ? RISK_LEVEL[normalizeKey(level)] ?? RISK_LEVEL[level] : null;
  const verdictRaw = asString(summary['계약판단']);
  const verdict = verdictRaw
    ? CONTRACT_VERDICT[normalizeKey(verdictRaw)] ?? CONTRACT_VERDICT[verdictRaw]
    : null;
  const oneLine = asString(summary['한줄요약']);
  const description = asString(summary['설명']);
  const seniorDebt = formatKrw(summary['선순위채권합계']);
  const cautionItems = Array.isArray(summary['주의사항']) ? summary['주의사항'] : [];
  const checkItems = Array.isArray(summary['체크리스트']) ? summary['체크리스트'] : [];

  if (
    !risk &&
    !verdict &&
    !oneLine &&
    !description &&
    !seniorDebt &&
    cautionItems.length === 0 &&
    checkItems.length === 0
  ) {
    return null;
  }

  return (
    <section
      style={{
        ...sectionStyle,
        position: 'relative',
        padding: '30px 34px 32px 40px',
        overflow: 'hidden',
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: 6,
          backgroundColor: verdict ? verdict.tone.fg : COLORS.primary,
        }}
      />
      <div
        style={{
          display: 'grid',
          gap: 20,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {verdict ? <Badge tone={verdict.tone}>{verdict.label}</Badge> : null}
            {risk ? <Badge tone={risk.tone}>{risk.label}</Badge> : null}
          </div>
          {seniorDebt ? (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'baseline',
                gap: 10,
                border: `1px solid ${REPORT.line}`,
                borderRadius: RADII.pill,
                backgroundColor: REPORT.soft,
                padding: '8px 13px',
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 800, color: COLORS.textSub }}>선순위채권합계</span>
              <strong style={{ fontSize: 17, color: COLORS.textMain }}>{seniorDebt}</strong>
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: 'grid',
            gap: 14,
            maxWidth: 1180,
          }}
        >
          {oneLine ? (
            <p
              style={{
                margin: 0,
                fontSize: 28,
                fontWeight: 900,
                lineHeight: 1.35,
                color: COLORS.textMain,
              }}
            >
              {oneLine}
            </p>
          ) : null}
        </div>

        {description ? (
          <p
            style={{
              margin: 0,
              fontSize: 16,
              lineHeight: 1.85,
              color: COLORS.textMain,
              whiteSpace: 'pre-wrap',
              maxWidth: 1220,
            }}
          >
            {description}
          </p>
        ) : null}

        {cautionItems.length > 0 || checkItems.length > 0 ? (
          <div
            style={{
              display: 'grid',
              gap: 14,
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            }}
          >
            <SummaryList
              title="핵심 위험"
              items={cautionItems}
              valueKey="분류"
              detailKey="내용"
            />
            <SummaryList
              title="다음 행동"
              items={checkItems}
              valueKey="항목"
              detailKey="상세"
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}

function SimpleInfoSection({
  title,
  icon,
  description,
  meta,
  record,
  order,
  exclude = [],
}: {
  title: string;
  icon: ReactNode;
  description?: string;
  meta?: ReactNode;
  record: RawRecord | null;
  order?: string[];
  exclude?: string[];
}) {
  if (!record || !hasMeaningfulValue(record)) return null;

  return (
    <section style={sectionStyle}>
      <SectionHeader icon={icon} title={title} description={description} meta={meta} />
      <RecordGrid record={record} order={order} exclude={exclude} />
    </section>
  );
}

function LandlordSection({ record }: { record: RawRecord | null }) {
  if (!record || !hasMeaningfulValue(record)) return null;
  const coOwners = getRenderableItems(record['공유자목록']);
  const ownershipType = asString(record['소유형태']);

  return (
    <section style={sectionStyle}>
      <SectionHeader
        icon={<UserCircle2 size={18} />}
        title="소유자 정보"
        description="등기상 소유자와 계약 상대가 일치하는지 확인합니다."
        meta={
          coOwners.length > 0 ? (
            <Badge tone={TONE.caution}>공유자 {coOwners.length}명</Badge>
          ) : ownershipType ? (
            <Badge tone={TONE.neutral}>{ownershipType}</Badge>
          ) : null
        }
      />
      <div style={{ display: 'grid', gap: 18 }}>
        <RecordGrid record={record} order={LANDLORD_FIELD_ORDER} exclude={['공유자목록']} />
        {coOwners.length > 0 ? (
          <div>
            <h3 style={groupTitleStyle}>공유자 목록</h3>
            <RecordList items={coOwners} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

type ReportState = {
  count: number | null;
  activeItems: unknown[];
  canceledCount: number | null;
  canceledItems: unknown[];
  description: string | null;
  hasCurrentRisk: boolean;
  hasCanceledHistory: boolean;
  tone: Tone;
  isQuiet: boolean;
};

function getReportState(payload: RawRecord): ReportState {
  const count = asNumber(payload['건수']);
  const activeItems = getRenderableItems(payload['내역']);
  const canceled = getRecord(payload, '말소이력');
  const canceledCount = canceled ? asNumber(canceled['건수']) : null;
  const canceledItems = canceled ? getRenderableItems(canceled['내역']) : [];
  const description = asString(payload['설명']);
  const hasCurrentRisk = count !== null && count > 0;
  const hasCanceledHistory = canceledCount !== null && canceledCount > 0;
  const tone = hasCurrentRisk ? TONE.danger : hasCanceledHistory ? TONE.caution : TONE.safe;
  const isQuiet = !hasCurrentRisk && !hasCanceledHistory && activeItems.length === 0 && canceledItems.length === 0;

  return {
    count,
    activeItems,
    canceledCount,
    canceledItems,
    description,
    hasCurrentRisk,
    hasCanceledHistory,
    tone,
    isQuiet,
  };
}

function ReportSummaryTile({
  title,
  description,
  payload,
  selected = false,
  onSelect,
}: {
  title: string;
  description?: string;
  payload: RawRecord;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const tooltipId = useId();
  const [showTooltip, setShowTooltip] = useState(false);
  const state = getReportState(payload);
  const bg = state.hasCurrentRisk
    ? REPORT.danger
    : state.hasCanceledHistory
      ? REPORT.caution
      : REPORT.panel;
  const borderColor = state.hasCurrentRisk
    ? COLORS.error
    : state.hasCanceledHistory
      ? COLORS.primary
      : REPORT.line;
  const isInactive = state.isQuiet;
  const canSelect = !isInactive;

  return (
    <div
      style={{ position: 'relative', minWidth: 0 }}
      onMouseEnter={() => setShowTooltip(Boolean(description))}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <button
        type="button"
        role="tab"
        aria-selected={selected}
        aria-disabled={isInactive}
        aria-describedby={showTooltip && description ? tooltipId : undefined}
        onFocus={() => setShowTooltip(Boolean(description))}
        onBlur={() => setShowTooltip(false)}
        onClick={() => {
          if (canSelect) onSelect?.();
        }}
        style={{
          border: `1px solid ${borderColor}`,
          outline: selected ? `2px solid ${state.tone.fg}` : 'none',
          outlineOffset: selected ? 2 : 0,
          borderRadius: RADII.md,
          backgroundColor: bg,
          padding: '16px 17px',
          minHeight: 104,
          display: 'grid',
          alignContent: 'space-between',
          gap: 12,
          minWidth: 0,
          width: '100%',
          textAlign: 'left',
          font: 'inherit',
          cursor: canSelect ? 'pointer' : 'help',
          opacity: isInactive ? 0.58 : 1,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          {state.hasCurrentRisk ? (
            <AlertTriangle size={16} color={COLORS.error} />
          ) : (
            <CheckCircle2 size={16} color={state.hasCanceledHistory ? COLORS.primary : TONE.safe.fg} />
          )}
          <strong
            style={{
              fontSize: 16,
              lineHeight: 1.35,
              color: COLORS.textMain,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {title}
          </strong>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {state.count !== null ? <Badge tone={state.tone}>현재 {state.count}건</Badge> : null}
          {state.hasCanceledHistory ? <Badge tone={TONE.caution}>말소 {state.canceledCount}건</Badge> : null}
        </div>
      </button>
      {showTooltip && description ? (
        <div id={tooltipId} role="tooltip" style={tooltipStyle}>
          {description}
        </div>
      ) : null}
    </div>
  );
}

function ReportItem({
  title,
  payload,
  framed = true,
  showDescription = true,
}: {
  title: string;
  payload: RawRecord | null;
  framed?: boolean;
  showDescription?: boolean;
}) {
  if (!payload || !hasMeaningfulValue(payload)) return null;

  const state = getReportState(payload);
  const Icon = state.hasCurrentRisk ? AlertTriangle : CheckCircle2;

  if (state.isQuiet) {
    return (
      <div
        style={{
          ...(framed ? compactCardStyle : {}),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          minWidth: 0,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
          <CheckCircle2 size={16} color={TONE.safe.fg} />
          <span
            style={{
              fontSize: 16,
              fontWeight: 800,
              color: COLORS.textMain,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {title}
          </span>
        </span>
        <span style={{ fontSize: 13, fontWeight: 800, color: COLORS.textSub, whiteSpace: 'nowrap' }}>
          0건
        </span>
      </div>
    );
  }

  return (
    <div
      style={{
        ...(framed ? cardStyle : {}),
        display: 'grid',
        gap: 12,
        backgroundColor: framed
          ? state.hasCurrentRisk
            ? REPORT.danger
            : state.hasCanceledHistory
              ? REPORT.caution
              : COLORS.bg
          : undefined,
        borderColor: framed
          ? state.hasCurrentRisk
            ? COLORS.error
            : state.hasCanceledHistory
              ? COLORS.primary
              : REPORT.line
          : undefined,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Icon size={16} color={state.tone.fg} />
        <span style={{ fontSize: 16, lineHeight: 1.45, fontWeight: 900, color: COLORS.textMain }}>{title}</span>
        {state.count !== null ? <Badge tone={state.tone}>현재 {state.count}건</Badge> : null}
        {state.hasCanceledHistory ? <Badge tone={TONE.caution}>말소 {state.canceledCount}건</Badge> : null}
      </div>

      {showDescription && state.description ? (
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.75, color: COLORS.textSub }}>
          {state.description}
        </p>
      ) : null}

      {state.activeItems.length > 0 ? (
        <div style={{ display: 'grid', gap: 8 }}>
          <h4 style={detailTitleStyle}>현재 유효 내역</h4>
          <RecordList items={state.activeItems} />
        </div>
      ) : null}

      {state.canceledItems.length > 0 ? (
        <div style={{ display: 'grid', gap: 8 }}>
          <h4 style={detailTitleStyle}>말소 이력</h4>
          <RecordList items={state.canceledItems} />
        </div>
      ) : null}
    </div>
  );
}

function DisputeSection({ record }: { record: RawRecord | null }) {
  if (!record || !hasMeaningfulValue(record)) return null;
  const states = Object.values(record)
    .filter(isRecord)
    .map(getReportState);
  const currentRiskCount = states.filter((state) => state.hasCurrentRisk).length;
  const canceledHistoryCount = states.filter((state) => state.hasCanceledHistory).length;

  return (
    <section style={sectionStyle}>
      <SectionHeader
        icon={<ShieldAlert size={18} />}
        title="보증금 회수 위험"
        description="보증금 반환 분쟁 이력과 현재 유효한 위험 신호를 확인합니다."
        meta={
          currentRiskCount > 0 ? (
            <Badge tone={TONE.danger}>확인 필요 {currentRiskCount}건</Badge>
          ) : canceledHistoryCount > 0 ? (
            <Badge tone={TONE.caution}>말소 이력 {canceledHistoryCount}건</Badge>
          ) : (
            <Badge tone={TONE.safe}>현재 위험 없음</Badge>
          )
        }
      />
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))' }}>
        {Object.entries(record).map(([key, value]) => (
          <ReportItem key={key} title={key} payload={isRecord(value) ? value : null} />
        ))}
      </div>
    </section>
  );
}

function HouseInfoGroup({
  title,
  payload,
  metas,
}: {
  title: string;
  payload: RawRecord | null;
  metas: HouseInfoMeta[];
}) {
  const entries = useMemo(
    () =>
      metas.map((meta) => {
        const item = payload ? getRecord(payload, meta.key) : null;
        const reportPayload = item ?? { 건수: 0 };
        return {
          ...meta,
          payload: reportPayload,
          state: getReportState(reportPayload),
        };
      }),
    [metas, payload],
  );
  const initialSelectedKey =
    entries.find(({ state }) => !state.isQuiet)?.key ?? entries[0]?.key ?? '';
  const [selectedKey, setSelectedKey] = useState(initialSelectedKey);
  const selectedEntry =
    entries.find(({ key }) => key === selectedKey) ??
    entries.find(({ state }) => !state.isQuiet) ??
    entries[0];
  const selectedDescription = selectedEntry
    ? selectedEntry.state.description ?? selectedEntry.description
    : null;

  return (
    <div
      style={{
        display: 'grid',
        gap: 16,
      }}
    >
      <h3 style={groupTitleStyle}>{title}</h3>
      <div role="tablist" aria-label={title} style={tabListStyle}>
        {entries.map((entry) => (
          <ReportSummaryTile
            key={entry.key}
            title={entry.label}
            description={entry.state.description ?? entry.description}
            payload={entry.payload}
            selected={selectedEntry?.key === entry.key}
            onSelect={() => setSelectedKey(entry.key)}
          />
        ))}
      </div>
      {selectedEntry ? (
        <div style={selectedEntry.state.isQuiet ? emptyPanelStyle : selectedPanelStyle}>
          <div style={{ display: 'grid', gap: 6 }}>
            <h4 style={detailTitleStyle}>{selectedEntry.label} 상세 내역</h4>
            {selectedDescription ? (
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.75, color: COLORS.textSub }}>
                {selectedDescription}
              </p>
            ) : null}
          </div>
          {selectedEntry.state.isQuiet ? (
            <span style={{ fontSize: 15, lineHeight: 1.75, fontWeight: 800 }}>
              확인된 내역 없음
            </span>
          ) : (
            <ReportItem
              title={selectedEntry.label}
              payload={selectedEntry.payload}
              framed={false}
              showDescription={false}
            />
          )}
        </div>
      ) : null}
    </div>
  );
}

function HouseInfoSection({ record }: { record: RawRecord | null }) {
  if (!record || !hasMeaningfulValue(record)) return null;

  const ownershipIssues = getRecord(record, '소유권침해내역');
  const rights = getRecord(record, '소유권외권리사항');
  const auction = getRecord(record, '경매공매내역');
  const auctionPayload = auction ?? { 건수: 0 };
  const auctionState = getReportState(auctionPayload);
  const issueRecords = [
    ...OWNERSHIP_ISSUE_METAS.map(({ key }) => (ownershipIssues ? getRecord(ownershipIssues, key) : null)),
    ...RIGHT_ISSUE_METAS.map(({ key }) => (rights ? getRecord(rights, key) : null)),
    auction,
  ].filter((item): item is RawRecord => Boolean(item));
  const activeIssueCount = issueRecords
    .map(getReportState)
    .filter((state) => state.hasCurrentRisk).length;

  return (
    <section style={sectionStyle}>
      <SectionHeader
        icon={<FileWarning size={18} />}
        title="권리관계 상세"
        description="제한권리, 담보권, 경매·공매 관련 항목을 확인합니다."
        meta={
          activeIssueCount > 0 ? (
            <Badge tone={TONE.danger}>확인 필요 {activeIssueCount}건</Badge>
          ) : (
            <Badge tone={TONE.safe}>현재 위험 없음</Badge>
          )
        }
      />
      <div style={{ display: 'grid', gap: 18 }}>
        <HouseInfoGroup title="소유권 침해 내역" payload={ownershipIssues} metas={OWNERSHIP_ISSUE_METAS} />
        <HouseInfoGroup title="소유권 외 권리사항" payload={rights} metas={RIGHT_ISSUE_METAS} />
        <div style={{ display: 'grid', gap: 16 }}>
          <h3 style={groupTitleStyle}>경매·공매 내역</h3>
          <div role="tablist" aria-label="경매·공매 내역" style={tabListStyle}>
            <ReportSummaryTile
              title={AUCTION_META.label}
              description={auctionState.description ?? AUCTION_META.description}
              payload={auctionPayload}
              selected
            />
          </div>
          <div style={auctionState.isQuiet ? emptyPanelStyle : selectedPanelStyle}>
            <div style={{ display: 'grid', gap: 6 }}>
              <h4 style={detailTitleStyle}>{AUCTION_META.label} 상세 내역</h4>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.75, color: COLORS.textSub }}>
                {auctionState.description ?? AUCTION_META.description}
              </p>
            </div>
            {auctionState.isQuiet ? (
              <span style={{ fontSize: 15, lineHeight: 1.75, fontWeight: 800 }}>
                확인된 내역 없음
              </span>
            ) : (
              <ReportItem
                title={AUCTION_META.label}
                payload={auctionPayload}
                framed={false}
                showDescription={false}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function RegistryReport({ report }: { report: LlmReportData }) {
  const output: RegistryLlmReportOutput = report.output_report ?? {};
  const summary = isRecord(report.summary)
    ? report.summary
    : isRecord(output['종합평가'])
      ? output['종합평가']
      : null;
  const ledgerType = asString(output['등기부유형']);
  const isUndetermined = ledgerType === '미확정';

  if (!Object.keys(output).length) {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <InlineFeedback
          kind="error"
          icon
          message="분석 결과를 불러왔지만 표시할 수 있는 항목이 없습니다. 잠시 후 다시 시도해 주세요."
          size="lg"
        />
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {isUndetermined ? (
        <InlineFeedback
          kind="error"
          icon
          message="등기부 유형을 자동으로 판별하지 못했습니다. OCR 섹션명에서 표제부를 인식하지 못한 경우라 원문 확인이 필요합니다."
          size="lg"
        />
      ) : null}

      <SummarySection summary={summary} />

      <SimpleInfoSection
        title="부동산 정보"
        icon={<Building2 size={18} color={COLORS.primary} />}
        description="주소, 건물, 토지 정보가 계약하려는 집과 일치하는지 확인합니다."
        record={getRecord(output, '물건정보')}
        order={PROPERTY_FIELD_ORDER}
      />
      <LandlordSection record={getRecord(output, '집주인정보')} />
      <DisputeSection record={getRecord(output, '보증금관련분쟁이력')} />
      <HouseInfoSection record={getRecord(output, '집정보')} />

      <InlineFeedback
        kind="info"
        icon
        message="본 분석은 AI를 통해 분석한 참고용 정보이며 법률 자문이 아닙니다. 최종 계약 전 공인중개사·법률 전문가·관련 기관을 통해 원문 서류와 권리관계를 직접 확인해 주세요."
        size="lg"
      />
    </div>
  );
}
