import { type ChangeEvent, type CSSProperties, useEffect, useRef, useState } from 'react';
import {
  analysisAPI,
  pollRegistryReissueIssuanceUntilSettled as pollRegistryChangeIssueUntilSettled,
  uploadPdfToPresignedUrl,
} from '../../api/analysis';
import type {
  RegistryReissueReadinessData as RegistryChangeIssueReadinessData,
  RegistryReissueStatusData as RegistryChangeIssueStatusData,
} from '../../types/analysis';
import DocumentModalShell from './DocumentModalShell';
import InlineFeedback, { type FeedbackKind } from './InlineFeedback';

type RegistryChangeIssueModalProps = {
  isOpen: boolean;
  onClose: () => void;
  nestId?: string | null;
  sourceStatusId?: string | null;
  sourceItemKey?: string | null;
  initialTaskId?: string | null;
  onSettled?: () => void;
};

type Phase =
  | 'idle'
  | 'loading'
  | 'requesting'
  | 'uploading'
  | 'polling'
  | 'success'
  | 'failed'
  | 'error';

type FeedbackState = {
  kind: FeedbackKind;
  message: string;
};

const MANUAL_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;

const COLORS = {
  bgSub: '#F9F7F5',
  primary: '#A68263',
  textMain: '#402211',
  textSub: '#857162',
  border: '#E6D8CC',
} as const;

const issueCardStyle: CSSProperties = {
  backgroundColor: COLORS.bgSub,
  borderRadius: '10px',
  padding: '16px',
  border: `1px solid ${COLORS.border}`,
};

const cardTitleStyle: CSSProperties = {
  fontSize: '15px',
  fontWeight: 700,
  color: COLORS.textMain,
  margin: '0 0 6px',
};

const cardDescriptionStyle: CSSProperties = {
  fontSize: '13px',
  lineHeight: '1.6',
  color: COLORS.textSub,
  margin: '0 0 16px',
};

const actionGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
  gap: 8,
};

const unifiedButtonStyle = (disabled: boolean): CSSProperties => ({
  padding: '12px 14px',
  borderRadius: '8px',
  border: 'none',
  backgroundColor: disabled ? '#CCCCCC' : COLORS.primary,
  color: '#FFFFFF',
  fontSize: '13px',
  fontWeight: 600,
  cursor: disabled ? 'not-allowed' : 'pointer',
});

const getReadinessMessage = (readiness: RegistryChangeIssueReadinessData | null) => {
  if (!readiness) return null;
  if (readiness.can_reissue && !readiness.active_task_id) return null;

  switch (readiness.reason) {
    case 'NO_REGISTRY_FILE':
      return '먼저 등기부등본을 발급하거나 PDF를 업로드해 주세요.';
    case 'NO_PREVIOUS_REPORT':
      return '이전 등기부등본 분석 결과가 없어 변동사항 확인을 시작할 수 없어요. 먼저 등기부등본 분석을 완료해 주세요.';
    case 'OCR_NOT_READY':
      return '이전 등기부등본 준비가 아직 끝나지 않았어요. 잠시 후 다시 시도해 주세요.';
    case 'SOURCE_STATUS_NOT_ALLOWED':
    case 'SOURCE_STATUS_NOT_FOUND':
      return '이 단계를 확인할 수 없어요. 새로고침 후 다시 시도해 주세요.';
    case 'ACTIVE_REGISTRY_ISSUANCE_EXISTS':
      return '진행 중인 등본 발급이 있어요. 잠시 후 다시 확인해 주세요.';
    default:
      return readiness.active_task_id
        ? '이미 진행 중인 등본 발급이 있어요.'
        : '등본 발급을 시작할 수 없어요.';
  }
};

export default function RegistryChangeIssueModal({
  isOpen,
  onClose,
  nestId = null,
  sourceStatusId = null,
  sourceItemKey = null,
  initialTaskId = null,
  onSettled,
}: RegistryChangeIssueModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const runRef = useRef(0);
  const settledRef = useRef(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [readiness, setReadiness] = useState<RegistryChangeIssueReadinessData | null>(null);
  const [statusData, setStatusData] = useState<RegistryChangeIssueStatusData | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const notifySettledOnce = () => {
    if (settledRef.current) return;
    settledRef.current = true;
    onSettled?.();
  };

  useEffect(() => {
    if (!isOpen) return;

    const runId = runRef.current + 1;
    runRef.current = runId;
    settledRef.current = false;
    setPhase('loading');
    setReadiness(null);
    setStatusData(null);
    setFeedback(null);

    if (!nestId || (!sourceStatusId && !initialTaskId)) {
      setPhase('error');
      setFeedback({
        kind: 'error',
        message: '이 단계를 확인할 수 없어요. 새로고침 후 다시 시도해 주세요.',
      });
      return;
    }

    if (initialTaskId) {
      void resumeTask(initialTaskId, runId);
      if (sourceStatusId) {
        analysisAPI.getRegistryReissueReadiness(nestId, sourceStatusId)
          .then((nextReadiness) => {
            if (runRef.current !== runId) return;
            setReadiness(nextReadiness);
          })
          .catch(() => {});
      }
      return;
    }

    if (!sourceStatusId) {
      setPhase('error');
      setFeedback({
        kind: 'error',
        message: '이 단계를 확인할 수 없어요. 새로고침 후 다시 시도해 주세요.',
      });
      return;
    }

    analysisAPI.getRegistryReissueReadiness(nestId, sourceStatusId)
      .then((nextReadiness) => {
        if (runRef.current !== runId) return;
        setReadiness(nextReadiness);

        if (nextReadiness.active_task_id) {
          void resumeTask(nextReadiness.active_task_id, runId);
          return;
        }

        setPhase('idle');

        const message = getReadinessMessage(nextReadiness);
        if (message) setFeedback({ kind: 'error', message });
      })
      .catch(() => {
        if (runRef.current !== runId) return;
        setPhase('error');
        setFeedback({
          kind: 'error',
          message: '등본 발급을 시작할 수 있는지 확인하지 못했어요. 잠시 후 다시 시도해 주세요.',
        });
      });
  }, [initialTaskId, isOpen, nestId, sourceStatusId]);

  if (!isOpen) {
    return null;
  }

  const isBusy = phase === 'loading' || phase === 'requesting' || phase === 'uploading' || phase === 'polling';
  const canStart = Boolean(nestId && sourceStatusId && readiness?.can_reissue);
  const activeTaskSettled =
    statusData?.issuance_status === 'SUCCESS' ||
    statusData?.issuance_status === 'FAILED';
  const canAutoIssue = canStart && statusData?.issuance_status !== 'SUCCESS';
  const canManualUpload = canStart && (!readiness?.active_task_id || activeTaskSettled);
  const canDownload = Boolean(statusData?.file_url);

  const settleStatus = (nextStatus: RegistryChangeIssueStatusData | null) => {
    if (!nextStatus) {
      setPhase('error');
      setFeedback({
        kind: 'error',
        message: '등본 발급 시간이 예상보다 길어지고 있어요. 잠시 후 다시 확인해 주세요.',
      });
      return;
    }

    setStatusData(nextStatus);

    if (nextStatus.issuance_status === 'FAILED') {
      setPhase('failed');
      setFeedback({ kind: 'error', message: '등본 발급에 실패했어요. 잠시 후 다시 시도해 주세요.' });
      return;
    }

    if (nextStatus.issuance_status === 'SUCCESS') {
      setPhase('success');
      setFeedback({
        kind: 'success',
        message: '등기부등본 발급이 완료됐어요. 이제 최신 등본으로 변동사항을 확인할 수 있어요.',
      });
      notifySettledOnce();
    }
  };

  async function resumeTask(taskId: string, runId: number) {
    setPhase('loading');
    setFeedback({
      kind: 'info',
      message: '이전에 진행한 등본 발급 상태를 확인하고 있어요.',
    });

    try {
      const status = await analysisAPI.getRegistryReissueStatus(nestId!, taskId);
      if (runRef.current !== runId) return;

      setStatusData(status);

      if (
        status.issuance_status === 'SUCCESS' ||
        status.issuance_status === 'FAILED'
      ) {
        settleStatus(status);
        return;
      }

      await pollTask(taskId, runId);
    } catch {
      if (runRef.current !== runId) return;
      setPhase('error');
      setFeedback({
        kind: 'error',
        message: '등본 발급 상태를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    }
  }

  async function pollTask(taskId: string, runId: number) {
    setPhase('polling');
    setFeedback({
      kind: 'info',
      message: '등본 발급 진행 상황을 확인하고 있어요.',
    });

    try {
      const result = await pollRegistryChangeIssueUntilSettled(nestId!, taskId, {
        intervalMs: 5_000,
        maxAttempts: 36,
        shouldContinue: () => runRef.current === runId,
        onStatus: setStatusData,
      });

      if (runRef.current !== runId) return;
      settleStatus(result);
    } catch {
      if (runRef.current !== runId) return;
      setPhase('error');
      setFeedback({
        kind: 'error',
        message: '등본 발급 진행 상황을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    }
  }

  const startAutoIssue = async () => {
    if (!nestId || !sourceStatusId || !canAutoIssue) return;

    const runId = runRef.current + 1;
    runRef.current = runId;
    setPhase('requesting');
    setFeedback({ kind: 'info', message: '등본 발급을 요청하고 있어요.' });

    try {
      const task = await analysisAPI.requestRegistryReissue(nestId, sourceStatusId);
      if (runRef.current !== runId) return;
      await pollTask(task.task_id, runId);
    } catch {
      if (runRef.current !== runId) return;
      setPhase('error');
      setFeedback({
        kind: 'error',
        message: '등본 발급 요청에 실패했어요. 잠시 후 다시 시도해 주세요.',
      });
    }
  };

  const startManualUpload = () => {
    if (!canManualUpload) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    event.target.value = '';
    if (!selectedFile || !nestId || !sourceStatusId) return;

    if (selectedFile.type !== 'application/pdf') {
      setFeedback({ kind: 'error', message: 'PDF 파일만 업로드할 수 있어요.' });
      return;
    }

    if (selectedFile.size > MANUAL_UPLOAD_MAX_BYTES) {
      setFeedback({ kind: 'error', message: '10MB 이하의 PDF 파일만 업로드할 수 있어요.' });
      return;
    }

    void runManualUpload(selectedFile);
  };

  const runManualUpload = async (file: File) => {
    if (!nestId || !sourceStatusId) return;

    const runId = runRef.current + 1;
    runRef.current = runId;
    setPhase('uploading');
    setFeedback({ kind: 'info', message: 'PDF를 업로드하고 있어요.' });

    try {
      const presign = await analysisAPI.createRegistryReissueManualUploadUrl(
        nestId,
        sourceStatusId,
      );
      if (runRef.current !== runId) return;

      await uploadPdfToPresignedUrl(presign.upload_url, file);
      if (runRef.current !== runId) return;

      const task = await analysisAPI.completeRegistryReissueManualUpload(
        nestId,
        sourceStatusId,
        presign.s3_key,
      );
      if (runRef.current !== runId) return;

      await pollTask(task.task_id, runId);
    } catch {
      if (runRef.current !== runId) return;
      setPhase('error');
      setFeedback({
        kind: 'error',
        message: 'PDF 업로드에 실패했어요. 잠시 후 다시 시도해 주세요.',
      });
    }
  };


  const isFinalIssueFlow = sourceItemKey === 'REGISTRY_FINAL_ISSUE';
  const modalTitle = isFinalIssueFlow
    ? '최종 확인용 등기부등본 발급하기'
    : '등기부등본 다시 발급하기';
  const cardTitle = isFinalIssueFlow
    ? '최종 확인용 등기부등본 발급 / 업로드'
    : '등기부등본 발급 / 업로드';
  const cardDescription = isFinalIssueFlow
    ? '잔금 전 최신 등기부등본을 자동발급하거나, 이미 가지고 있는 최신 PDF를 업로드할 수 있어요. 완료되면 최종 확인 단계에서 변동사항을 확인해요.'
    : '자동발급으로 인터넷등기소에서 다시 받거나, 이미 가지고 있는 최신 PDF를 업로드할 수 있어요. 완료되면 이 등본을 기준으로 변동사항을 확인해요.';

  return (
    <DocumentModalShell title={modalTitle} onClose={onClose}>
      <div style={issueCardStyle}>
        <h4 style={cardTitleStyle}>{cardTitle}</h4>
        <p style={cardDescriptionStyle}>
          {cardDescription}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {feedback && (
            <InlineFeedback kind={feedback.kind} message={feedback.message} size="md" />
          )}

          <div style={actionGridStyle}>
            <button
              type="button"
              disabled={!canAutoIssue || isBusy}
              onClick={startAutoIssue}
              style={unifiedButtonStyle(!canAutoIssue || isBusy)}
            >
              자동발급하기
            </button>

            <button
              type="button"
              disabled={!canManualUpload || isBusy}
              onClick={startManualUpload}
              style={unifiedButtonStyle(!canManualUpload || isBusy)}
            >
              PDF 업로드
            </button>

            <button
              type="button"
              disabled={!canDownload}
              onClick={() => statusData?.file_url && window.open(statusData.file_url, '_blank', 'noopener,noreferrer')}
              style={unifiedButtonStyle(!canDownload)}
            >
              다운로드
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
        </div>
      </div>
    </DocumentModalShell>
  );
}
