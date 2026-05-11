import { type ChangeEvent, type CSSProperties, useEffect, useRef, useState } from 'react';
import { Download, RefreshCw, SearchCheck, Upload, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  analysisAPI,
  pollRegistryReissueUntilSettled,
  uploadPdfToPresignedUrl,
} from '../../api/analysis';
import { nestRegistryLlmReportPath } from '../../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_RADII, WARM_THEME_SHADOWS } from '../../styles/theme';
import type {
  RegistryReissueReadinessData,
  RegistryReissueStatusData,
} from '../../types/analysis';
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
  | 'unchanged'
  | 'changed'
  | 'failed'
  | 'error';

type FeedbackState = {
  kind: FeedbackKind;
  message: string;
};

const COLORS = WARM_THEME_COLORS;
const RADII = WARM_THEME_RADII;
const SHADOWS = WARM_THEME_SHADOWS;
const MANUAL_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;

const shellStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 1000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 20,
  backgroundColor: 'rgba(0, 0, 0, 0.48)',
};

const modalStyle: CSSProperties = {
  width: 'min(560px, 100%)',
  maxHeight: '90vh',
  overflow: 'auto',
  backgroundColor: COLORS.card,
  border: `1px solid ${COLORS.border}`,
  borderRadius: RADII.lg,
  boxShadow: SHADOWS.floating,
};

const headerStyle: CSSProperties = {
  padding: '20px 24px',
  borderBottom: `1px solid ${COLORS.border}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 16,
};

const titleStyle: CSSProperties = {
  margin: 0,
  color: COLORS.textMain,
  fontSize: 18,
  fontWeight: 800,
};

const bodyStyle: CSSProperties = {
  padding: 24,
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
};

const actionGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
  gap: 8,
};

const closeButtonStyle: CSSProperties = {
  width: 34,
  height: 34,
  borderRadius: '50%',
  border: 'none',
  backgroundColor: COLORS.cardSoft,
  color: COLORS.textSub,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
};

const makeButtonStyle = (variant: 'primary' | 'secondary', disabled: boolean): CSSProperties => ({
  minHeight: 44,
  borderRadius: 8,
  border: variant === 'primary' ? 'none' : `1px solid ${COLORS.border}`,
  backgroundColor: disabled ? '#D8D0C8' : variant === 'primary' ? COLORS.primary : COLORS.card,
  color: disabled ? '#FFFFFF' : variant === 'primary' ? '#FFFFFF' : COLORS.textMain,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  padding: '0 14px',
  fontSize: 14,
  fontWeight: 800,
  cursor: disabled ? 'not-allowed' : 'pointer',
});

const getReadinessMessage = (readiness: RegistryReissueReadinessData | null) => {
  if (!readiness) return null;
  if (readiness.can_reissue && !readiness.active_task_id) return null;

  switch (readiness.reason) {
    case 'NO_REGISTRY_FILE':
      return '기준 등본 파일이 없어 재발급 비교를 시작할 수 없습니다.';
    case 'NO_PREVIOUS_REPORT':
      return '기준 등본 분석 리포트가 없어 재발급 비교를 시작할 수 없습니다.';
    case 'OCR_NOT_READY':
      return '기준 등본 OCR 결과가 준비된 뒤 다시 시도해 주세요.';
    case 'SOURCE_STATUS_NOT_ALLOWED':
    case 'SOURCE_STATUS_NOT_FOUND':
      return '재발급을 시작할 체크리스트 항목을 확인할 수 없습니다.';
    case 'ACTIVE_REGISTRY_ISSUANCE_EXISTS':
      return '진행 중인 등본 발급 작업이 있습니다. 잠시 뒤 다시 확인해 주세요.';
    default:
      return readiness.active_task_id
        ? '이미 진행 중인 재발급 작업이 있습니다.'
        : '재발급 비교를 시작할 수 없습니다.';
  }
};

export default function RegistryReissueModal({
  isOpen,
  onClose,
  nestId = null,
  sourceStatusId = null,
  onSettled,
}: RegistryReissueModalProps) {
  const navigate = useNavigate();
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
        message: '재발급을 시작할 체크리스트 항목을 확인할 수 없습니다.',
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
            message: '이미 진행 중인 재발급 작업을 확인하고 있습니다.',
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
          message: '재발급 가능 여부를 확인하지 못했습니다.',
        });
      });
  }, [isOpen, nestId, sourceStatusId]);

  if (!isOpen) {
    return null;
  }

  const isBusy = phase === 'loading' || phase === 'requesting' || phase === 'uploading' || phase === 'polling';
  const canStart = Boolean(nestId && sourceStatusId && readiness?.can_reissue);
  const canManualUpload = canStart && !readiness?.active_task_id;
  const canDownload = Boolean(statusData?.file_url);

  const settleStatus = (nextStatus: RegistryReissueStatusData | null) => {
    if (!nextStatus) {
      setPhase('error');
      setFeedback({
        kind: 'error',
        message: '재발급 비교 시간이 길어지고 있습니다. 잠시 뒤 다시 확인해 주세요.',
      });
      return;
    }

    setStatusData(nextStatus);

    if (nextStatus.issuance_status === 'FAILED') {
      setPhase('failed');
      setFeedback({ kind: 'error', message: '등본 재발급에 실패했습니다.' });
      return;
    }

    if (nextStatus.ocr_status === 'FAILED') {
      setPhase('failed');
      setFeedback({ kind: 'error', message: '업로드된 등본 OCR 처리에 실패했습니다.' });
      return;
    }

    if (nextStatus.change_status === 'FAILED') {
      setPhase('failed');
      setFeedback({ kind: 'error', message: '등본 변동 비교에 실패했습니다.' });
      return;
    }

    if (nextStatus.change_status === 'UNCHANGED') {
      setPhase('unchanged');
      setFeedback({ kind: 'success', message: '기존 등본과 달라진 내용이 없습니다.' });
      notifySettledOnce();
      return;
    }

    if (nextStatus.change_status === 'CHANGED') {
      setPhase('changed');
      setFeedback({ kind: 'info', message: '기존 등본과 달라진 내용이 확인되었습니다.' });
      notifySettledOnce();
    }
  };

  async function pollTask(taskId: string, runId: number) {
    setPhase('polling');
    setFeedback({
      kind: 'info',
      message: '등본 발급과 OCR 결과를 확인하고 있습니다.',
    });

    try {
      const result = await pollRegistryReissueUntilSettled(nestId!, taskId, {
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
        message: '재발급 작업 상태를 확인하지 못했습니다.',
      });
    }
  }

  const startAutoReissue = async () => {
    if (!nestId || !sourceStatusId || !canStart) return;

    const runId = runRef.current + 1;
    runRef.current = runId;
    setPhase('requesting');
    setFeedback({ kind: 'info', message: '등본 재발급을 요청하고 있습니다.' });

    try {
      const task = await analysisAPI.requestRegistryReissue(nestId, sourceStatusId);
      if (runRef.current !== runId) return;
      await pollTask(task.task_id, runId);
    } catch (error: any) {
      if (runRef.current !== runId) return;
      const serverMessage = error?.response?.data?.message as string | undefined;
      setPhase('error');
      setFeedback({
        kind: 'error',
        message: serverMessage ?? '등본 재발급 요청에 실패했습니다.',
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
      setFeedback({ kind: 'error', message: 'PDF 파일만 업로드할 수 있습니다.' });
      return;
    }

    if (selectedFile.size > MANUAL_UPLOAD_MAX_BYTES) {
      setFeedback({ kind: 'error', message: '10MB 이하의 PDF 파일만 업로드할 수 있습니다.' });
      return;
    }

    void runManualUpload(selectedFile);
  };

  const runManualUpload = async (file: File) => {
    if (!nestId || !sourceStatusId) return;

    const runId = runRef.current + 1;
    runRef.current = runId;
    setPhase('uploading');
    setFeedback({ kind: 'info', message: 'PDF를 업로드하고 있습니다.' });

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
    } catch (error: any) {
      if (runRef.current !== runId) return;
      const serverMessage = error?.response?.data?.message as string | undefined;
      setPhase('error');
      setFeedback({
        kind: 'error',
        message: serverMessage ?? 'PDF 업로드에 실패했습니다.',
      });
    }
  };

  const goToAnalysis = () => {
    if (!nestId || !statusData) return;

    const params = new URLSearchParams({
      source: statusData.change_status === 'UNCHANGED' ? 'reissue-unchanged' : 'reissue-changed',
      reissueTaskId: statusData.task_id,
    });

    if (statusData.previous_report_id) {
      params.set('reportId', statusData.previous_report_id);
    }

    navigate(`${nestRegistryLlmReportPath(nestId)}?${params.toString()}`);
  };

  return (
    <div style={shellStyle}>
      <div style={modalStyle} onClick={(event) => event.stopPropagation()}>
        <div style={headerStyle}>
          <h2 style={titleStyle}>등본 재발급 확인</h2>
          <button type="button" onClick={onClose} style={closeButtonStyle}>
            <X size={20} />
          </button>
        </div>

        <div style={bodyStyle}>
          {feedback && (
            <InlineFeedback kind={feedback.kind} message={feedback.message} size="md" />
          )}

          <div style={actionGridStyle}>
            <button
              type="button"
              disabled={!canStart || isBusy}
              onClick={startAutoReissue}
              style={makeButtonStyle('primary', !canStart || isBusy)}
            >
              <RefreshCw size={18} />
              재발급
            </button>

            <button
              type="button"
              disabled={!canManualUpload || isBusy}
              onClick={startManualUpload}
              style={makeButtonStyle('secondary', !canManualUpload || isBusy)}
            >
              <Upload size={18} />
              PDF 업로드
            </button>

            <button
              type="button"
              disabled={!canDownload || isBusy}
              onClick={() => statusData?.file_url && window.open(statusData.file_url, '_blank', 'noopener,noreferrer')}
              style={makeButtonStyle('secondary', !canDownload || isBusy)}
            >
              <Download size={18} />
              최신 등본
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />

          {(phase === 'unchanged' || phase === 'changed') && (
            <button
              type="button"
              onClick={goToAnalysis}
              style={makeButtonStyle('primary', false)}
            >
              <SearchCheck size={18} />
              {phase === 'unchanged' ? '기존 분석 보기' : '최신 등본 분석'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
