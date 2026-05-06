import { type CSSProperties, type ReactNode } from 'react';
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
import type { LlmReportData } from '../../types/analysis';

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

const OWNERSHIP_ISSUE_KEYS = ['가압류', '압류', '가등기', '환매특약', '가처분', '질권'];
const RIGHT_ISSUE_KEYS = ['근저당권', '신탁등기', '전세권', '지상권', '구분지상권', '지역권'];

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
  return [...preferred, ...rest].filter(([, value]) => formatValue('', value) || hasMeaningfulValue(value));
};

type Tone = { bg: string; fg: string };

const TONE = {
  safe: { bg: COLORS.successBg, fg: COLORS.successText } satisfies Tone,
  caution: { bg: COLORS.mutedBg, fg: COLORS.primaryDark } satisfies Tone,
  danger: { bg: COLORS.errorBg, fg: COLORS.errorText } satisfies Tone,
  info: { bg: COLORS.infoBg, fg: COLORS.info } satisfies Tone,
  neutral: { bg: COLORS.bg, fg: COLORS.textSub } satisfies Tone,
} as const;

const RISK_LEVEL: Record<string, { tone: Tone; label: string }> = {
  안전: { tone: TONE.safe, label: '안전' },
  주의: { tone: TONE.caution, label: '주의' },
  위험: { tone: TONE.danger, label: '위험' },
  매우위험: { tone: TONE.danger, label: '매우 위험' },
};

const CONTRACT_VERDICT: Record<string, { tone: Tone; label: string }> = {
  계약가능: { tone: TONE.safe, label: '계약 가능' },
  주의후계약: { tone: TONE.caution, label: '주의 후 계약' },
  계약보류: { tone: TONE.danger, label: '계약 보류' },
  계약불가: { tone: TONE.danger, label: '계약 불가' },
};

const sectionStyle: CSSProperties = {
  backgroundColor: COLORS.card,
  border: `1px solid ${COLORS.border}`,
  borderRadius: RADII.lg,
  boxShadow: SHADOWS.card,
  padding: 22,
  pageBreakInside: 'avoid',
  breakInside: 'avoid',
};

const sectionTitleStyle: CSSProperties = {
  margin: '0 0 16px',
  fontSize: 17,
  fontWeight: 900,
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  color: COLORS.textMain,
};

const subTitleStyle: CSSProperties = {
  margin: '0 0 10px',
  fontSize: 13,
  fontWeight: 800,
  color: COLORS.textMain,
};

const cardStyle: CSSProperties = {
  border: `1px solid ${COLORS.border}`,
  borderRadius: RADII.md,
  padding: '12px 14px',
  backgroundColor: COLORS.bg,
};

function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        backgroundColor: tone.bg,
        color: tone.fg,
        padding: '5px 12px',
        borderRadius: RADII.pill,
        fontSize: 12,
        fontWeight: 800,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div style={{ display: 'grid', gap: 4, minWidth: 0 }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: COLORS.textSub }}>
        {label.replace(/_/g, ' ')}
      </span>
      <span style={{ fontSize: 14, color: COLORS.textMain, fontWeight: 600, overflowWrap: 'anywhere' }}>
        {value}
      </span>
    </div>
  );
}

function gridStyle(min = 180): CSSProperties {
  return {
    display: 'grid',
    gap: 12,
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
        <Field key={key} label={key} value={value} />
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
            <span style={{ fontSize: 13, lineHeight: 1.7, color: COLORS.textMain }}>
              {display}
            </span>
          </li>
        );
      })}
    </ul>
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

  if (!risk && !verdict && !oneLine && !description && !seniorDebt) return null;

  return (
    <section style={sectionStyle}>
      <div
        style={{
          position: 'relative',
          backgroundColor: verdict ? verdict.tone.bg : COLORS.mutedBg,
          borderRadius: RADII.md,
          padding: '22px 24px 24px 28px',
          marginBottom: description || seniorDebt ? 18 : 0,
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
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: oneLine ? 14 : 0 }}>
          {verdict ? <Badge tone={verdict.tone}>{verdict.label}</Badge> : null}
          {risk ? <Badge tone={risk.tone}>{risk.label}</Badge> : null}
        </div>
        {oneLine ? (
          <p
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 900,
              lineHeight: 1.45,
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
            margin: seniorDebt ? '0 0 14px' : 0,
            fontSize: 14,
            lineHeight: 1.75,
            color: COLORS.textMain,
            whiteSpace: 'pre-wrap',
          }}
        >
          {description}
        </p>
      ) : null}

      {seniorDebt ? (
        <div style={{ ...cardStyle, display: 'inline-grid', minWidth: 220 }}>
          <Field label="선순위채권합계" value={seniorDebt} />
        </div>
      ) : null}
    </section>
  );
}

function SimpleInfoSection({
  title,
  icon,
  record,
  order,
  exclude = [],
}: {
  title: string;
  icon: ReactNode;
  record: RawRecord | null;
  order?: string[];
  exclude?: string[];
}) {
  if (!record || !hasMeaningfulValue(record)) return null;

  return (
    <section style={sectionStyle}>
      <h2 style={sectionTitleStyle}>
        {icon} {title}
      </h2>
      <RecordGrid record={record} order={order} exclude={exclude} />
    </section>
  );
}

function LandlordSection({ record }: { record: RawRecord | null }) {
  if (!record || !hasMeaningfulValue(record)) return null;
  const coOwners = getRenderableItems(record['공유자목록']);

  return (
    <section style={sectionStyle}>
      <h2 style={sectionTitleStyle}>
        <UserCircle2 size={18} color={COLORS.primary} /> 집주인 정보
      </h2>
      <div style={{ display: 'grid', gap: 16 }}>
        <RecordGrid record={record} order={LANDLORD_FIELD_ORDER} exclude={['공유자목록']} />
        {coOwners.length > 0 ? (
          <div>
            <h3 style={subTitleStyle}>공유자 목록</h3>
            <RecordList items={coOwners} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ReportItem({ title, payload }: { title: string; payload: RawRecord | null }) {
  if (!payload || !hasMeaningfulValue(payload)) return null;

  const count = asNumber(payload['건수']);
  const activeItems = getRenderableItems(payload['내역']);
  const canceled = getRecord(payload, '말소이력');
  const canceledCount = canceled ? asNumber(canceled['건수']) : null;
  const canceledItems = canceled ? getRenderableItems(canceled['내역']) : [];
  const description = asString(payload['설명']);
  const hasCurrentRisk = count !== null && count > 0;
  const hasCanceledHistory = canceledCount !== null && canceledCount > 0;
  const tone = hasCurrentRisk ? TONE.danger : hasCanceledHistory ? TONE.caution : TONE.safe;
  const Icon = hasCurrentRisk ? AlertTriangle : CheckCircle2;

  return (
    <div style={{ ...cardStyle, display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Icon size={16} color={tone.fg} />
        <span style={{ fontSize: 14, fontWeight: 900, color: COLORS.textMain }}>{title}</span>
        {count !== null ? <Badge tone={tone}>현재 {count}건</Badge> : null}
        {hasCanceledHistory ? <Badge tone={TONE.caution}>말소 {canceledCount}건</Badge> : null}
      </div>

      {activeItems.length > 0 ? (
        <div style={{ display: 'grid', gap: 8 }}>
          <h4 style={{ ...subTitleStyle, margin: 0 }}>현재 유효 내역</h4>
          <RecordList items={activeItems} />
        </div>
      ) : null}

      {canceledItems.length > 0 ? (
        <div style={{ display: 'grid', gap: 8 }}>
          <h4 style={{ ...subTitleStyle, margin: 0 }}>말소 이력</h4>
          <RecordList items={canceledItems} />
        </div>
      ) : null}

      {description ? (
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7, color: COLORS.textSub }}>
          {description}
        </p>
      ) : null}
    </div>
  );
}

function DisputeSection({ record }: { record: RawRecord | null }) {
  if (!record || !hasMeaningfulValue(record)) return null;

  return (
    <section style={sectionStyle}>
      <h2 style={sectionTitleStyle}>
        <ShieldAlert size={18} color={COLORS.primary} /> 보증금 관련 분쟁 이력
      </h2>
      <div style={{ display: 'grid', gap: 10 }}>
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
  keys,
}: {
  title: string;
  payload: RawRecord | null;
  keys: string[];
}) {
  if (!payload || !hasMeaningfulValue(payload)) return null;

  const entries = keys
    .map((key) => [key, getRecord(payload, key)] as const)
    .filter((entry): entry is readonly [string, RawRecord] => Boolean(entry[1]));

  if (entries.length === 0) return null;

  return (
    <div>
      <h3 style={subTitleStyle}>{title}</h3>
      <div style={{ display: 'grid', gap: 10 }}>
        {entries.map(([key, item]) => (
          <ReportItem key={key} title={key} payload={item} />
        ))}
      </div>
    </div>
  );
}

function HouseInfoSection({ record }: { record: RawRecord | null }) {
  if (!record || !hasMeaningfulValue(record)) return null;

  const ownershipIssues = getRecord(record, '소유권침해내역');
  const rights = getRecord(record, '소유권외권리사항');
  const auction = getRecord(record, '경매공매내역');

  return (
    <section style={sectionStyle}>
      <h2 style={sectionTitleStyle}>
        <FileWarning size={18} color={COLORS.primary} /> 집 정보
      </h2>
      <div style={{ display: 'grid', gap: 18 }}>
        <HouseInfoGroup title="소유권 침해 내역" payload={ownershipIssues} keys={OWNERSHIP_ISSUE_KEYS} />
        <HouseInfoGroup title="소유권 외 권리사항" payload={rights} keys={RIGHT_ISSUE_KEYS} />
        {auction ? (
          <div>
            <h3 style={subTitleStyle}>경매·공매 내역</h3>
            <ReportItem title="경매공매내역" payload={auction} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

export default function RegistryReport({ report }: { report: LlmReportData }) {
  const output = (report.output_report ?? {}) as RawRecord;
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
        title="물건 정보"
        icon={<Building2 size={18} color={COLORS.primary} />}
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
