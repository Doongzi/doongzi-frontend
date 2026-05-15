import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { Plus, Trash2, X } from 'lucide-react';
import { analysisAPI, pollClauseUntilSettled } from '../../api/analysis';
import { nestsAPI } from '../../api/nests';
import type {
  ClauseAnalysisData,
  ClauseAnalysisStatus,
  ClauseDocType,
  ClauseErrorCode,
  ClauseTaskStatus,
  ClauseTaskStatusData,
} from '../../types/analysis';
import type { ClauseLatestResult } from '../../types/profile';
import {
  WARM_THEME_COLORS,
  WARM_THEME_RADII,
  WARM_THEME_SHADOWS,
} from '../../styles/theme';
import ConfirmModal from './ConfirmModal';
import InlineFeedback from './InlineFeedback';

interface ClauseAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  nestId: string | null;
  onAnalysisComplete?: () => void;
}

type Notice = {
  kind: 'success' | 'error' | 'info';
  message: string;
};

type ClauseAnalysisRow = {
  localId: string;
  input: string;
  taskId: string | null;
  taskStatus: ClauseTaskStatus | null;
  errorCode: ClauseErrorCode | null;
  analysis: ClauseAnalysisData | null;
};

const MAX_CLAUSE_ROWS = 10;
const MAX_CLAUSE_LENGTH = 500;
const DEFAULT_EMPTY_ROWS = 2;
const CLAUSE_POLL_INTERVAL_MS = 5_000;
const CLAUSE_POLL_MAX_ATTEMPTS = 36;

const TEXT = {
  toxicMandatory: '독소 조항',
  toxicConditional: '조건부 위험',
  caution: '주의 필요',
  normal: '일반 조항',
  pending: '대기 중',
  processing: '분석 중',
  success: '완료',
  failed: '실패',
  delayed: '처리 지연',
  modalTitle: '계약서 분석하기',
  modalDescription:
    '계약서에 따로 적은 특약 조항에 임차인에게 불리한 독소조항이 있는지 분석해드려요.',
  loading: '저장된 특약과 최근 분석 결과를 불러오는 중이에요.',
  loadFailed: '저장된 특약을 불러오는 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.',
  sectionTitle: '분석할 특약',
  addClause: '특약 추가',
  remove: '삭제',
  deleteConfirmTitle: '이 특약을 삭제할까요?',
  deleteConfirmMessage:
    '삭제하면 분석 결과도 함께 사라져요. 다시 분석하려면 같은 내용을 새로 입력해야 해요.',
  deleteConfirmAction: '삭제하기',
  submitIdle: '계약서 분석하기',
  submitLoading: '저장 및 분석 요청 중...',
  pollingLoading: '분석 진행 중...',
  placeholder: '예: 임대인은 잔금 지급일 다음 날까지 근저당권을 설정하지 않는다.',
  rowPrefix: '특약 ',
  inputClause: '특약 내용',
  result: '분석 결과',
  tenantAdvice: '임차인 참고',
  categoryPrefix: '분류: ',
  legalBasisPrefix: '법적 근거: ',
  references: '관련 법령·판례',
  referencePrefix: '자료 ',
  docTypePrecedent: '판례',
  docTypeLaw: '법령',
  docTypeUnknown: '자료',
  footerPrefix: '최대 ',
  footerSuffix: '개, 특약당 500자까지 입력할 수 있어요.',
  missingNest: '둥지 정보를 찾을 수 없어 분석을 시작할 수 없어요.',
  missingClause: '적어도 한 개 이상의 특약을 입력해 주세요.',
  tooMany: '특약은 최대 10개까지 입력할 수 있어요.',
  tooLong: '특약은 하나당 500자 이하로 입력해 주세요.',
  requestFailed: '특약 분석 요청 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.',
  saveFailed: '특약 저장 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.',
  rateLimited: '요청이 많아 잠시 분석을 제한했어요. 잠시 후 다시 시도해 주세요.',
  started: '분석을 시작했어요. 결과가 준비되는 대로 표시할게요.',
  noNewClauses: '다시 분석할 새 특약이 없어요.',
  previousRunning: '이전 분석이 아직 진행 중이에요. 잠시 후 다시 시도하실 수 있어요.',
  stillProcessing: '일부 특약은 아직 분석 중이에요. 잠시 후 다시 확인해 주세요.',
  pollingFailed: '특약 상태를 확인하는 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.',
  dispatchFailed: '분석 작업을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.',
  analysisFailed: '특약 분석 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요.',
  llmFailed: 'AI 분석 응답 생성에 실패했어요. 잠시 후 다시 시도해 주세요.',
  delayedError: '분석이 예상보다 오래 걸리고 있어요. 잠시 후 다시 확인해 주세요.',
  unknownError: '알 수 없는 오류가 발생했어요. 잠시 후 다시 시도해 주세요.',
  defaultError: '특약 분석에 실패했어요. 잠시 후 다시 시도해 주세요.',
  activeDescription: '분석이 진행 중이에요.',
} as const;

const ANALYSIS_STATUS_TOKENS: Record<
  ClauseAnalysisStatus,
  {
    label: string;
    bg: string;
    color: string;
  }
> = {
  TOXIC_MANDATORY: {
    label: TEXT.toxicMandatory,
    bg: 'rgba(140, 7, 7, 0.10)',
    color: '#8C0707',
  },
  TOXIC_CONDITIONAL: {
    label: TEXT.toxicConditional,
    bg: 'rgba(204, 102, 0, 0.12)',
    color: '#A85600',
  },
  CAUTION: {
    label: TEXT.caution,
    bg: 'rgba(197, 144, 0, 0.14)',
    color: '#8A6500',
  },
  NORMAL: {
    label: TEXT.normal,
    bg: 'rgba(59, 122, 87, 0.12)',
    color: '#2C6A49',
  },
};

const TASK_STATUS_LABELS: Record<ClauseTaskStatus, string> = {
  PENDING: TEXT.pending,
  PROCESSING: TEXT.processing,
  SUCCESS: TEXT.success,
  FAILED: TEXT.failed,
};

const DOC_TYPE_LABELS: Record<ClauseDocType, string> = {
  precedent: TEXT.docTypePrecedent,
  law: TEXT.docTypeLaw,
  unknown: TEXT.docTypeUnknown,
};

const createLocalId = () =>
  globalThis.crypto?.randomUUID?.() ?? `clause-${Math.random().toString(36).slice(2, 11)}`;

const createEmptyRow = (): ClauseAnalysisRow => ({
  localId: createLocalId(),
  input: '',
  taskId: null,
  taskStatus: null,
  errorCode: null,
  analysis: null,
});

const createEmptyRows = (count = DEFAULT_EMPTY_ROWS) =>
  Array.from({ length: count }, () => createEmptyRow());

const createRowFromLatest = (
  input: string,
  latest?: ClauseLatestResult,
): ClauseAnalysisRow => ({
  localId: createLocalId(),
  input,
  taskId: latest?.task_id ?? null,
  taskStatus: latest?.status ?? null,
  errorCode: latest?.error_code ?? null,
  analysis: latest?.analysis ?? null,
});

const normalizeSavedClauses = (clauses: string[] | null | undefined) =>
  (clauses ?? [])
    .map((clause) => clause.trim())
    .filter((clause) => clause.length > 0)
    .slice(0, MAX_CLAUSE_ROWS);

const isActiveStatus = (status: ClauseTaskStatus | null) =>
  status === 'PENDING' || status === 'PROCESSING';

const shouldDispatchRow = (row: ClauseAnalysisRow) => {
  if (!row.taskId || !row.taskStatus) return true;
  return row.taskStatus === 'PENDING' || row.taskStatus === 'FAILED';
};

const getClauseErrorMessage = (errorCode: ClauseErrorCode | null) => {
  switch (errorCode) {
    case 'DISPATCH_FAILED':
      return TEXT.dispatchFailed;
    case 'ANALYSIS_FAILED':
      return TEXT.analysisFailed;
    case 'LLM_FAILED':
      return TEXT.llmFailed;
    case 'STALE_PENDING':
    case 'STALE_PROCESSING':
    case 'WORKER_DEAD':
      return TEXT.delayedError;
    case 'UNKNOWN':
      return TEXT.unknownError;
    default:
      return TEXT.defaultError;
  }
};

const sanitizeClauseHtml = (html: string) =>
  DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p', 'b', 'ul', 'li'],
    ALLOWED_ATTR: [],
  });

function ClauseHtmlContent({ html }: { html: string }) {
  return (
    <div
      className="clause-analysis-html"
      style={clauseHtmlBodyStyle}
      dangerouslySetInnerHTML={{ __html: sanitizeClauseHtml(html) }}
    />
  );
}

const buildInitialRows = (
  clauses: string[] | null | undefined,
  latestResults: ClauseLatestResult[] | undefined,
) => {
  const savedClauses = normalizeSavedClauses(clauses);
  const latestByClause = new Map(
    (latestResults ?? []).map((result) => [result.input_clause, result]),
  );

  if (savedClauses.length === 0) {
    return createEmptyRows();
  }

  return savedClauses.map((clause) => createRowFromLatest(clause, latestByClause.get(clause)));
};

const normalizeRowsForSubmit = (rows: ClauseAnalysisRow[]) => {
  const seen = new Set<string>();
  const normalized: ClauseAnalysisRow[] = [];

  rows.forEach((row) => {
    const input = row.input.trim();
    if (!input) return;
    if (input.length > MAX_CLAUSE_LENGTH) {
      throw new Error(TEXT.tooLong);
    }
    if (seen.has(input)) return;

    seen.add(input);
    normalized.push({ ...row, input });
  });

  if (normalized.length === 0) {
    throw new Error(TEXT.missingClause);
  }

  if (normalized.length > MAX_CLAUSE_ROWS) {
    throw new Error(TEXT.tooMany);
  }

  return normalized;
};

export default function ClauseAnalysisModal({
  isOpen,
  onClose,
  nestId,
  onAnalysisComplete,
}: ClauseAnalysisModalProps) {
  const [rows, setRows] = useState<ClauseAnalysisRow[]>(createEmptyRows());
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [activeTaskIds, setActiveTaskIds] = useState<Set<string>>(new Set());
  const [delayedTaskIds, setDelayedTaskIds] = useState<Set<string>>(new Set());
  const [pendingDeleteRowId, setPendingDeleteRowId] = useState<string | null>(null);
  const clauseRunRef = useRef(0);
  const completionFiredRef = useRef(false);

  const fireCompletionOnce = () => {
    if (completionFiredRef.current) return;
    completionFiredRef.current = true;
    onAnalysisComplete?.();
  };

  const maybeFireCompletion = (nextRows: ClauseAnalysisRow[]) => {
    const filledRows = nextRows.filter((row) => row.input.trim().length > 0);
    if (
      filledRows.length > 0 &&
      filledRows.every((row) => row.taskStatus === 'SUCCESS')
    ) {
      fireCompletionOnce();
    }
  };

  useEffect(() => {
    if (!isOpen) {
      clauseRunRef.current += 1;
      return;
    }

    const runId = clauseRunRef.current + 1;
    clauseRunRef.current = runId;
    completionFiredRef.current = false;
    setRows(createEmptyRows());
    setNotice(null);
    setIsLoading(true);
    setIsSubmitting(false);
    setIsRateLimited(false);
    setActiveTaskIds(new Set());
    setDelayedTaskIds(new Set());
    setPendingDeleteRowId(null);

    if (!nestId) {
      setIsLoading(false);
      setNotice({ kind: 'error', message: TEXT.missingNest });
      return;
    }

    let cancelled = false;

    nestsAPI
      .get(nestId)
      .then((data) => {
        if (cancelled || clauseRunRef.current !== runId) return;

        const initialRows = buildInitialRows(
          data.clauses,
          data.latest_clause_results,
        );
        setRows(initialRows);
        maybeFireCompletion(initialRows);

        const activeRows = initialRows.filter(
          (row) => row.taskId && isActiveStatus(row.taskStatus),
        );
        if (activeRows.length > 0) {
          setNotice({ kind: 'info', message: TEXT.previousRunning });
          setActiveTaskIds(new Set(activeRows.map((row) => row.taskId as string)));
          activeRows.forEach((row) => {
            if (!row.taskId) return;
            void pollTaskUntilFinished(runId, row.localId, row.taskId);
          });
        }
      })
      .catch(() => {
        if (cancelled || clauseRunRef.current !== runId) return;
        setNotice({ kind: 'error', message: TEXT.loadFailed });
      })
      .finally(() => {
        if (cancelled || clauseRunRef.current !== runId) return;
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, nestId]);

  if (!isOpen) {
    return null;
  }

  const isPolling = activeTaskIds.size > 0;
  const isBusy = isLoading || isSubmitting || isPolling;
  const hasInput = rows.some((row) => row.input.trim().length > 0);

  const updateRow = (
    localId: string,
    updater: (row: ClauseAnalysisRow) => ClauseAnalysisRow,
  ) => {
    setRows((prev) => prev.map((row) => (row.localId === localId ? updater(row) : row)));
  };

  const applyTaskStatus = (localId: string, nextStatus: ClauseTaskStatusData) => {
    setRows((prev) => {
      const next = prev.map((row) =>
        row.localId === localId
          ? {
              ...row,
              input: nextStatus.input_clause,
              taskId: nextStatus.task_id,
              taskStatus: nextStatus.status,
              errorCode: nextStatus.error_code,
              analysis: nextStatus.analysis,
            }
          : row,
      );
      maybeFireCompletion(next);
      return next;
    });
  };

  const finishTask = (taskId: string) => {
    setActiveTaskIds((prev) => {
      const next = new Set(prev);
      next.delete(taskId);
      return next;
    });
  };

  const pollTaskUntilFinished = async (runId: number, localId: string, taskId: string) => {
    try {
      const status = await pollClauseUntilSettled(nestId ?? '', taskId, {
        intervalMs: CLAUSE_POLL_INTERVAL_MS,
        maxAttempts: CLAUSE_POLL_MAX_ATTEMPTS,
        shouldContinue: () => clauseRunRef.current === runId,
        onStatus: (nextStatus) => {
          if (clauseRunRef.current !== runId) return;
          applyTaskStatus(localId, nextStatus);
          setDelayedTaskIds((prev) => {
            const next = new Set(prev);
            next.delete(taskId);
            return next;
          });
        },
      });

      if (clauseRunRef.current !== runId) return;

      if (!status) {
        setDelayedTaskIds((prev) => {
          const next = new Set(prev);
          next.add(taskId);
          return next;
        });
        setNotice({ kind: 'info', message: TEXT.stillProcessing });
      }
    } catch (error) {
      if (clauseRunRef.current !== runId) return;

      console.error('Clause status polling failed:', error);
      setDelayedTaskIds((prev) => {
        const next = new Set(prev);
        next.add(taskId);
        return next;
      });
      setNotice({ kind: 'error', message: TEXT.pollingFailed });
    } finally {
      if (clauseRunRef.current === runId) {
        finishTask(taskId);
      }
    }
  };

  const handleInputChange = (localId: string, event: ChangeEvent<HTMLTextAreaElement>) => {
    const target = rows.find((row) => row.localId === localId);
    if (target?.taskId) return;

    const nextValue = event.target.value;
    completionFiredRef.current = false;
    setIsRateLimited(false);
    updateRow(localId, (row) => ({
      ...row,
      input: nextValue,
    }));
  };

  const handleAddRow = () => {
    if (isBusy || rows.length >= MAX_CLAUSE_ROWS) return;
    completionFiredRef.current = false;
    setRows((prev) => [...prev, createEmptyRow()]);
  };

  const removeRowByLocalId = (localId: string) => {
    completionFiredRef.current = false;
    setRows((prev) => {
      const next =
        prev.length === 1
          ? createEmptyRows(1)
          : prev.filter((row) => row.localId !== localId);
      maybeFireCompletion(next);
      return next;
    });
  };

  const handleRemoveRow = (localId: string) => {
    if (isBusy) return;

    const target = rows.find((row) => row.localId === localId);
    if (target?.taskId) {
      setPendingDeleteRowId(localId);
      return;
    }

    removeRowByLocalId(localId);
  };

  const handleConfirmDelete = () => {
    if (!pendingDeleteRowId) return;
    removeRowByLocalId(pendingDeleteRowId);
    setPendingDeleteRowId(null);
  };

  const handleCancelDelete = () => {
    setPendingDeleteRowId(null);
  };

  const handleSubmit = async () => {
    if (isBusy) return;

    if (!nestId) {
      setNotice({ kind: 'error', message: TEXT.missingNest });
      return;
    }

    let preparedRows: ClauseAnalysisRow[];
    try {
      preparedRows = normalizeRowsForSubmit(rows);
    } catch (error: any) {
      setNotice({ kind: 'error', message: error?.message ?? TEXT.missingClause });
      return;
    }

    const runId = clauseRunRef.current + 1;
    clauseRunRef.current = runId;
    completionFiredRef.current = false;
    setIsSubmitting(true);
    setIsRateLimited(false);
    setNotice(null);
    setDelayedTaskIds(new Set());
    setActiveTaskIds(new Set());
    setRows(preparedRows);

    try {
      await nestsAPI.update(nestId, {
        clauses: preparedRows.map((row) => row.input),
      });

      if (clauseRunRef.current !== runId) return;

      const dispatchRows = preparedRows.filter(shouldDispatchRow);

      if (dispatchRows.length === 0) {
        setNotice({ kind: 'info', message: TEXT.noNewClauses });
        maybeFireCompletion(preparedRows);
        return;
      }

      const tasks = await analysisAPI.requestClauseAnalysis(
        nestId,
        dispatchRows.map((row) => row.input),
      );

      if (clauseRunRef.current !== runId) return;

      const taskByLocalId = new Map(
        dispatchRows.map((row, index) => [row.localId, tasks[index]]),
      );
      const nextRows = preparedRows.map((row) => {
        const task = taskByLocalId.get(row.localId);
        if (!task) return row;
        return {
          ...row,
          taskId: task.task_id,
          taskStatus: task.status,
          errorCode: null,
          analysis: null,
        };
      });

      setRows(nextRows);
      setNotice({ kind: 'info', message: TEXT.started });

      const pollRows = nextRows.filter((row) => taskByLocalId.has(row.localId) && row.taskId);
      setActiveTaskIds(new Set(pollRows.map((row) => row.taskId as string)));
      pollRows.forEach((row) => {
        if (!row.taskId) return;
        void pollTaskUntilFinished(runId, row.localId, row.taskId);
      });
    } catch (error: any) {
      if (clauseRunRef.current !== runId) return;

      const serverStatus = error?.response?.status as number | undefined;
      const serverMessage = error?.response?.data?.message as string | undefined;

      if (serverStatus === 429) {
        setIsRateLimited(true);
      }

      setNotice({
        kind: 'error',
        message:
          serverStatus === 429
            ? TEXT.rateLimited
            : serverMessage ?? TEXT.requestFailed,
      });
    } finally {
      if (clauseRunRef.current === runId) {
        setIsSubmitting(false);
      }
    }
  };

  const renderSuccessContent = (row: ClauseAnalysisRow) => {
    if (!row.analysis) return null;

    const token = ANALYSIS_STATUS_TOKENS[row.analysis.status];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={sectionStyle}>
          <div style={rowHeaderStyle}>
            <p style={sectionTitleStyle}>{TEXT.result}</p>
            <span
              style={{
                ...metaBadgeStyle,
                backgroundColor: token.bg,
                color: token.color,
              }}
            >
              {token.label}
            </span>
          </div>
          <ClauseHtmlContent html={row.analysis.explanation} />
        </div>

        {row.analysis.tenant_advice ? (
          <div
            style={{
              ...sectionStyle,
              backgroundColor: WARM_THEME_COLORS.cardSoft,
              borderLeft: `3px solid ${WARM_THEME_COLORS.primary}`,
            }}
          >
            <p style={sectionTitleStyle}>{TEXT.tenantAdvice}</p>
            <ClauseHtmlContent html={row.analysis.tenant_advice} />
          </div>
        ) : null}

        {row.analysis.category || row.analysis.legal_basis ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {row.analysis.category ? (
              <span style={metaBadgeStyle}>{`${TEXT.categoryPrefix}${row.analysis.category}`}</span>
            ) : null}
            {row.analysis.legal_basis ? (
              <span style={metaBadgeStyle}>
                {`${TEXT.legalBasisPrefix}${row.analysis.legal_basis}`}
              </span>
            ) : null}
          </div>
        ) : null}

        {row.analysis.rag_sources.length > 0 ? (
          <details style={sectionStyle}>
            <summary style={referencesSummaryStyle}>
              {`${TEXT.references} (${row.analysis.rag_sources.length})`}
            </summary>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                marginTop: '12px',
              }}
            >
              {row.analysis.rag_sources.map((source, sourceIndex) => (
                <div key={`${row.localId}-source-${sourceIndex}`} style={referenceStyle}>
                  <div style={referenceHeaderStyle}>
                    {source.doc_type ? (
                      <span style={docTypeBadgeStyle}>
                        {DOC_TYPE_LABELS[source.doc_type]}
                      </span>
                    ) : null}
                    <p style={referenceTitleStyle}>
                      {source.title || `${TEXT.referencePrefix}${sourceIndex + 1}`}
                    </p>
                  </div>
                  <p style={referenceBodyStyle}>{source.content}</p>
                </div>
              ))}
            </div>
          </details>
        ) : null}
      </div>
    );
  };

  const renderStatusContent = (row: ClauseAnalysisRow) => {
    if (row.analysis) {
      return renderSuccessContent(row);
    }

    if (row.taskStatus === 'FAILED') {
      return (
        <InlineFeedback
          kind="error"
          message={getClauseErrorMessage(row.errorCode)}
          size="md"
        />
      );
    }

    if (row.taskId && (isActiveStatus(row.taskStatus) || delayedTaskIds.has(row.taskId))) {
      return (
        <InlineFeedback
          kind="info"
          message={delayedTaskIds.has(row.taskId) ? TEXT.stillProcessing : TEXT.activeDescription}
          size="md"
        />
      );
    }

    return null;
  };

  return (
    <>
    <ModalShell
      title={TEXT.modalTitle}
      description={TEXT.modalDescription}
      onClose={onClose}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {notice ? <InlineFeedback kind={notice.kind} message={notice.message} size="md" /> : null}

        <div style={toolbarStyle}>
          <strong style={{ color: WARM_THEME_COLORS.textMain, fontSize: '15px' }}>
            {TEXT.sectionTitle}
          </strong>
        </div>

        {isLoading ? (
          <div style={loadingCardStyle}>
            <InlineFeedback kind="info" message={TEXT.loading} size="md" />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {rows.map((row, index) => (
              <div key={row.localId} style={rowCardStyle}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={rowHeaderStyle}>
                    <strong style={rowTitleStyle}>{`${TEXT.rowPrefix}${index + 1}`}</strong>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {row.taskStatus ? (
                        <span style={statusBadgeStyle(row.taskStatus)}>
                          {TASK_STATUS_LABELS[row.taskStatus]}
                        </span>
                      ) : null}
                      {rows.length > 1 ? (
                        <button
                          onClick={() => handleRemoveRow(row.localId)}
                          disabled={isBusy}
                          style={iconButtonStyle(isBusy)}
                          title={TEXT.remove}
                        >
                          <Trash2 size={16} />
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <label style={sectionTitleStyle}>{TEXT.inputClause}</label>
                  <textarea
                    value={row.input}
                    onChange={(event) => handleInputChange(row.localId, event)}
                    placeholder={TEXT.placeholder}
                    disabled={isBusy}
                    readOnly={Boolean(row.taskId)}
                    rows={2}
                    maxLength={MAX_CLAUSE_LENGTH}
                    style={textareaStyle(isBusy || Boolean(row.taskId))}
                  />
                  <p style={characterCountStyle}>
                    {`${row.input.length}/${MAX_CLAUSE_LENGTH}`}
                  </p>
                </div>

                {renderStatusContent(row)}
              </div>
            ))}
          </div>
        )}

        <div style={footerStyle}>
          <p style={footerTextStyle}>
            {`${TEXT.footerPrefix}${MAX_CLAUSE_ROWS}${TEXT.footerSuffix}`}
          </p>
          <div style={footerActionsStyle}>
            <button
              onClick={handleAddRow}
              disabled={isBusy || rows.length >= MAX_CLAUSE_ROWS}
              style={secondaryButtonStyle(isBusy || rows.length >= MAX_CLAUSE_ROWS)}
            >
              <Plus size={16} />
              {TEXT.addClause}
            </button>
            <button
              onClick={handleSubmit}
              disabled={isBusy || isRateLimited || !hasInput}
              style={primaryButtonStyle(isBusy || isRateLimited || !hasInput)}
            >
              {isSubmitting ? TEXT.submitLoading : isPolling ? TEXT.pollingLoading : TEXT.submitIdle}
            </button>
          </div>
        </div>
      </div>
    </ModalShell>

    <ConfirmModal
      isOpen={pendingDeleteRowId !== null}
      title={TEXT.deleteConfirmTitle}
      message={TEXT.deleteConfirmMessage}
      confirmLabel={TEXT.deleteConfirmAction}
      confirmVariant="danger"
      onConfirm={handleConfirmDelete}
      onCancel={handleCancelDelete}
    />
    </>
  );
}

function ModalShell({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: WARM_THEME_COLORS.overlay,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '780px',
          maxHeight: '90vh',
          overflow: 'auto',
          borderRadius: WARM_THEME_RADII.xl,
          backgroundColor: WARM_THEME_COLORS.card,
          boxShadow: WARM_THEME_SHADOWS.floating,
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <div style={modalHeaderStyle}>
          <div style={modalHeaderTextStyle}>
            <h2 style={modalTitleStyle}>{title}</h2>
            {description ? (
              <p style={modalDescriptionStyle}>{description}</p>
            ) : null}
          </div>
          <button onClick={onClose} style={closeButtonStyle} title="닫기">
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: '24px' }}>{children}</div>
      </div>
    </div>
  );
}

const modalHeaderStyle = {
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: '12px',
  padding: '20px 24px',
  borderBottom: `1px solid ${WARM_THEME_COLORS.border}`,
} as const;

const modalHeaderTextStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  flex: 1,
  minWidth: 0,
} as const;

const modalTitleStyle = {
  margin: 0,
  fontSize: '20px',
  fontWeight: 700,
  color: WARM_THEME_COLORS.textMain,
} as const;

const modalDescriptionStyle = {
  margin: 0,
  fontSize: '13px',
  lineHeight: 1.6,
  color: WARM_THEME_COLORS.textSub,
} as const;

const closeButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '36px',
  height: '36px',
  borderRadius: WARM_THEME_RADII.pill,
  border: 'none',
  backgroundColor: WARM_THEME_COLORS.cardSoft,
  color: WARM_THEME_COLORS.textSub,
  cursor: 'pointer',
} as const;

const toolbarStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: '12px',
} as const;

const rowCardStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '14px',
  borderRadius: WARM_THEME_RADII.lg,
  border: `1px solid ${WARM_THEME_COLORS.border}`,
  backgroundColor: WARM_THEME_COLORS.card,
  padding: '16px',
} as const;

const rowHeaderStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '12px',
} as const;

const rowTitleStyle = {
  color: WARM_THEME_COLORS.textMain,
  fontSize: '14px',
} as const;

const sectionStyle = {
  borderRadius: WARM_THEME_RADII.md,
  border: `1px solid ${WARM_THEME_COLORS.border}`,
  padding: '14px',
  backgroundColor: WARM_THEME_COLORS.card,
} as const;

const sectionTitleStyle = {
  margin: 0,
  fontSize: '12px',
  fontWeight: 700,
  color: WARM_THEME_COLORS.textMuted,
} as const;

const sectionBodyStyle = {
  margin: '8px 0 0',
  fontSize: '14px',
  lineHeight: 1.7,
  color: WARM_THEME_COLORS.textMain,
  whiteSpace: 'pre-line',
  wordBreak: 'keep-all',
} as const;

const clauseHtmlBodyStyle = {
  ...sectionBodyStyle,
  whiteSpace: 'normal',
} as const;

const metaBadgeStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  borderRadius: WARM_THEME_RADII.pill,
  padding: '6px 10px',
  backgroundColor: WARM_THEME_COLORS.cardSoft,
  color: WARM_THEME_COLORS.textSub,
  fontSize: '12px',
  fontWeight: 600,
} as const;

const loadingCardStyle = {
  borderRadius: WARM_THEME_RADII.lg,
  border: `1px solid ${WARM_THEME_COLORS.border}`,
  backgroundColor: WARM_THEME_COLORS.card,
  padding: '16px',
} as const;

const referenceStyle = {
  borderRadius: WARM_THEME_RADII.md,
  border: `1px solid ${WARM_THEME_COLORS.border}`,
  padding: '12px',
  backgroundColor: WARM_THEME_COLORS.card,
} as const;

const referencesSummaryStyle = {
  cursor: 'pointer',
  fontSize: '12px',
  fontWeight: 700,
  color: WARM_THEME_COLORS.textMuted,
  userSelect: 'none',
} as const;

const referenceHeaderStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  flexWrap: 'wrap',
} as const;

const docTypeBadgeStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  borderRadius: WARM_THEME_RADII.pill,
  padding: '2px 8px',
  backgroundColor: WARM_THEME_COLORS.cardSoft,
  color: WARM_THEME_COLORS.textSub,
  fontSize: '11px',
  fontWeight: 700,
  whiteSpace: 'nowrap',
} as const;

const referenceTitleStyle = {
  margin: 0,
  fontSize: '12px',
  fontWeight: 700,
  color: WARM_THEME_COLORS.textMain,
} as const;

const referenceBodyStyle = {
  margin: '6px 0 0',
  fontSize: '13px',
  lineHeight: 1.6,
  color: WARM_THEME_COLORS.textSub,
  whiteSpace: 'pre-line',
} as const;

const characterCountStyle = {
  margin: 0,
  alignSelf: 'flex-end',
  fontSize: '12px',
  color: WARM_THEME_COLORS.textMuted,
} as const;

const footerStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '12px',
  flexWrap: 'wrap',
} as const;

const footerTextStyle = {
  margin: 0,
  fontSize: '12px',
  lineHeight: 1.6,
  color: WARM_THEME_COLORS.textMuted,
} as const;

const footerActionsStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
} as const;

const textareaStyle = (disabled: boolean) => ({
  width: '100%',
  resize: 'vertical' as const,
  borderRadius: WARM_THEME_RADII.md,
  border: `1px solid ${WARM_THEME_COLORS.border}`,
  padding: '14px',
  boxSizing: 'border-box' as const,
  backgroundColor: disabled ? WARM_THEME_COLORS.cardSoft : WARM_THEME_COLORS.card,
  color: WARM_THEME_COLORS.textMain,
  fontSize: '14px',
  lineHeight: 1.6,
  fontFamily: 'inherit',
  outline: 'none',
});

const primaryButtonStyle = (disabled: boolean) => ({
  padding: '12px 18px',
  borderRadius: WARM_THEME_RADII.md,
  border: 'none',
  backgroundColor: disabled ? WARM_THEME_COLORS.border : WARM_THEME_COLORS.primary,
  color: WARM_THEME_COLORS.white,
  fontSize: '14px',
  fontWeight: 700,
  cursor: disabled ? 'not-allowed' : 'pointer',
});

const secondaryButtonStyle = (disabled: boolean) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '10px 14px',
  borderRadius: WARM_THEME_RADII.md,
  border: `1px solid ${WARM_THEME_COLORS.border}`,
  backgroundColor: WARM_THEME_COLORS.card,
  color: disabled ? WARM_THEME_COLORS.textMuted : WARM_THEME_COLORS.textMain,
  fontSize: '13px',
  fontWeight: 600,
  cursor: disabled ? 'not-allowed' : 'pointer',
});

const iconButtonStyle = (disabled: boolean) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '32px',
  height: '32px',
  borderRadius: WARM_THEME_RADII.pill,
  border: `1px solid ${WARM_THEME_COLORS.border}`,
  backgroundColor: WARM_THEME_COLORS.card,
  color: disabled ? WARM_THEME_COLORS.textMuted : WARM_THEME_COLORS.textSub,
  cursor: disabled ? 'not-allowed' : 'pointer',
});

const statusBadgeStyle = (status: ClauseTaskStatus) => ({
  ...metaBadgeStyle,
  color:
    status === 'FAILED'
      ? WARM_THEME_COLORS.errorText
      : status === 'SUCCESS'
        ? WARM_THEME_COLORS.successText
        : WARM_THEME_COLORS.textSub,
});
