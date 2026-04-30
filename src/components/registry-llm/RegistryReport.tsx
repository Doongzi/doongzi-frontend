import { type CSSProperties, type ReactNode } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Coins,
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

const isRecord = (v: unknown): v is RawRecord =>
  Boolean(v) && typeof v === 'object' && !Array.isArray(v);

const asString = (v: unknown): string | null => {
  if (v === null || v === undefined) return null;
  if (v === '' || v === '-') return null;
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return null;
};

const asNumber = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const cleaned = v.replace(/[, ]/g, '');
    if (cleaned === '' || cleaned === '-') return null;
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : null;
  }
  return null;
};

const formatKrw = (v: unknown): string | null => {
  const num = asNumber(v);
  if (num === null) return null;
  return `${num.toLocaleString('ko-KR')}원`;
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
  정보: { tone: TONE.info, label: '정보' },
  확인필요: { tone: TONE.info, label: '확인 필요' },
};

const CONTRACT_VERDICT: Record<string, { tone: Tone; label: string }> = {
  계약가능: { tone: TONE.safe, label: '계약 가능' },
  '주의 후 계약': { tone: TONE.caution, label: '주의 후 계약' },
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
  margin: '0 0 8px',
  fontSize: 13,
  fontWeight: 800,
  color: COLORS.textMain,
  letterSpacing: 0.2,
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
        letterSpacing: 0.2,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div style={{ display: 'grid', gap: 4 }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: COLORS.textSub, letterSpacing: 0.2 }}>
        {label}
      </span>
      <span style={{ fontSize: 14, color: COLORS.textMain, fontWeight: 600 }}>{value}</span>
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

// ───── 사용자안내 ─────
function SummarySection({ summary }: { summary: RawRecord }) {
  const oneLine = asString(summary['한줄요약']);
  const verdictRaw = asString(summary['계약판단']);
  const description = asString(summary['설명']);
  const cautions = Array.isArray(summary['주의사항']) ? summary['주의사항'] : [];
  const checkItems = Array.isArray(summary['체크리스트']) ? summary['체크리스트'] : [];

  const verdictKey = verdictRaw?.replace(/\s+/g, '') ?? '';
  const verdict = CONTRACT_VERDICT[verdictKey] ?? (verdictRaw ? CONTRACT_VERDICT[verdictRaw] : null);

  if (!oneLine && !verdict && !description && cautions.length === 0 && checkItems.length === 0) {
    return null;
  }

  return (
    <section style={sectionStyle}>
      {oneLine || verdict ? (
        <div
          style={{
            position: 'relative',
            backgroundColor: verdict ? verdict.tone.bg : COLORS.mutedBg,
            borderRadius: RADII.md,
            padding: '22px 24px 24px 28px',
            marginBottom: description ? 18 : 14,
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
          {verdict ? (
            <div style={{ marginBottom: oneLine ? 14 : 0 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: verdict.tone.fg,
                  color: COLORS.white,
                  padding: '10px 22px',
                  borderRadius: RADII.pill,
                  fontSize: 15,
                  fontWeight: 900,
                  letterSpacing: 0.6,
                  boxShadow: SHADOWS.subtle,
                }}
              >
                {verdict.label}
              </span>
            </div>
          ) : null}
          {oneLine ? (
            <p
              style={{
                margin: 0,
                fontSize: 22,
                fontWeight: 900,
                lineHeight: 1.45,
                color: COLORS.textMain,
                letterSpacing: -0.2,
              }}
            >
              {oneLine}
            </p>
          ) : null}
        </div>
      ) : null}

      {description ? (
        <p
          style={{
            margin: '0 0 18px',
            fontSize: 14,
            lineHeight: 1.75,
            color: COLORS.textMain,
            whiteSpace: 'pre-wrap',
          }}
        >
          {description}
        </p>
      ) : null}

      {cautions.length > 0 ? (
        <div style={{ marginBottom: checkItems.length > 0 ? 16 : 0 }}>
          <h3 style={subTitleStyle}>주의사항</h3>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
            {cautions.map((item, idx) => {
              if (!isRecord(item)) return null;
              const level = asString(item['위험등급']);
              const meta = level ? RISK_LEVEL[level] : null;
              return (
                <li key={idx} style={cardStyle}>
                  <div
                    style={{
                      display: 'flex',
                      gap: 10,
                      alignItems: 'center',
                      marginBottom: 6,
                      flexWrap: 'wrap',
                    }}
                  >
                    {asString(item['분류']) ? (
                      <span style={{ fontSize: 13, fontWeight: 800, color: COLORS.textMain }}>
                        {asString(item['분류'])}
                      </span>
                    ) : null}
                    {meta ? <Badge tone={meta.tone}>{meta.label}</Badge> : null}
                  </div>
                  {asString(item['내용']) ? (
                    <p
                      style={{
                        margin: 0,
                        fontSize: 13,
                        lineHeight: 1.7,
                        color: COLORS.textMain,
                      }}
                    >
                      {asString(item['내용'])}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {checkItems.length > 0 ? (
        <div>
          <h3 style={subTitleStyle}>체크리스트</h3>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
            {checkItems.map((item, idx) => {
              if (!isRecord(item)) return null;
              const status = asString(item['상태']);
              const meta = status ? RISK_LEVEL[status] : null;
              return (
                <li key={idx} style={cardStyle}>
                  <div
                    style={{
                      display: 'flex',
                      gap: 10,
                      alignItems: 'center',
                      marginBottom: 6,
                      flexWrap: 'wrap',
                    }}
                  >
                    {asString(item['항목']) ? (
                      <span style={{ fontSize: 13, fontWeight: 800, color: COLORS.textMain }}>
                        {asString(item['항목'])}
                      </span>
                    ) : null}
                    {meta ? <Badge tone={meta.tone}>{meta.label}</Badge> : null}
                  </div>
                  {asString(item['상세']) ? (
                    <p
                      style={{
                        margin: 0,
                        fontSize: 13,
                        lineHeight: 1.7,
                        color: COLORS.textMain,
                      }}
                    >
                      {asString(item['상세'])}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

// ───── 위험도 ─────
function RiskSection({ payload }: { payload: RawRecord }) {
  const level = asString(payload['위험등급']);
  const score = asNumber(payload['위험점수']);
  const items = isRecord(payload['위험항목']) ? payload['위험항목'] : null;
  const meta = level ? RISK_LEVEL[level] : null;

  if (!meta && score === null && !items) return null;

  return (
    <section style={sectionStyle}>
      <h2 style={sectionTitleStyle}>
        <ShieldAlert size={18} color={COLORS.primary} /> 위험도
      </h2>

      <div
        style={{
          display: 'flex',
          gap: 12,
          alignItems: 'center',
          flexWrap: 'wrap',
          marginBottom: items ? 14 : 0,
        }}
      >
        {meta ? <Badge tone={meta.tone}>{meta.label}</Badge> : null}
        {score !== null ? (
          <span style={{ fontSize: 13, color: COLORS.textSub }}>
            위험점수{' '}
            <strong style={{ color: COLORS.textMain, fontSize: 14 }}>{score}</strong>
          </span>
        ) : null}
      </div>

      {items ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: 8,
          }}
        >
          {Object.entries(items).map(([key, val]) => {
            const flagged = val === true;
            return (
              <div
                key={key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 12px',
                  borderRadius: RADII.md,
                  backgroundColor: flagged ? COLORS.errorBg : COLORS.bg,
                  border: `1px solid ${flagged ? COLORS.error : COLORS.border}`,
                  fontSize: 13,
                }}
              >
                {flagged ? (
                  <AlertTriangle size={14} color={COLORS.error} />
                ) : (
                  <CheckCircle2 size={14} color={COLORS.textSub} />
                )}
                <span
                  style={{
                    color: flagged ? COLORS.errorText : COLORS.textSub,
                    fontWeight: flagged ? 800 : 500,
                  }}
                >
                  {key}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}

// ───── 소유권현황 ─────
function OwnershipSection({ payload }: { payload: RawRecord }) {
  const current = isRecord(payload['현재소유자']) ? payload['현재소유자'] : null;
  const trust = isRecord(payload['신탁등기']) ? payload['신탁등기'] : null;
  const provisional = isRecord(payload['가등기']) ? payload['가등기'] : null;
  const repurchase = payload['환매특약'];
  const coOwners = current && Array.isArray(current['공유자목록']) ? current['공유자목록'] : [];

  if (!current && !trust && !provisional && repurchase === undefined) return null;

  const trustActive = trust?.['신탁여부'] === true;
  const provisionalActive =
    provisional?.['담보가등기'] === true || provisional?.['소유권이전청구권가등기'] === true;
  const repurchaseActive = repurchase === true;

  return (
    <section style={sectionStyle}>
      <h2 style={sectionTitleStyle}>
        <UserCircle2 size={18} color={COLORS.primary} /> 소유권 현황
      </h2>

      {current ? (
        <div style={{ ...gridStyle(180), marginBottom: 14 }}>
          {asString(current['소유자명']) ? (
            <Field label="소유자명" value={asString(current['소유자명'])} />
          ) : null}
          {asString(current['소유형태']) ? (
            <Field label="소유형태" value={asString(current['소유형태'])} />
          ) : null}
          {asString(current['취득원인']) ? (
            <Field label="취득원인" value={asString(current['취득원인'])} />
          ) : null}
          {asString(current['취득일자']) ? (
            <Field label="취득일자" value={asString(current['취득일자'])} />
          ) : null}
          {asNumber(current['소유자수']) !== null ? (
            <Field label="소유자 수" value={`${asNumber(current['소유자수'])}명`} />
          ) : null}
        </div>
      ) : null}

      {coOwners.length > 0 ? (
        <div style={{ marginBottom: 14 }}>
          <h3 style={subTitleStyle}>공유자 목록</h3>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 6 }}>
            {coOwners.map((owner, idx) => {
              if (!isRecord(owner)) return null;
              return (
                <li
                  key={idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 12px',
                    backgroundColor: COLORS.bg,
                    borderRadius: RADII.sm,
                    border: `1px solid ${COLORS.border}`,
                    fontSize: 13,
                  }}
                >
                  <span style={{ fontWeight: 700, color: COLORS.textMain }}>
                    {asString(owner['소유자명']) ?? '-'}
                  </span>
                  <span style={{ color: COLORS.textSub, fontWeight: 700 }}>
                    {asString(owner['지분']) ?? '-'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <div style={gridStyle(160)}>
        {trust ? (
          <Field
            label="신탁등기"
            value={
              <Badge tone={trustActive ? TONE.danger : TONE.neutral}>
                {trustActive ? '있음' : '없음'}
              </Badge>
            }
          />
        ) : null}
        {provisional ? (
          <Field
            label="가등기"
            value={
              <Badge tone={provisionalActive ? TONE.danger : TONE.neutral}>
                {provisionalActive ? '있음' : '없음'}
              </Badge>
            }
          />
        ) : null}
        {repurchase !== undefined ? (
          <Field
            label="환매특약"
            value={
              <Badge tone={repurchaseActive ? TONE.danger : TONE.neutral}>
                {repurchaseActive ? '있음' : '없음'}
              </Badge>
            }
          />
        ) : null}
      </div>
    </section>
  );
}

// ───── 권리부담 ─────
const BURDEN_SECTIONS: { key: string; label: string }[] = [
  { key: '근저당목록', label: '근저당' },
  { key: '전세권목록', label: '전세권' },
  { key: '가압류목록', label: '가압류' },
  { key: '가처분목록', label: '가처분' },
  { key: '경매목록', label: '경매' },
  { key: '압류목록', label: '압류' },
  { key: '임차권등기목록', label: '임차권등기' },
  { key: '지상권목록', label: '지상권' },
  { key: '전세권위저당권목록', label: '전세권부저당권' },
];

const KRW_KEYS = new Set(['채권최고액', '청구금액', '보증금', '전세금']);

function BurdensSection({ payload }: { payload: RawRecord }) {
  const visible = BURDEN_SECTIONS.map(({ key, label }) => ({
    key,
    label,
    items: Array.isArray(payload[key]) ? (payload[key] as unknown[]) : [],
  })).filter(({ items }) => items.length > 0);

  const auctionPublic = payload['공매공고여부'];

  if (visible.length === 0 && auctionPublic !== true) return null;

  return (
    <section style={sectionStyle}>
      <h2 style={sectionTitleStyle}>
        <FileWarning size={18} color={COLORS.primary} /> 권리부담
      </h2>

      <div style={{ display: 'grid', gap: 16 }}>
        {visible.map(({ key, label, items }) => (
          <div key={key}>
            <h3 style={subTitleStyle}>
              {label}{' '}
              <span style={{ color: COLORS.textSub, fontWeight: 600, fontSize: 12 }}>
                ({items.length}건)
              </span>
            </h3>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
              {items.map((item, idx) => {
                if (!isRecord(item)) return null;
                const desc = asString(item['설명']);
                return (
                  <li key={idx} style={{ ...cardStyle, display: 'grid', gap: 8 }}>
                    <div style={gridStyle(140)}>
                      {Object.entries(item)
                        .filter(([k]) => k !== '설명')
                        .map(([k, v]) => {
                          const isKrw =
                            KRW_KEYS.has(k) ||
                            k.endsWith('금액') ||
                            k.endsWith('보증금') ||
                            k.endsWith('전세금');
                          const display = isKrw
                            ? formatKrw(v) ?? asString(v)
                            : asString(v);
                          if (!display) return null;
                          return <Field key={k} label={k} value={display} />;
                        })}
                    </div>
                    {desc ? (
                      <p
                        style={{
                          margin: 0,
                          fontSize: 13,
                          lineHeight: 1.7,
                          color: COLORS.textSub,
                        }}
                      >
                        {desc}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {auctionPublic === true ? <Badge tone={TONE.danger}>공매공고 있음</Badge> : null}
      </div>
    </section>
  );
}

// ───── 재무위험 ─────
function FinancialSection({ payload }: { payload: RawRecord }) {
  const total = asNumber(payload['선순위채권추정총합계']);
  const mortgageSum = asNumber(payload['선순위근저당합계']);
  const jeonseSum = asNumber(payload['선순위전세권합계']);
  const leaseSum = asNumber(payload['선순위임차권보증금합계']);
  const items = isRecord(payload['항목별내역']) ? payload['항목별내역'] : null;
  const desc = asString(payload['재무위험설명']);

  if (
    total === null &&
    mortgageSum === null &&
    jeonseSum === null &&
    leaseSum === null &&
    !items &&
    !desc
  ) {
    return null;
  }

  return (
    <section style={sectionStyle}>
      <h2 style={sectionTitleStyle}>
        <Coins size={18} color={COLORS.primary} /> 재무위험
      </h2>

      {total !== null ? (
        <div
          style={{
            backgroundColor: COLORS.mutedBg,
            border: `1px solid ${COLORS.border}`,
            borderRadius: RADII.md,
            padding: '14px 18px',
            marginBottom: 14,
          }}
        >
          <span
            style={{
              fontSize: 12,
              fontWeight: 800,
              color: COLORS.textSub,
              letterSpacing: 0.4,
            }}
          >
            선순위 채권 추정 총합계
          </span>
          <div
            style={{
              marginTop: 4,
              fontSize: 26,
              fontWeight: 900,
              color: COLORS.primaryDark,
            }}
          >
            {formatKrw(total)}
          </div>
        </div>
      ) : null}

      <div style={{ ...gridStyle(180), marginBottom: desc ? 14 : 0 }}>
        {mortgageSum !== null ? (
          <Field label="근저당 합계" value={formatKrw(mortgageSum)} />
        ) : null}
        {jeonseSum !== null ? (
          <Field label="전세권 합계" value={formatKrw(jeonseSum)} />
        ) : null}
        {leaseSum !== null ? (
          <Field label="임차권 보증금 합계" value={formatKrw(leaseSum)} />
        ) : null}
        {items
          ? Object.entries(items).map(([k, v]) => {
              const display = asString(v);
              if (!display) return null;
              return <Field key={k} label={k} value={display} />;
            })
          : null}
      </div>

      {desc ? (
        <p
          style={{
            margin: 0,
            fontSize: 13,
            lineHeight: 1.75,
            color: COLORS.textMain,
            whiteSpace: 'pre-wrap',
          }}
        >
          {desc}
        </p>
      ) : null}
    </section>
  );
}

// ───── 물건정보 (접힘) ─────
function PropertySection({ payload }: { payload: RawRecord }) {
  const building = isRecord(payload['건물']) ? payload['건물'] : null;
  const land = isRecord(payload['토지']) ? payload['토지'] : null;
  const address = isRecord(payload['주소']) ? payload['주소'] : null;

  if (!building && !land && !address) return null;

  return (
    <section style={sectionStyle}>
      <details>
        <summary
          style={{
            ...sectionTitleStyle,
            margin: 0,
            cursor: 'pointer',
            listStyle: 'none',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Building2 size={18} color={COLORS.primary} /> 물건정보
          </span>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: COLORS.textSub,
            }}
          >
            펼치기/접기
          </span>
        </summary>
        <div style={{ marginTop: 14, display: 'grid', gap: 16 }}>
          {address ? (
            <div>
              <h3 style={subTitleStyle}>주소</h3>
              <div style={{ display: 'grid', gap: 8 }}>
                {Object.entries(address).map(([k, v]) => {
                  const display = asString(v);
                  if (!display) return null;
                  return <Field key={k} label={k} value={display} />;
                })}
              </div>
            </div>
          ) : null}
          {building ? (
            <div>
              <h3 style={subTitleStyle}>건물</h3>
              <div style={gridStyle(180)}>
                {Object.entries(building).map(([k, v]) => {
                  const display = asString(v);
                  if (!display) return null;
                  const label = k.replace(/_/g, ' ');
                  return <Field key={k} label={label} value={display} />;
                })}
              </div>
            </div>
          ) : null}
          {land ? (
            <div>
              <h3 style={subTitleStyle}>토지</h3>
              <div style={gridStyle(180)}>
                {Object.entries(land).map(([k, v]) => {
                  const display = asString(v);
                  if (!display) return null;
                  const label = k.replace(/_/g, ' ');
                  return <Field key={k} label={label} value={display} />;
                })}
              </div>
            </div>
          ) : null}
        </div>
      </details>
    </section>
  );
}

// ───── 일반건물 → 토지 별도 안내 ─────
function LandSeparateNotice({ payload }: { payload: RawRecord }) {
  const land = isRecord(payload['토지']) ? payload['토지'] : null;
  if (!land) return null;
  const flag = land['별도등기여부'];
  const note =
    asString(land['별도등기안내']) ?? asString(land['별도등기비고']);
  if (flag !== true && !note) return null;
  return (
    <InlineFeedback
      kind="info"
      icon
      message={
        note ??
        '토지 등기부에 별도등기가 있을 수 있어요. 토지 등기부도 함께 확인해 주세요.'
      }
      size="lg"
    />
  );
}

export default function RegistryReport({ report }: { report: LlmReportData }) {
  const output = (report.output_report ?? {}) as RawRecord;
  const summary = (report.summary ?? {}) as RawRecord;

  const ledgerType = asString(output['등기부유형']);
  const isUndetermined = ledgerType === '미확정';
  const undeterminedReason = asString(output['유형판별실패사유']);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {isUndetermined ? (
        <InlineFeedback
          kind="error"
          icon
          message={
            undeterminedReason
              ? `등기부 유형을 자동으로 판별하지 못했어요. 사유: ${undeterminedReason}`
              : '등기부 유형을 자동으로 판별하지 못해 일부 항목이 누락될 수 있어요.'
          }
          size="lg"
        />
      ) : null}

      <SummarySection summary={summary} />

      {!isUndetermined ? (
        <>
          <RiskSection payload={output} />
          <OwnershipSection payload={output} />
          <BurdensSection payload={output} />
          <FinancialSection payload={output} />
          {ledgerType === '일반건물' ? <LandSeparateNotice payload={output} /> : null}
          <PropertySection payload={output} />
        </>
      ) : null}

      <InlineFeedback
        kind="info"
        icon
        message="본 분석은 OCR 결과를 구조화한 참고용 정보이며 법률 자문이 아닙니다. 최종 계약 전 공인중개사·법률 전문가·관련 기관을 통해 원문 서류와 권리관계를 직접 확인해 주세요."
        size="lg"
      />
    </div>
  );
}
