import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileSearch,
  Play,
  RefreshCw,
  ShieldAlert,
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

const severityTone: Record<LedgerRiskSeverity, { label: string; color: string; bg: string }> = {
  SAFE: { label: '안전', color: '#256d3d', bg: '#e9f7ee' },
  CAUTION: { label: '주의', color: '#8a5a00', bg: '#fff3cf' },
  DANGER: { label: '위험', color: '#b42318', bg: '#fee4df' },
  UNKNOWN: { label: '확인필요', color: COLORS.textSub, bg: '#f1f3f5' },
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
  const summaryTone = summary ? severityTone[summary.status] : null;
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

        {ledgerOutput && summary && summaryTone ? (
          <div style={{ display: 'grid', gap: 18 }}>
            <section style={{ ...panelStyle, padding: 28 }}>
              <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <CheckCircle2 size={24} color={summaryTone.color} />
                <div>
                  <span
                    style={{
                      display: 'inline-flex',
                      padding: '4px 10px',
                      borderRadius: 999,
                      backgroundColor: summaryTone.bg,
                      color: summaryTone.color,
                      fontSize: 13,
                      fontWeight: 800,
                    }}
                  >
                    {summaryTone.label}
                  </span>
                  <h2 style={{ margin: '12px 0 8px', fontSize: 22 }}>
                    {summary.title}
                  </h2>
                  <p style={{ margin: 0, color: COLORS.textSub, lineHeight: 1.65 }}>
                    {summary.message}
                  </p>
                </div>
              </div>
            </section>

            <section style={{ ...panelStyle, padding: 28 }}>
              <h2 style={{ margin: '0 0 16px', fontSize: 20 }}>
                확인 항목
              </h2>
              <div style={{ display: 'grid', gap: 12 }}>
                {ledgerOutput.risks.map((risk) => {
                  const tone = severityTone[risk.severity];
                  return (
                    <article
                      key={risk.code}
                      style={{
                        border: `1px solid ${COLORS.border}`,
                        borderRadius: 8,
                        padding: 16,
                        display: 'grid',
                        gap: 8,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          flexWrap: 'wrap',
                        }}
                      >
                        {risk.severity === 'DANGER' ? (
                          <ShieldAlert size={18} color={tone.color} />
                        ) : (
                          <AlertTriangle size={18} color={tone.color} />
                        )}
                        <strong style={{ fontSize: 16 }}>{risk.title}</strong>
                        <span
                          style={{
                            marginLeft: 'auto',
                            padding: '3px 8px',
                            borderRadius: 999,
                            backgroundColor: tone.bg,
                            color: tone.color,
                            fontSize: 12,
                            fontWeight: 800,
                          }}
                        >
                          {tone.label}
                        </span>
                      </div>
                      <p style={{ margin: 0, color: COLORS.textSub, lineHeight: 1.6 }}>
                        {risk.message}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>

            {ledgerOutput.evidence.evidence_snippets.length > 0 ? (
              <section style={{ ...panelStyle, padding: 28 }}>
                <h2 style={{ margin: '0 0 16px', fontSize: 20 }}>
                  근거 원문 일부
                </h2>
                <div style={{ display: 'grid', gap: 10 }}>
                  {ledgerOutput.evidence.evidence_snippets.map((snippet, index) => (
                    <details
                      key={`${snippet.ref}-${index}`}
                      style={{
                        border: `1px solid ${COLORS.border}`,
                        borderRadius: 8,
                        padding: '12px 14px',
                      }}
                    >
                      <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
                        {snippet.label}
                      </summary>
                      <p style={{ margin: '10px 0 0', color: COLORS.textSub, lineHeight: 1.65 }}>
                        {snippet.text}
                      </p>
                    </details>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        ) : null}
      </main>
    </div>
  );
}
