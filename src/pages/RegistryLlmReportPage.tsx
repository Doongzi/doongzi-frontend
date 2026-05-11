import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileSearch,
  Play,
  RefreshCw,
} from 'lucide-react';
import {
  analysisAPI,
  pollRegistryOcrUntilSettled,
} from '../api/analysis';
import { nestsAPI } from '../api/nests';
import InlineFeedback, { type FeedbackKind } from '../components/common/InlineFeedback';
import Navigation from '../components/common/Navigation';
import RegistryReport from '../components/registry-llm/RegistryReport';
import { useNest } from '../context/NestContext';
import { nestChecklistPath } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_RADII, WARM_THEME_SHADOWS } from '../styles/theme';
import type {
  LlmReportData,
  RegistryLlmReadinessData,
} from '../types/analysis';
import type { NestSummary } from '../types/profile';

const COLORS = WARM_THEME_COLORS;
const RADII = WARM_THEME_RADII;
const SHADOWS = WARM_THEME_SHADOWS;
const REGISTRY_OCR_POLL_INTERVAL_MS = 5_000;
const REGISTRY_OCR_POLL_MAX_ATTEMPTS = 36;

type FeedbackState = {
  kind: FeedbackKind;
  message: ReactNode;
};

type PagePhase =
  | 'loading'
  | 'idle'
  | 'waitingOcr'
  | 'analyzing'
  | 'success'
  | 'error';

type AnalysisRunOptions = {
  skipLatestReportCheck?: boolean;
  infoMessage?: string;
  successMessage?: string;
  reissueTaskId?: string | null;
};

const pageStyle: CSSProperties = {
  minHeight: '100vh',
  backgroundColor: COLORS.bg,
  color: COLORS.textMain,
};

const mainStyle: CSSProperties = {
  width: 'min(1120px, calc(100% - 40px))',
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

const formatDateTime = (value?: string | null) => {
  if (!value) return '-';
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
};

export default function RegistryLlmReportPage() {
  const { nestId } = useParams<{ nestId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { selectNest } = useNest();

  const statusId = searchParams.get('statusId');
  const entrySource = searchParams.get('source');
  const reissueTaskId = searchParams.get('reissueTaskId');
  const reportId = searchParams.get('reportId');
  const isReissueUnchangedEntry = entrySource === 'reissue-unchanged';
  const isReissueChangedEntry = entrySource === 'reissue-changed' && Boolean(reissueTaskId);
  const [nest, setNest] = useState<NestSummary | null>(null);
  const [readiness, setReadiness] = useState<RegistryLlmReadinessData | null>(null);
  const [report, setReport] = useState<LlmReportData | null>(null);
  const [phase, setPhase] = useState<PagePhase>('loading');
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const runRef = useRef(0);
  const completionFiredRef = useRef(false);
  // setPhase('analyzing')만으로는 빠른 더블클릭 사이의 re-render 갭을 막지 못해
  // BE 분석 호출이 두 번 나갈 수 있다. 동기 ref 가드로 한 번에 하나만 진행시킨다.
  const isSubmittingRef = useRef(false);

  const markChecklistSuccessOnce = async () => {
    if (!nestId || !statusId || completionFiredRef.current) return;
    completionFiredRef.current = true;
    try {
      const checklist = await nestsAPI.getChecklist(nestId);
      const sourceStatus = checklist.find((item) => item.id === statusId);
      // 현재 LLM 분석 완료 API는 최초 분석 항목만 완료 처리한다.
      // 재확인/최종확인은 별도 API가 붙기 전까지 같은 분석 화면을 쓰되 자동 체크하지 않는다.
      if (sourceStatus?.item_key !== 'REGISTRY_ANALYZE') return;

      await nestsAPI.toggleChecklistItem(nestId, statusId, 'SUCCESS');
    } catch {
      // 자동 체크 실패는 사용자 흐름을 막지 않는다.
    }
  };

  useEffect(() => {
    if (!nestId) return;
    selectNest(nestId);
  }, [nestId, selectNest]);

  useEffect(() => {
    if (!nestId) return;

    const runId = runRef.current + 1;
    runRef.current = runId;
    setPhase('loading');
    setFeedback(null);

    const reportRequest =
      isReissueUnchangedEntry && reportId
        ? analysisAPI.getRegistryLlmReport(nestId, reportId)
        : isReissueChangedEntry
          ? Promise.resolve(null)
          : analysisAPI.getLatestRegistryLlmReport(nestId);

    Promise.all([
      nestsAPI.get(nestId),
      reportRequest,
      analysisAPI.getRegistryLlmReadiness(nestId),
    ])
      .then(([nestData, latestReport, readinessData]) => {
        if (runRef.current !== runId) return;
        setNest(nestData);
        setReadiness(readinessData);

        if (latestReport) {
          setReport(latestReport);
          setPhase('success');
          if (isReissueUnchangedEntry) {
            setFeedback({
              kind: 'success',
              message: '재발급된 등본에 변동이 없어 기존 분석 결과를 표시합니다.',
            });
          }
          void markChecklistSuccessOnce();
          return;
        }

        setReport(null);
        setPhase('idle');
        if (isReissueChangedEntry) {
          setFeedback({
            kind: 'info',
            message: '재발급된 등본에 변동이 확인되었습니다. 최신 등본으로 다시 분석해 주세요.',
          });
        }
      })
      .catch(() => {
        if (runRef.current !== runId) return;
        setPhase('error');
        setFeedback({
          kind: 'error',
          message: '등기부 분석 페이지를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
        });
      });
  }, [nestId, isReissueChangedEntry, isReissueUnchangedEntry, reportId, reissueTaskId]);

  const submitLlmAnalysis = async (
    runId: number,
    options: AnalysisRunOptions = {},
  ) => {
    if (!nestId) return;

    setPhase('analyzing');
    setFeedback({
      kind: 'info',
      message: options.infoMessage ?? '등기부 OCR 결과를 바탕으로 AI 분석을 진행하고 있습니다.',
    });

    const nextReport = await analysisAPI.analyzeRegistryWithLlm(nestId, {
      reissueTaskId: options.reissueTaskId,
    });
    if (runRef.current !== runId) return;

    setReport(nextReport);
    setPhase('success');
    setFeedback({
      kind: 'success',
      message: options.successMessage ?? '등기부등본 분석이 완료됐습니다.',
    });
    void markChecklistSuccessOnce();
  };

  const runAnalysis = async (options: AnalysisRunOptions = {}) => {
    if (!nestId) return;
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    const runId = runRef.current + 1;
    runRef.current = runId;
    // 진입 즉시 busy 페이즈로 잠가 중복 클릭으로 백엔드 호출이 두 번 가는 것을 막는다.
    setPhase('analyzing');
    setFeedback(null);

    try {
      if (!options.skipLatestReportCheck) {
        const latestReport = await analysisAPI.getLatestRegistryLlmReport(nestId);
        if (runRef.current !== runId) return;

        if (latestReport) {
          setReport(latestReport);
          setPhase('success');
          void markChecklistSuccessOnce();
          return;
        }
      }

      const latestReadiness = await analysisAPI.getRegistryLlmReadiness(nestId);
      if (runRef.current !== runId) return;
      setReadiness(latestReadiness);

      if (latestReadiness.can_analyze) {
        await submitLlmAnalysis(runId, options);
        return;
      }

      if (latestReadiness.reason === 'OCR_PENDING' && latestReadiness.ocr_task_id) {
        setPhase('waitingOcr');
        setFeedback({
          kind: 'info',
          message: '등기부 AI 분석을 진행하고 있습니다.',
        });

        const settled = await pollRegistryOcrUntilSettled(
          nestId,
          latestReadiness.ocr_task_id,
          {
            intervalMs: REGISTRY_OCR_POLL_INTERVAL_MS,
            maxAttempts: REGISTRY_OCR_POLL_MAX_ATTEMPTS,
            shouldContinue: () => runRef.current === runId,
          },
        );

        if (runRef.current !== runId) return;

        if (!settled) {
          setPhase('idle');
          setFeedback({
            kind: 'error',
            message: 'OCR 처리가 예상보다 오래 걸리고 있습니다. 잠시 후 다시 시도해 주세요.',
          });
          return;
        }

        if (settled.status === 'FAILED') {
          setPhase('idle');
          setFeedback({
            kind: 'error',
            message: getOcrErrorMessage(settled.error_code),
          });
          return;
        }

        const readyAfterOcr = await analysisAPI.getRegistryLlmReadiness(nestId);
        if (runRef.current !== runId) return;
        setReadiness(readyAfterOcr);

        if (!readyAfterOcr.can_analyze) {
          setPhase('idle');
          setFeedback({
            kind: 'error',
            message: 'OCR은 완료됐지만 분석에 필요한 텍스트를 아직 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.',
          });
          return;
        }

        await submitLlmAnalysis(runId, options);
        return;
      }

      setPhase(report ? 'success' : 'idle');
      setFeedback({
        kind: 'error',
        message: getReadinessMessage(latestReadiness),
      });
    } catch (error: any) {
      if (runRef.current !== runId) return;

      const status = error?.response?.status as number | undefined;
      const serverMessage = error?.response?.data?.message as string | undefined;
      setPhase(report ? 'success' : 'idle');
      setFeedback({
        kind: 'error',
        message:
          status === 429
            ? (serverMessage ?? '분석 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.')
            : status === 400
              ? (serverMessage ?? 'OCR 결과가 아직 준비되지 않았습니다.')
              : (serverMessage ?? '분석 요청 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'),
      });
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const handleStartAnalysis = () => {
    void runAnalysis({
      skipLatestReportCheck: isReissueChangedEntry,
      reissueTaskId: isReissueChangedEntry ? reissueTaskId : null,
      infoMessage: isReissueChangedEntry
        ? '최신 등본 OCR 결과로 AI 분석을 다시 실행하고 있습니다.'
        : undefined,
      successMessage: isReissueChangedEntry
        ? '최신 등본 재분석이 완료됐습니다.'
        : undefined,
    });
  };

  const handleReanalyze = () => {
    void runAnalysis({
      skipLatestReportCheck: true,
      reissueTaskId: isReissueChangedEntry ? reissueTaskId : null,
      infoMessage: '등기부 OCR 결과로 AI 분석을 다시 실행하고 있습니다.',
      successMessage: '등기부등본 재분석이 완료됐습니다.',
    });
  };

  const isBusy = phase === 'loading' || phase === 'waitingOcr' || phase === 'analyzing';
  const canStart =
    !isBusy &&
    !report &&
    Boolean(readiness?.has_file) &&
    readiness?.reason !== 'OCR_FAILED' &&
    readiness?.reason !== 'NO_OCR_TEXT' &&
    readiness?.reason !== 'NO_OCR_TASK';
  const showRecoveryButton =
    phase !== 'loading' &&
    (readiness?.reason === 'NO_FILE' ||
      readiness?.reason === 'OCR_FAILED' ||
      readiness?.reason === 'NO_OCR_TEXT' ||
      readiness?.reason === 'NO_OCR_TASK' ||
      (!readiness?.has_file && phase === 'idle'));

  return (
    <div style={pageStyle}>
      <Navigation />
      <main style={mainStyle}>
        <button
          type="button"
          onClick={() => navigate(nestId ? nestChecklistPath(nestId) : '/nests')}
          style={{
            ...buttonBaseStyle,
            backgroundColor: 'transparent',
            border: `1px solid ${COLORS.border}`,
            color: COLORS.textSub,
            marginBottom: 18,
          }}
        >
          <ArrowLeft size={16} />
          체크리스트로 돌아가기
        </button>

        <section style={{ ...panelStyle, padding: 26, marginBottom: 18 }}>
          <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: RADII.md,
                backgroundColor: COLORS.mutedBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <FileSearch size={24} color={COLORS.primary} />
            </div>
            <div style={{ flex: 1, minWidth: 240 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: 26, lineHeight: 1.25, fontWeight: 900 }}>
                  등기부등본 AI 분석
                </h1>
                {report ? (() => {
                  const ledgerType =
                    typeof report.output_report?.['등기부유형'] === 'string'
                      ? (report.output_report['등기부유형'] as string)
                      : null;
                  if (!ledgerType) return null;
                  return (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        backgroundColor: COLORS.mutedBg,
                        color: COLORS.primaryDark,
                        padding: '5px 12px',
                        borderRadius: RADII.pill,
                        fontSize: 12,
                        fontWeight: 800,
                        letterSpacing: 0.2,
                      }}
                    >
                      {ledgerType}
                    </span>
                  );
                })() : null}
              </div>
              <p style={{ margin: '8px 0 0', fontSize: 14, color: COLORS.textSub, lineHeight: 1.7 }}>
                {nest
                  ? `${nest.name} · ${nest.address_road}${nest.address_detail ? ` ${nest.address_detail}` : ''}`
                  : '둥지 정보를 불러오는 중입니다.'}
              </p>
            </div>
            {report ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  gap: 8,
                  fontSize: 13,
                  color: COLORS.textSub,
                  lineHeight: 1.7,
                }}
              >
                <div>생성 시각: {formatDateTime(report.created_at)}</div>
                <button
                  type="button"
                  onClick={handleReanalyze}
                  disabled={isBusy}
                  style={{
                    ...buttonBaseStyle,
                    minHeight: 36,
                    padding: '0 12px',
                    backgroundColor: isBusy ? COLORS.border : COLORS.mutedBg,
                    border: `1px solid ${COLORS.border}`,
                    color: isBusy ? COLORS.textSub : COLORS.primaryDark,
                    cursor: isBusy ? 'not-allowed' : 'pointer',
                  }}
                >
                  <RefreshCw size={15} />
                  {isBusy ? '분석 중' : '다시 분석'}
                </button>
              </div>
            ) : null}
          </div>
        </section>

        {!report ? (
          <section style={{ ...panelStyle, padding: 22, marginBottom: 18 }}>
            <StatusHeader phase={phase} readiness={readiness} />
            {feedback ? (
              <div style={{ marginTop: 14 }}>
                <InlineFeedback kind={feedback.kind} message={feedback.message} icon size="lg" />
              </div>
            ) : null}
            <div style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {showRecoveryButton ? (
                <button
                  type="button"
                  onClick={() =>
                    navigate(nestId ? `${nestChecklistPath(nestId)}?action=registryIssue` : '/nests')
                  }
                  style={{ ...buttonBaseStyle, backgroundColor: COLORS.primary, color: COLORS.white }}
                >
                  등본 발급/업로드 하러 가기
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStartAnalysis}
                  disabled={!canStart}
                  style={{
                    ...buttonBaseStyle,
                    backgroundColor: canStart ? COLORS.primary : COLORS.border,
                    color: COLORS.white,
                    cursor: canStart ? 'pointer' : 'not-allowed',
                  }}
                >
                  {phase === 'waitingOcr' || phase === 'analyzing' ? <RefreshCw size={16} /> : <Play size={16} />}
                  {phase === 'waitingOcr' || phase === 'analyzing'
                    ? '분석 중'
                    : isReissueChangedEntry
                      ? '최신 등본 재분석'
                      : '분석 시작'}
                </button>
              )}
            </div>
          </section>
        ) : null}

        {report ? (
          <>
            {feedback ? (
              <div style={{ marginBottom: 16 }}>
                <InlineFeedback kind={feedback.kind} message={feedback.message} icon size="lg" />
              </div>
            ) : null}
            <RegistryReport report={report} />
          </>
        ) : null}
      </main>
    </div>
  );
}

function getReadinessMessage(readiness: RegistryLlmReadinessData | null) {
  if (!readiness) return '분석 가능 상태를 확인하지 못했습니다.';

  switch (readiness.reason) {
    case 'NO_FILE':
      return '분석할 등기부등본 파일이 없습니다. 먼저 등기부등본을 발급하거나 PDF를 업로드해 주세요.';
    case 'OCR_FAILED':
      return getOcrErrorMessage(readiness.ocr_error_code);
    case 'NO_OCR_TEXT':
      return 'OCR 작업은 완료됐지만 분석에 필요한 텍스트를 찾지 못했습니다. 등기부등본을 다시 발급하거나 PDF를 다시 업로드해 주세요.';
    case 'NO_OCR_TASK':
      return '최신 등기부등본의 OCR 작업을 찾지 못했습니다. 등기부등본을 다시 발급하거나 PDF를 다시 업로드해 주세요.';
    case 'OCR_PENDING':
      return '분석 준비가 아직 진행 중입니다. 분석 시작을 누르면 준비가 끝나는 대로 분석을 이어갑니다.';
    case 'READY':
      return '분석을 시작할 준비가 됐습니다.';
    default:
      return '분석 가능 상태를 확인하지 못했습니다.';
  }
}

function getOcrErrorMessage(errorCode?: string | null) {
  switch (errorCode) {
    case 'DISPATCH_FAILED':
      return 'OCR 작업을 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.';
    case 'OCR_FAILED':
      return '등기부등본 내용을 읽어내지 못했습니다. PDF 상태를 확인한 뒤 다시 업로드해 주세요.';
    case 'SAVE_FAILED':
      return 'OCR 결과 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.';
    case 'STALE_PENDING':
    case 'STALE_PROCESSING':
    case 'WORKER_DEAD':
      return 'OCR 처리가 지연되거나 중단됐습니다. 등기부등본을 다시 발급하거나 PDF를 다시 업로드해 주세요.';
    default:
      return 'OCR 처리에 실패했습니다. 등기부등본을 다시 발급하거나 업로드해 주세요.';
  }
}

function StatusHeader({
  phase,
  readiness,
}: {
  phase: PagePhase;
  readiness: RegistryLlmReadinessData | null;
}) {
  const Icon =
    phase === 'waitingOcr' || readiness?.reason === 'OCR_PENDING'
      ? Clock
      : readiness?.reason === 'OCR_FAILED' || readiness?.reason === 'NO_FILE'
        ? AlertCircle
        : CheckCircle2;

  const title =
    phase === 'loading'
      ? '분석 상태를 확인하고 있습니다'
      : phase === 'waitingOcr' || phase === 'analyzing'
        ? 'AI 분석을 진행하고 있습니다'
        : readiness?.can_analyze
          ? '분석을 시작할 수 있습니다'
          : '분석 전 확인이 필요합니다';

  // readiness가 아직 로드되지 않은 시점(loading/catch)에는 부정 메시지 대신 안내 메시지를 보여준다.
  const description =
    phase === 'loading'
      ? '잠시만 기다려 주세요.'
      : phase === 'waitingOcr' || phase === 'analyzing'
        ? '잠시만 기다려 주세요. 결과가 준비되면 자동으로 표시됩니다.'
        : readiness
          ? getReadinessMessage(readiness)
          : null;

  return (
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
      <div
        style={{
          width: 38,
          height: 38,
          borderRadius: 8,
          backgroundColor: COLORS.mutedBg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={19} color={COLORS.primary} />
      </div>
      <div>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>{title}</h2>
        {description ? (
          <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.7, color: COLORS.textSub }}>
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
