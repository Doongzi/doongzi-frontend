import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  FileSearch,
  ListChecks,
  MapPin,
  Play,
  RefreshCw,
  ShieldAlert,
  UserRound,
} from 'lucide-react';
import {
  analysisAPI,
  pollLedgerReadinessUntilSettled,
} from '../api/analysis';
import { nestsAPI } from '../api/nests';
import InlineFeedback, { type FeedbackKind } from '../components/common/InlineFeedback';
import Navigation from '../components/common/Navigation';
import { useNest } from '../context/NestContext';
import { nestChecklistPath } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_RADII, WARM_THEME_SHADOWS } from '../styles/theme';
import type {
  LedgerAnalysisReadinessData,
  LedgerReportOutput,
  LedgerRiskSeverity,
  LlmReportData,
} from '../types/analysis';
import type { NestSummary } from '../types/profile';

const COLORS = WARM_THEME_COLORS;
const RADII = WARM_THEME_RADII;
const SHADOWS = WARM_THEME_SHADOWS;
const LEDGER_PARSE_POLL_INTERVAL_MS = 5_000;
const LEDGER_PARSE_POLL_MAX_ATTEMPTS = 36;

type FeedbackState = {
  kind: FeedbackKind;
  message: ReactNode;
};

type AnalysisRunOptions = {
  skipLatestReportCheck?: boolean;
  infoMessage?: string;
  successMessage?: string;
};

type PagePhase =
  | 'loading'
  | 'idle'
  | 'waitingParse'
  | 'analyzing'
  | 'success'
  | 'error';

type JsonRecord = Record<string, unknown>;

type InfoItem = {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: LedgerRiskSeverity;
};

const pageStyle: CSSProperties = {
  minHeight: '100vh',
  backgroundColor: COLORS.bg,
  color: COLORS.textMain,
};

const mainStyle: CSSProperties = {
  width: 'min(1040px, calc(100% - 40px))',
  margin: '0 auto',
  padding: '32px 0 64px',
};

const panelStyle: CSSProperties = {
  backgroundColor: COLORS.card,
  border: `1px solid ${COLORS.border}`,
  borderRadius: RADII.lg,
  boxShadow: SHADOWS.card,
};

const buttonBaseStyle: CSSProperties = {
  minHeight: 42,
  borderRadius: 8,
  border: 'none',
  padding: '0 16px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  fontSize: 14,
  fontWeight: 700,
  cursor: 'pointer',
};

const sectionTitleStyle: CSSProperties = {
  margin: 0,
  fontSize: 20,
  letterSpacing: 0,
};

const sectionDescriptionStyle: CSSProperties = {
  margin: '4px 0 0',
  color: COLORS.textSub,
  fontSize: 13,
  lineHeight: 1.55,
};

const sectionHeaderRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: 14,
  marginBottom: 16,
};

const sectionHeadingWithIconStyle: CSSProperties = {
  display: 'flex',
  gap: 10,
  alignItems: 'center',
};

const infoGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
  gap: 12,
};

const sectionStackStyle: CSSProperties = {
  display: 'grid',
  gap: 16,
};

const fieldCardStyle: CSSProperties = {
  border: `1px solid ${COLORS.border}`,
  borderRadius: 8,
  padding: 16,
  minHeight: 78,
  display: 'grid',
  alignContent: 'start',
  gap: 7,
  backgroundColor: COLORS.card,
};

const detailRowGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
  gap: '12px 20px',
};

const detailCellStyle: CSSProperties = {
  display: 'grid',
  gap: 5,
  minWidth: 0,
};

const mutedPillStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '4px 9px',
  borderRadius: 999,
  backgroundColor: COLORS.cardSoft,
  color: COLORS.textMain,
  fontSize: 12,
  fontWeight: 800,
  lineHeight: 1.2,
};

const tooltipStyle: CSSProperties = {
  position: 'absolute',
  left: 0,
  bottom: 'calc(100% + 8px)',
  zIndex: 20,
  width: 'min(420px, calc(100vw - 64px))',
  padding: '14px 16px',
  borderRadius: RADII.md,
  border: `1px solid ${COLORS.border}`,
  backgroundColor: COLORS.card,
  boxShadow: SHADOWS.card,
  color: COLORS.textMain,
  fontSize: 15,
  fontWeight: 700,
  lineHeight: 1.7,
  pointerEvents: 'none',
};

const severityTone: Record<LedgerRiskSeverity, { label: string; color: string; bg: string }> = {
  SAFE: { label: '안전', color: '#256d3d', bg: '#e9f7ee' },
  CAUTION: { label: '주의', color: '#8a5a00', bg: '#fff3cf' },
  DANGER: { label: '위험', color: '#b42318', bg: '#fee4df' },
  UNKNOWN: { label: '확인필요', color: COLORS.textSub, bg: '#f1f3f5' },
};

const asLedgerSeverity = (value: unknown): LedgerRiskSeverity | null => {
  if (value === 'INFO') {
    return 'SAFE';
  }
  if (value === 'SAFE' || value === 'CAUTION' || value === 'DANGER' || value === 'UNKNOWN') {
    return value;
  }
  return null;
};

const isLedgerReportOutput = (value: unknown): value is LedgerReportOutput => {
  if (!value || typeof value !== 'object') return false;
  const output = value as Partial<LedgerReportOutput>;
  return Boolean(
    output.document_info &&
      output.summary &&
      Array.isArray(output.risks) &&
      output.evidence &&
      Array.isArray(output.evidence.evidence_snippets),
  );
};

const isRecord = (value: unknown): value is JsonRecord =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const asText = (value: unknown): string | null => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed || null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return null;
};

const asNumber = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value.replaceAll(',', ''));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const getRecord = (record: JsonRecord | undefined, key: string): JsonRecord | null => {
  const value = record?.[key];
  return isRecord(value) ? value : null;
};

const getList = (record: JsonRecord | undefined, key: string): JsonRecord[] => {
  const value = record?.[key];
  return Array.isArray(value) ? value.filter(isRecord) : [];
};

const getText = (record: JsonRecord | undefined | null, key: string): string | null =>
  record ? asText(record[key]) : null;

const formatLedgerType = (value: unknown) => {
  const type = asText(value);
  switch (type) {
    case 'EXCLUSIVE':
      return '전유부';
    case 'TITLE':
      return '표제부';
    case 'GENERAL':
      return '일반건축물';
    case 'MULTI_FAMILY':
      return '다가구';
    case 'SUMMARY_TITLE':
      return '총괄표제부';
    case 'DORMITORY':
      return '임대형기숙사';
    default:
      return type ?? '확인 필요';
  }
};

const formatArea = (value: unknown) => {
  const number = asNumber(value);
  return number === null ? null : `${number.toLocaleString('ko-KR')}㎡`;
};

const visibleValue = (value: ReactNode) =>
  value === null || value === undefined || value === '' ? '확인 필요' : value;

const normalizeDigits = (value: string | null) => value?.replace(/\D/g, '') ?? null;

const compactText = (value: string) => value.replace(/[\s,.()]+/g, '');

const isChangeHeaderText = (value: string | null) => {
  if (!value) return true;
  const compact = compactText(value);
  return [
    '성명명칭변동일자',
    '변동원인',
    '변동사항',
    '변동일변동내용및원인',
    '변동일변동내용민원인',
    '변동내용및원인',
  ].some((header) => compact === header || compact.includes(header));
};

const getMeaningfulChanges = (facts: JsonRecord) =>
  getList(facts, 'changes').filter((change) => {
    const changedAt = getText(change, 'changed_at');
    const content = getText(change, 'content') ?? getText(change, 'raw');
    return Boolean(changedAt && content && !isChangeHeaderText(content));
  });

const formatViolationStatus = (risk: LedgerReportOutput['risks'][number] | undefined) => {
  if (!risk) return '확인 필요';
  if (risk.severity === 'SAFE') return '위반 없음';
  if (risk.severity === 'DANGER') return '위반 의심';
  return '확인 필요';
};

function StatusBadge({ severity }: { severity: LedgerRiskSeverity }) {
  const tone = severityTone[severity];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px 10px',
        borderRadius: 999,
        backgroundColor: tone.bg,
        color: tone.color,
        fontSize: 12,
        fontWeight: 800,
        whiteSpace: 'nowrap',
      }}
    >
      {tone.label}
    </span>
  );
}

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
    <div style={sectionHeaderRowStyle}>
      <div>
        <div style={sectionHeadingWithIconStyle}>
          {icon}
          <h2 style={sectionTitleStyle}>{title}</h2>
        </div>
        {description ? (
          <p style={sectionDescriptionStyle}>{description}</p>
        ) : null}
      </div>
      {meta}
    </div>
  );
}

function InfoCard({ item }: { item: InfoItem }) {
  const tooltipId = useId();
  const [showTooltip, setShowTooltip] = useState(false);
  const severity = asLedgerSeverity(item.tone);
  const tone = severity ? severityTone[severity] : null;
  const isAttentionTone = severity === 'CAUTION' || severity === 'DANGER';
  const hasHint = Boolean(item.hint);
  return (
    <div
      style={{ position: 'relative', minWidth: 0 }}
      onMouseEnter={() => setShowTooltip(hasHint)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div
        role="group"
        tabIndex={hasHint ? 0 : undefined}
        aria-describedby={showTooltip && item.hint ? tooltipId : undefined}
        onFocus={() => setShowTooltip(hasHint)}
        onBlur={() => setShowTooltip(false)}
        style={{
          ...fieldCardStyle,
          borderColor: isAttentionTone && tone ? tone.color : COLORS.border,
          borderLeft: isAttentionTone && tone ? `3px solid ${tone.color}` : `1px solid ${COLORS.border}`,
          backgroundColor: COLORS.card,
          cursor: hasHint ? 'help' : 'default',
          outline: 'none',
          minHeight: 76,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ color: COLORS.textSub, fontSize: 13, fontWeight: 700 }}>
            {item.label}
          </span>
          {isAttentionTone && severity ? <StatusBadge severity={severity} /> : null}
        </div>
        <strong style={{ fontSize: 17, lineHeight: 1.42, wordBreak: 'keep-all' }}>
          {visibleValue(item.value)}
        </strong>
      </div>
      {showTooltip && item.hint ? (
        <div id={tooltipId} role="tooltip" style={tooltipStyle}>
          {item.hint}
        </div>
      ) : null}
    </div>
  );
}

function DetailCell({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div style={detailCellStyle}>
      <span style={{ color: COLORS.textSub, fontSize: 13, fontWeight: 700 }}>
        {label}
      </span>
      <strong style={{ fontSize: 16, lineHeight: 1.55, wordBreak: 'keep-all' }}>
        {visibleValue(value)}
      </strong>
    </div>
  );
}

const readinessMessage = (readiness: LedgerAnalysisReadinessData | null) => {
  if (!readiness) return '건축물대장 분석 준비 상태를 확인하고 있어요.';
  switch (readiness.reason) {
    case 'NO_FILE':
      return '분석할 건축물대장 PDF가 없습니다. 먼저 발급하거나 직접 업로드해 주세요.';
    case 'PARSE_PENDING':
      return '건축물대장 PDF를 분석 가능한 형태로 변환하고 있어요. 분석 시작을 누르면 준비가 끝나는 대로 이어갈게요.';
    case 'PARSE_FAILED':
      return '건축물대장 PDF에서 분석 정보를 추출하지 못했어요. 재발급 또는 재업로드가 필요합니다.';
    case 'NO_PARSED_TEXT':
      return '건축물대장 파일은 있지만 아직 분석 가능한 추출 결과가 없습니다.';
    case 'READY':
      return '건축물대장 분석을 시작할 수 있습니다.';
    default:
      return '건축물대장 분석 준비 상태를 확인하고 있어요.';
  }
};

function SummaryPanel({
  summary,
  commentary,
}: {
  summary: LedgerReportOutput['summary'];
  commentary?: LedgerReportOutput['ai_commentary'];
}) {
  const tone = severityTone[summary.status];
  const headline = commentary?.headline ?? summary.title;
  const description = commentary?.summary ?? summary.message;
  return (
    <section
      style={{
        ...panelStyle,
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
          backgroundColor: tone.color,
        }}
      />
      <div style={{ display: 'grid', gap: 18 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <StatusBadge severity={summary.status} />
          </div>
        </div>

        <div style={{ display: 'grid', gap: 12, maxWidth: 1180 }}>
          <h2 style={{ margin: 0, fontSize: 28, fontWeight: 900, letterSpacing: 0, lineHeight: 1.35 }}>
            {headline}
          </h2>
          <p style={{ margin: 0, color: COLORS.textMain, fontSize: 16, lineHeight: 1.85 }}>
            {description}
          </p>
        </div>
      </div>
    </section>
  );
}

function DocumentInfoSection({ output }: { output: LedgerReportOutput }) {
  const facts = output.facts;
  const identity = getRecord(facts, 'identity');
  const unit = getRecord(facts, 'unit');
  const title = getRecord(facts, 'title');
  const owners = getList(facts, 'owners');
  const changes = getMeaningfulChanges(facts);

  const requestedDetail = getText(unit, 'requested_detail');
  const ledgerHo = getText(unit, 'ho') ?? getText(identity, 'unit_name');
  const requestedHoDigits = normalizeDigits(requestedDetail);
  const ledgerHoDigits = normalizeDigits(ledgerHo);
  const mainUse = getText(unit, 'main_use') ?? getText(title, 'main_use');
  const structure = getText(unit, 'structure') ?? getText(title, 'structure');
  const violationRisk = output.risks.find((risk) => risk.code === 'ACTIVE_VIOLATION');
  const useRisk = output.risks.find((risk) => risk.code === 'NON_RESIDENTIAL_USE');

  const comparisonItems: InfoItem[] = [
    {
      label: '대장 종류',
      value: formatLedgerType(
        output.document_info.detected_ledger_type ?? output.document_info.ledger_type,
      ),
      hint: '계약하려는 호실 정보가 있는 전유부인지 확인합니다.',
      tone: output.document_info.detected_ledger_type === 'EXCLUSIVE' ? 'SAFE' : 'CAUTION',
    },
    {
      label: '계약 상세주소',
      value: requestedDetail,
      hint: '둥지에 등록한 계약 대상 상세주소입니다. 대장 호명칭과 함께 비교하세요.',
    },
    {
      label: '대장 호명칭',
      value: ledgerHo,
      hint: '건축물대장에 적힌 호수입니다. 계약서와 같은 호수인지 확인합니다.',
      tone:
        requestedHoDigits && ledgerHoDigits && requestedHoDigits !== ledgerHoDigits
          ? 'DANGER'
          : undefined,
    },
    {
      label: '용도',
      value: mainUse,
      hint: '대장상 용도가 계약 목적과 맞는지 확인합니다.',
      tone:
        useRisk?.severity === 'DANGER' || useRisk?.severity === 'CAUTION'
          ? useRisk.severity
          : undefined,
    },
  ];

  const detailItems: InfoItem[] = [
    { label: '층', value: getText(unit, 'floor') },
    { label: '구조', value: structure },
    { label: '전유면적', value: formatArea(unit?.exclusive_area_m2) },
    { label: '소유자 수', value: `${owners.length}명` },
    { label: '변동 이력', value: `${changes.length}건` },
    {
      label: '위반건축물',
      value: formatViolationStatus(violationRisk),
      tone: violationRisk?.severity,
    },
  ];

  return (
    <>
      <section style={{ ...panelStyle, padding: 28 }}>
        <SectionHeader
          icon={<MapPin size={19} color={COLORS.primary} />}
          title="계약 대상 비교"
          description="내가 계약하려는 주소·호수와 건축물대장에 적힌 정보를 나란히 확인합니다."
        />
        <div style={infoGridStyle}>
          {comparisonItems.map((item) => (
            <InfoCard key={item.label} item={item} />
          ))}
        </div>
      </section>

      <section style={{ ...panelStyle, padding: 28 }}>
        <SectionHeader
          icon={<Building2 size={19} color={COLORS.primary} />}
          title="건물 주요 정보"
          description="전유부 면적, 층, 구조처럼 계약서와 맞춰봐야 하는 항목입니다."
        />
        <div style={infoGridStyle}>
          {detailItems.map((item) => (
            <InfoCard key={item.label} item={item} />
          ))}
        </div>
      </section>
    </>
  );
}

function OwnershipSection({ output }: { output: LedgerReportOutput }) {
  const owners = getList(output.facts, 'owners');
  if (owners.length === 0) return null;

  return (
    <section style={{ ...panelStyle, padding: 28 }}>
      <SectionHeader
        icon={<UserRound size={19} color={COLORS.primary} />}
        title="소유자 정보"
        description="소유자명, 지분, 변동일자를 확인하고 계약 당사자와 맞춰봅니다."
        meta={<span style={{ color: COLORS.textSub, fontSize: 13 }}>{owners.length}건</span>}
      />
      <div style={sectionStackStyle}>
        {owners.map((owner, index) => (
          <article
            key={`${getText(owner, 'name') ?? 'owner'}-${index}`}
            style={{
              ...fieldCardStyle,
              gap: 16,
              padding: 18,
            }}
          >
            <div
              style={{
                display: 'flex',
                gap: 8,
                flexWrap: 'wrap',
                alignItems: 'center',
                paddingBottom: 12,
                borderBottom: `1px solid ${COLORS.border}`,
              }}
            >
              <strong style={{ fontSize: 17 }}>
                {getText(owner, 'name') ?? '소유자명 확인 필요'}
              </strong>
              {getText(owner, 'share') ? (
                <span style={mutedPillStyle}>
                  지분 {getText(owner, 'share')}
                </span>
              ) : null}
            </div>
            <div style={detailRowGridStyle}>
              <DetailCell label="변동일자" value={getText(owner, 'changed_at')} />
              <DetailCell label="변동원인" value={getText(owner, 'change_reason')} />
              <DetailCell label="등록번호" value={getText(owner, 'registration_no_masked')} />
              <div style={{ ...detailCellStyle, gridColumn: '1 / -1' }}>
                <span style={{ color: COLORS.textSub, fontSize: 13, fontWeight: 700 }}>
                  주소
                </span>
                <strong style={{ fontSize: 16, lineHeight: 1.55, wordBreak: 'keep-all' }}>
                  {visibleValue(getText(owner, 'address'))}
                </strong>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function ChangeHistorySection({ output }: { output: LedgerReportOutput }) {
  const changes = getMeaningfulChanges(output.facts);
  const commentary = output.ai_commentary?.change_history_comment;
  const commentaryItems = Array.isArray(output.ai_commentary?.change_history_items)
    ? output.ai_commentary.change_history_items
    : [];
  const hasAttentionHistory = commentaryItems.some((item) =>
    item.tone === 'DANGER' || item.tone === 'CAUTION',
  );
  const commentaryTone = hasAttentionHistory ? severityTone.CAUTION : severityTone.SAFE;
  if (changes.length === 0) return null;

  return (
    <section style={{ ...panelStyle, padding: 28 }}>
      <SectionHeader
        icon={<ListChecks size={19} color={COLORS.primary} />}
        title="변동 이력"
        description="증축, 용도변경, 위반 관련 표현이 있는지 확인합니다."
        meta={<span style={{ color: COLORS.textSub, fontSize: 13 }}>{changes.length}건</span>}
      />
      {commentary ? (
        <div
          style={{
            margin: '0 0 12px',
            border: `1px solid ${COLORS.border}`,
            borderLeft: `3px solid ${commentaryTone.color}`,
            borderRadius: 8,
            padding: '14px 16px',
            backgroundColor: COLORS.card,
            display: 'flex',
            gap: 12,
            alignItems: 'flex-start',
          }}
        >
          {hasAttentionHistory ? (
            <ShieldAlert size={20} color={commentaryTone.color} />
          ) : (
            <CheckCircle2 size={20} color={commentaryTone.color} />
          )}
          <div style={{ display: 'grid', gap: 5 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <strong style={{ fontSize: 17, lineHeight: 1.45 }}>
                변동 이력 요약
              </strong>
              <StatusBadge severity={hasAttentionHistory ? 'CAUTION' : 'SAFE'} />
            </div>
            <p style={{ margin: 0, color: COLORS.textMain, lineHeight: 1.65 }}>
              {commentary}
            </p>
          </div>
        </div>
      ) : null}
      <div style={sectionStackStyle}>
        {changes.map((change, index) => {
          const keywords = Array.isArray(change.keywords)
            ? change.keywords.map(asText).filter((item): item is string => Boolean(item))
            : [];
          const llmItem = commentaryItems[index];
          const itemSeverity = asLedgerSeverity(llmItem?.tone);
          const itemTone = itemSeverity ? severityTone[itemSeverity] : null;
          const isAttentionItem = itemSeverity === 'DANGER' || itemSeverity === 'CAUTION';
          return (
            <article
              key={`${getText(change, 'changed_at') ?? 'change'}-${index}`}
              style={{
                ...fieldCardStyle,
                borderColor: isAttentionItem && itemTone ? itemTone.color : COLORS.border,
                borderLeft: isAttentionItem && itemTone ? `3px solid ${itemTone.color}` : `1px solid ${COLORS.border}`,
                backgroundColor: COLORS.card,
              }}
            >
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <strong>{llmItem?.title ?? getText(change, 'changed_at') ?? '일자 확인 필요'}</strong>
                {llmItem && itemSeverity ? <StatusBadge severity={itemSeverity} /> : null}
                <span style={{ color: COLORS.textSub, fontSize: 13, fontWeight: 700 }}>
                  {llmItem?.date ?? getText(change, 'changed_at') ?? '일자 확인 필요'}
                </span>
                {llmItem ? null : keywords.map((keyword) => (
                    <span
                      key={keyword}
                      style={{
                        padding: '3px 8px',
                        borderRadius: 999,
                        backgroundColor: COLORS.cardSoft,
                        color: COLORS.textSub,
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {keyword}
                    </span>
                  ))}
              </div>
              <p style={{ margin: 0, color: COLORS.textSub, lineHeight: 1.6 }}>
                {llmItem?.summary ?? getText(change, 'content') ?? getText(change, 'raw') ?? '내용 확인 필요'}
              </p>
              {llmItem?.checkpoint ? (
                <p style={{ margin: 0, color: COLORS.textMain, fontWeight: 700, lineHeight: 1.55 }}>
                  {llmItem.checkpoint}
                </p>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default function LedgerReportPage() {
  const { nestId } = useParams<{ nestId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { selectNest } = useNest();
  const statusId = searchParams.get('statusId');

  const [nest, setNest] = useState<NestSummary | null>(null);
  const [readiness, setReadiness] = useState<LedgerAnalysisReadinessData | null>(null);
  const [report, setReport] = useState<LlmReportData | null>(null);
  const [phase, setPhase] = useState<PagePhase>('loading');
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const runRef = useRef(0);
  const completionFiredRef = useRef(false);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (!nestId) return;
    selectNest(nestId);
  }, [nestId, selectNest]);

  const markChecklistSuccessOnce = useCallback(async () => {
    if (!nestId || !statusId || completionFiredRef.current) return;
    completionFiredRef.current = true;

    try {
      const checklist = await nestsAPI.getChecklist(nestId);
      const sourceStatus = checklist.find((item) => item.id === statusId);
      if (sourceStatus?.item_key !== 'BUILDING_ANALYZE') return;

      await nestsAPI.toggleChecklistItem(nestId, statusId, 'SUCCESS');
    } catch {
      // 자동 체크 실패는 사용자 흐름을 막지 않는다.
    }
  }, [nestId, statusId]);

  const submitLedgerAnalysis = useCallback(async (
    runId: number,
    options: AnalysisRunOptions = {},
  ) => {
    if (!nestId) return;

    setPhase('analyzing');
    setFeedback({
      kind: 'info',
      message: options.infoMessage ?? '건축물대장 주요 항목을 확인하고 있어요.',
    });

    const analyzedReport = await analysisAPI.analyzeLedger(nestId, {
      sourceStatusId: statusId,
    });
    if (runRef.current !== runId) return;

    setReport(analyzedReport);
    setPhase('success');
    setFeedback({
      kind: 'success',
      message: options.successMessage ?? '건축물대장 분석이 완료되었습니다.',
    });
    void markChecklistSuccessOnce();

    const nextReadiness = await analysisAPI.getLedgerAnalysisReadiness(nestId);
    if (runRef.current === runId) {
      setReadiness(nextReadiness);
    }
  }, [markChecklistSuccessOnce, nestId, statusId]);

  const runAnalysis = useCallback(async (options: AnalysisRunOptions = {}) => {
    if (!nestId || isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    const runId = runRef.current + 1;
    runRef.current = runId;
    setPhase('analyzing');
    setFeedback(null);

    try {
      if (!options.skipLatestReportCheck) {
        const latestReport = await analysisAPI.getLatestLedgerReport(nestId);
        if (runRef.current !== runId) return;

        if (latestReport) {
          setReport(latestReport);
          setPhase('success');
          void markChecklistSuccessOnce();
          return;
        }
      }

      const latestReadiness = await analysisAPI.getLedgerAnalysisReadiness(nestId);
      if (runRef.current !== runId) return;
      setReadiness(latestReadiness);

      if (latestReadiness.can_analyze) {
        await submitLedgerAnalysis(runId, options);
        return;
      }

      if (latestReadiness.reason === 'PARSE_PENDING') {
        setPhase('waitingParse');
        setFeedback({
          kind: 'info',
          message: '건축물대장 PDF를 분석 가능한 형태로 변환하고 있어요.',
        });

        const settledReadiness = await pollLedgerReadinessUntilSettled(
          nestId,
          {
            intervalMs: LEDGER_PARSE_POLL_INTERVAL_MS,
            maxAttempts: LEDGER_PARSE_POLL_MAX_ATTEMPTS,
            shouldContinue: () => runRef.current === runId,
          },
        );
        if (runRef.current !== runId) return;

        if (!settledReadiness) {
          setPhase(report ? 'success' : 'idle');
          setFeedback({
            kind: 'error',
            message: '건축물대장 분석 준비가 예상보다 오래 걸리고 있어요. 잠시 후 다시 시도해 주세요.',
          });
          return;
        }

        setReadiness(settledReadiness);
        if (!settledReadiness.can_analyze) {
          setPhase(report ? 'success' : 'idle');
          setFeedback({
            kind: 'error',
            message: readinessMessage(settledReadiness),
          });
          return;
        }

        await submitLedgerAnalysis(runId, options);
        return;
      }

      setPhase(report ? 'success' : 'idle');
      setFeedback({
        kind: 'error',
        message: readinessMessage(latestReadiness),
      });
    } catch {
      if (runRef.current !== runId) return;
      setPhase(report ? 'success' : 'idle');
      setFeedback({
        kind: 'error',
        message: '건축물대장 분석을 완료하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    } finally {
      isSubmittingRef.current = false;
    }
  }, [markChecklistSuccessOnce, nestId, report, submitLedgerAnalysis]);

  useEffect(() => {
    if (!nestId) return;

    const runId = runRef.current + 1;
    runRef.current = runId;
    setPhase('loading');
    setFeedback(null);

    Promise.all([
      nestsAPI.get(nestId),
      analysisAPI.getLedgerAnalysisReadiness(nestId),
      analysisAPI.getLatestLedgerReport(nestId),
    ])
      .then(([nestData, readinessData, latestReport]) => {
        if (runRef.current !== runId) return;
        setNest(nestData);
        setReadiness(readinessData);

        if (latestReport) {
          setReport(latestReport);
          setPhase('success');
          void markChecklistSuccessOnce();
          return;
        }

        setReport(null);
        setPhase('idle');
      })
      .catch(() => {
        if (runRef.current !== runId) return;
        setPhase('error');
        setFeedback({
          kind: 'error',
          message: '건축물대장 분석 정보를 불러오지 못했어요.',
        });
      });
  }, [markChecklistSuccessOnce, nestId]);

  const output = report?.output_report;
  const ledgerOutput = isLedgerReportOutput(output) ? output : null;
  const summary = ledgerOutput?.summary;
  const isBusy =
    phase === 'loading' ||
    phase === 'waitingParse' ||
    phase === 'analyzing';
  const canStart =
    !isBusy &&
    !report &&
    Boolean(readiness?.has_file) &&
    readiness?.reason !== 'PARSE_FAILED' &&
    readiness?.reason !== 'NO_PARSED_TEXT';
  const canReanalyze = !isBusy && Boolean(report) && readiness?.can_analyze === true;
  const canRun = report ? canReanalyze : canStart;
  const showRecoveryButton =
    phase !== 'loading' &&
    !report &&
    (readiness?.reason === 'NO_FILE' ||
      readiness?.reason === 'PARSE_FAILED' ||
      readiness?.reason === 'NO_PARSED_TEXT' ||
      (!readiness?.has_file && phase === 'idle'));

  return (
    <div style={pageStyle}>
      <Navigation />
      <main style={mainStyle}>
        <button
          type="button"
          onClick={() => nestId && navigate(nestChecklistPath(nestId))}
          style={{
            ...buttonBaseStyle,
            backgroundColor: 'transparent',
            color: COLORS.textSub,
            paddingLeft: 0,
            marginBottom: 20,
          }}
        >
          <ArrowLeft size={18} />
          체크리스트로 돌아가기
        </button>

        <section
          style={{
            ...panelStyle,
            padding: '28px 30px',
            marginBottom: 18,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 20,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <p style={{ margin: '0 0 8px', color: COLORS.textSub, fontSize: 14 }}>
                {nest?.name ?? '나의 둥지'}
              </p>
              <h1 style={{ margin: 0, fontSize: 28, letterSpacing: 0 }}>
                건축물대장 분석
              </h1>
              <p style={{ margin: '12px 0 0', color: COLORS.textSub, lineHeight: 1.65 }}>
                건축물대장 PDF에서 계약 대상, 용도, 소유자, 위반건축물 신호를 확인합니다.
              </p>
            </div>
            <button
              type="button"
              disabled={!canRun}
              onClick={() =>
                void runAnalysis({ skipLatestReportCheck: Boolean(report) })
              }
              style={{
                ...buttonBaseStyle,
                alignSelf: 'flex-start',
                backgroundColor: canRun ? COLORS.textMain : COLORS.border,
                color: canRun ? '#fff' : COLORS.textSub,
              }}
            >
              {report || isBusy ? <RefreshCw size={17} /> : <Play size={17} />}
              {report ? '다시 분석' : '분석 시작'}
            </button>
          </div>
        </section>

        {feedback && (
          <div style={{ marginBottom: 18 }}>
            <InlineFeedback kind={feedback.kind} message={feedback.message} />
          </div>
        )}

        {phase === 'loading' || phase === 'waitingParse' || phase === 'analyzing' ? (
          <section
            style={{
              ...panelStyle,
              padding: 28,
              display: 'flex',
              gap: 12,
              alignItems: 'center',
            }}
          >
            <Clock size={20} color={COLORS.textSub} />
            <span style={{ color: COLORS.textSub }}>
              {phase === 'analyzing'
                ? '건축물대장을 분석하고 있어요.'
                : phase === 'waitingParse'
                  ? '건축물대장 PDF를 분석 가능한 형태로 변환하고 있어요.'
                  : '분석 정보를 불러오고 있어요.'}
            </span>
          </section>
        ) : null}

        {!ledgerOutput && !isBusy ? (
          <section style={{ ...panelStyle, padding: 28 }}>
            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <FileSearch size={22} color={COLORS.textSub} />
              <div>
                <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>
                  분석 결과가 아직 없습니다
                </h2>
                <p style={{ margin: 0, color: COLORS.textSub, lineHeight: 1.65 }}>
                  {readinessMessage(readiness)}
                </p>
                {showRecoveryButton ? (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(nestId ? `${nestChecklistPath(nestId)}?action=building` : '/nests')
                    }
                    style={{
                      ...buttonBaseStyle,
                      marginTop: 16,
                      backgroundColor: COLORS.primary,
                      color: COLORS.white,
                    }}
                  >
                    건축물대장 발급/업로드 하러 가기
                  </button>
                ) : null}
              </div>
            </div>
          </section>
        ) : null}

        {ledgerOutput && summary ? (
          <div style={sectionStackStyle}>
            <SummaryPanel
              summary={summary}
              commentary={ledgerOutput.ai_commentary}
            />
            <DocumentInfoSection output={ledgerOutput} />
            <OwnershipSection output={ledgerOutput} />
            <ChangeHistorySection output={ledgerOutput} />
          </div>
        ) : null}
      </main>
    </div>
  );
}
