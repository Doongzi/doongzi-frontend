import { type ChangeEvent, type CSSProperties, useEffect, useRef, useState } from 'react';
import {
  analysisAPI,
  pollRegistryReissueIssuanceUntilSettled,
  uploadPdfToPresignedUrl,
} from '../../api/analysis';
import type {
  RegistryReissueReadinessData,
  RegistryReissueStatusData,
} from '../../types/analysis';
import DocumentModalShell from './DocumentModalShell';
import InlineFeedback, { type FeedbackKind } from './InlineFeedback';

type RegistryReissueModalProps = {
  isOpen: boolean;
  onClose: () => void;
  nestId?: string | null;
  sourceStatusId?: string | null;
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

const reissueCardStyle: CSSProperties = {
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

const getReadinessMessage = (readiness: RegistryReissueReadinessData | null) => {
  if (!readiness) return null;
  if (readiness.can_reissue && !readiness.active_task_id) return null;

  switch (readiness.reason) {
    case 'NO_REGISTRY_FILE':
      return '먼저 등기부등본을 발급하거나 PDF를 업로드해 주세요.';
    case 'NO_PREVIOUS_REPORT':
      return '이전 등기부등본 분석 결과가 없어 재발급을 시작할 수 없어요. 먼저 등기부등본 분석을 완료해 주세요.';
    case 'OCR_NOT_READY':
      return '이전 등기부등본 준비가 아직 끝나지 않았어요. 잠시 후 다시 시도해 주세요.';
    case 'SOURCE_STATUS_NOT_ALLOWED':
    case 'SOURCE_STATUS_NOT_FOUND':
      return '이 단계를 확인할 수 없어요. 새로고침 후 다시 시도해 주세요.';
    case 'ACTIVE_REGISTRY_ISSUANCE_EXISTS':
      return '진행 중인 등본 발급이 있어요. 잠시 후 다시 확인해 주세요.';
    default:
      return readiness.active_task_id
        ? '이미 진행 중인 재발급이 있어요.'
        : '재발급을 시작할 수 없어요.';
  }
};

export default function RegistryReissueModal({
  isOpen,
  onClose,
  nestId = null,
  sourceStatusId = null,
  onSettled,
}: RegistryReissueModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const runRef = useRef(0);
  const settledRef = useRef(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [readiness, setReadiness] = useState<RegistryReissueReadinessData | null>(null);
  const [statusData, setStatusData] = useState<RegistryReissueStatusData | null>(null);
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

    if (!nestId || !sourceStatusId) {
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
          setFeedback({
            kind: 'info',
            message: '이미 진행 중인 재발급을 확인하고 있어요.',
          });
          void pollTask(nextReadiness.active_task_id, runId);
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
          message: '재발급을 시작할 수 있는지 확인하지 못했어요. 잠시 후 다시 시도해 주세요.',
        });
      });
  }, [isOpen, nestId, sourceStatusId]);

  if (!isOpen) {
    return null;
  }

  const isBusy = phase === 'loading' || phase === 'requesting' || phase === 'uploading' || phase === 'polling';
  const canStart = Boolean(nestId && sourceStatusId && readiness?.can_reissue);
  const activeTaskSettled =
    statusData?.issuance_status === 'SUCCESS' ||
    statusData?.issuance_status === 'FAILED';
  const canManualUpload = canStart && (!readiness?.active_task_id || activeTaskSettled);
  const canDownload = Boolean(statusData?.file_url);

  const settleStatus = (nextStatus: RegistryReissueStatusData | null) => {
    if (!nextStatus) {
      setPhase('error');
      setFeedback({
        kind: 'error',
        message: '등본 재발급 시간이 예상보다 길어지고 있어요. 잠시 후 다시 확인해 주세요.',
      });
      return;
    }

    setStatusData(nextStatus);

    if (nextStatus.issuance_status === 'FAILED') {
      setPhase('failed');
      setFeedback({ kind: 'error', message: '등본 재발급에 실패했어요. 잠시 후 다시 시도해 주세요.' });
      return;
    }

    if (nextStatus.issuance_status === 'SUCCESS') {
      setPhase('success');
      setFeedback({
        kind: 'success',
        message: '등기부등본 재발급이 완료됐어요. 이제 재발급한 등본으로 변동사항을 확인할 수 있어요.',
      });
      notifySettledOnce();
    }
  };

  async function pollTask(taskId: string, runId: number) {
    setPhase('polling');
    setFeedback({
      kind: 'info',
      message: '등본 재발급 진행 상황을 확인하고 있어요.',
    });

    try {
      const result = await pollRegistryReissueIssuanceUntilSettled(nestId!, taskId, {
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
        message: '재발급 진행 상황을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    }
  }

  const startAutoReissue = async () => {
    if (!nestId || !sourceStatusId || !canStart) return;

    const runId = runRef.current + 1;
    runRef.current = runId;
    setPhase('requesting');
    setFeedback({ kind: 'info', message: '등본 재발급을 요청하고 있어요.' });

    try {
      const task = await analysisAPI.requestRegistryReissue(nestId, sourceStatusId);
      if (runRef.current !== runId) return;
      await pollTask(task.task_id, runId);
    } catch {
      if (runRef.current !== runId) return;
      setPhase('error');
      setFeedback({
        kind: 'error',
        message: '등본 재발급 요청에 실패했어요. 잠시 후 다시 시도해 주세요.',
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


  return (
    <DocumentModalShell title="등기부등본 다시 발급하기" onClose={onClose}>
      <div style={reissueCardStyle}>
        <h4 style={cardTitleStyle}>등기부등본 발급 / 업로드</h4>
        <p style={cardDescriptionStyle}>
          자동발급으로 인터넷등기소에서 다시 받거나, 이미 가지고 있는 최신 PDF를
          업로드할 수 있어요. 완료되면 이 등본을 기준으로 변동사항을 확인해요.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {feedback && (
            <InlineFeedback kind={feedback.kind} message={feedback.message} size="md" />
          )}

          <div style={actionGridStyle}>
            <button
              type="button"
              disabled={!canStart || isBusy}
              onClick={startAutoReissue}
              style={unifiedButtonStyle(!canStart || isBusy)}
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
              disabled={!canDownload || isBusy}
              onClick={() => statusData?.file_url && window.open(statusData.file_url, '_blank', 'noopener,noreferrer')}
              style={unifiedButtonStyle(!canDownload || isBusy)}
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
