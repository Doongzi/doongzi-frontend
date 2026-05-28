import { type ChangeEvent, type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  analysisAPI,
  pollIssuanceUntilSettled,
  uploadPdfToPresignedUrl,
} from '../../api/analysis';
import type { LegacyDocumentType } from '../../api/checklist';
import type { AnalysisDocumentType, IssuanceTaskStatus } from '../../types/analysis';
import ConfirmModal from './ConfirmModal';
import InlineFeedback from './InlineFeedback';

interface DocumentAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  docType: LegacyDocumentType;
  nestId?: string | null;
  isIssuanceSummaryRefreshing?: boolean;
  currentIssuanceStatus?: IssuanceTaskStatus | null;
  currentTaskId?: string | null;
  // 어떤 경로로든 발급된 성공 파일이 있는지 (SUCCESS 재사용 확인 모달 트리거)
  hasFile?: boolean;
  // 최신 SUCCESS 파일의 presigned 다운로드 URL (부모에서 전달)
  existingFileUrl?: string | null;
  onIssuanceTaskCreated?: (taskId: string, status: IssuanceTaskStatus) => void;
  onIssuanceComplete?: () => void;
}

type Notice = {
  kind: 'success' | 'error' | 'info';
  message: ReactNode;
};

const MANUAL_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;

const DOCUMENT_LABELS: Record<LegacyDocumentType, string> = {
  임대차계약서: '임대차계약서',
  등기부등본: '등기부등본',
  건축물대장: '건축물대장',
};

const DOCUMENT_ISSUANCE_TYPE: Partial<Record<LegacyDocumentType, AnalysisDocumentType>> = {
  등기부등본: 'registry',
  건축물대장: 'ledger',
};

const EXTERNAL_ISSUANCE_INFO: Record<AnalysisDocumentType, { serviceName: string; linkLabel: string; url: string }> = {
  registry: {
    serviceName: '인터넷등기소',
    linkLabel: '인터넷등기소에서 직접 발급하기',
    url: 'https://www.iros.go.kr/index.jsp',
  },
  ledger: {
    serviceName: '세움터',
    linkLabel: '세움터에서 직접 발급하기',
    url: 'https://www.eais.go.kr/',
  },
};

const COLORS = {
  bgCard: '#FFFFFF',
  bgSub: '#F9F7F5',
  primary: '#A68263',
  textMain: '#402211',
  textSub: '#857162',
  border: '#E6D8CC',
  success: '#3B7A57',
  successBg: 'rgba(59, 122, 87, 0.08)',
  successText: '#3B7A57',
  infoBg: 'rgba(120, 144, 156, 0.12)',
  infoText: '#50636F',
  errorBg: 'rgba(140, 7, 7, 0.08)',
  errorText: '#8C0707',
} as const;

const openUrlInNewTab = (url: string) => {
  window.open(url, '_blank', 'noopener,noreferrer');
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

type PendingAction =
  | { kind: 'issue' }
  | { kind: 'upload' };

export default function DocumentAnalysisModal({
  isOpen,
  onClose,
  docType,
  nestId = null,
  isIssuanceSummaryRefreshing = false,
  currentIssuanceStatus = null,
  currentTaskId = null,
  hasFile = false,
  existingFileUrl = null,
  onIssuanceTaskCreated,
  onIssuanceComplete,
}: DocumentAnalysisModalProps) {
  const [isIssuingDocument, setIsIssuingDocument] = useState(false);
  const [isManualUploading, setIsManualUploading] = useState(false);
  const [issuanceTimedOut, setIssuanceTimedOut] = useState(false);
  const [sessionSuccessUrl, setSessionSuccessUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingAction | null>(null);
  const manualUploadInputRef = useRef<HTMLInputElement>(null);
  const issuanceRunRef = useRef(0);
  const completionFiredRef = useRef(false);

  const fireCompletionOnce = () => {
    if (completionFiredRef.current) return;
    completionFiredRef.current = true;
    onIssuanceComplete?.();
  };

  const backendIssuanceType = DOCUMENT_ISSUANCE_TYPE[docType] ?? null;
  const externalIssuanceInfo = backendIssuanceType
    ? EXTERNAL_ISSUANCE_INFO[backendIssuanceType]
    : null;
  const canUseBackendIssuance = Boolean(backendIssuanceType && nestId);
  const canUseIssuanceSummary = !isIssuanceSummaryRefreshing;
  const title = DOCUMENT_LABELS[docType];
  const showAsIssuing = canUseIssuanceSummary && !issuanceTimedOut && isIssuingDocument;
  const isDbPendingIdle =
    canUseIssuanceSummary &&
    !issuanceTimedOut &&
    !isIssuingDocument &&
    !!currentTaskId &&
    (currentIssuanceStatus === 'PENDING' || currentIssuanceStatus === 'PROCESSING');
  // 세션 내 성공이 아직 없을 때만 "최신 task가 FAILED" 를 노출. (세션 내 재시도 성공하면 숨김)
  const showFailedLabel =
    canUseIssuanceSummary &&
    !showAsIssuing &&
    !issuanceTimedOut &&
    !isDbPendingIdle &&
    !sessionSuccessUrl &&
    currentIssuanceStatus === 'FAILED';

  type IssuanceButtonState =
    | 'refreshing'
    | 'idle'
    | 'issuing'
    | 'timedOut'
    | 'dbPending'
    | 'failed';
  const issuanceButtonState: IssuanceButtonState = isIssuanceSummaryRefreshing
    ? 'refreshing'
    : showAsIssuing
      ? 'issuing'
      : issuanceTimedOut
        ? 'timedOut'
        : isDbPendingIdle
          ? 'dbPending'
          : showFailedLabel
            ? 'failed'
            : 'idle';
  const ISSUANCE_BUTTON_LABEL: Record<IssuanceButtonState, string> = {
    refreshing: '상태 확인 중...',
    idle: '자동발급하기',
    issuing: '발급 중...',
    timedOut: '발급 지연 · 재시도',
    dbPending: '발급 상태 확인',
    failed: '자동발급 실패 · 재시도',
  };

  const renderExternalIssuanceLink = () => externalIssuanceInfo ? (
    <a
      href={externalIssuanceInfo.url}
      target="_blank"
      rel="noopener noreferrer"
      style={{ color: COLORS.primary, textDecoration: 'underline', fontWeight: 600 }}
    >
      {externalIssuanceInfo.linkLabel}
    </a>
  ) : null;

  const renderIssuanceFailureMessage = (preservedSuffix = '') => (
    <>
      {title} 발급에 실패했습니다. {renderExternalIssuanceLink()}{preservedSuffix}
    </>
  );

  // 모달 재오픈 시 세션 상태 리셋 (SUCCESS는 리셋, FAILED는 props 기반으로 버튼 라벨에 유지)
  useEffect(() => {
    if (!isOpen) return;
    issuanceRunRef.current += 1;
    completionFiredRef.current = false;
    setIsIssuingDocument(false);
    setIsManualUploading(false);
    setIssuanceTimedOut(false);
    setSessionSuccessUrl(null);
    setNotice(null);
    setPendingConfirm(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (isIssuanceSummaryRefreshing) return;
    if (!currentTaskId || !backendIssuanceType || !nestId) return;
    if (currentIssuanceStatus !== 'PENDING' && currentIssuanceStatus !== 'PROCESSING') return;
    if (isIssuingDocument || issuanceTimedOut) return;

    const runId = issuanceRunRef.current + 1;
    issuanceRunRef.current = runId;
    setIsIssuingDocument(true);

    pollIssuanceUntilSettled(nestId, backendIssuanceType, currentTaskId, {
      intervalMs: 5_000,
      maxAttempts: 36,
      shouldContinue: () => issuanceRunRef.current === runId,
    }).then((status) => {
      if (issuanceRunRef.current !== runId) return;
      const preservedSuffix = hasFile ? ` 기존 ${title} 파일은 그대로 저장돼 있어요.` : '';
      if (!status) {
        setIssuanceTimedOut(true);
        setNotice({
          kind: 'error',
          message: `${title} 발급이 예상보다 오래 걸리고 있어요. 잠시 후 다시 시도해 주세요.${preservedSuffix}`,
        });
        return;
      }
      if (status.status === 'SUCCESS' && status.file_url) {
        setSessionSuccessUrl(status.file_url);
        setNotice({
          kind: 'success',
          message: `${title} 발급이 완료됐습니다. 다운로드 버튼으로 파일을 확인할 수 있어요.`,
        });
        fireCompletionOnce();
        return;
      }
      setNotice({
        kind: 'error',
        message: renderIssuanceFailureMessage(preservedSuffix),
      });
    }).catch((error) => {
      console.error('Auto-resume polling failed:', error);
      if (issuanceRunRef.current === runId) {
        setIssuanceTimedOut(true);
        const preservedSuffix = hasFile ? ` 기존 ${title} 파일은 그대로 저장돼 있어요.` : '';
        setNotice({
          kind: 'error',
          message: `${title} 발급 요청 중 오류가 발생했습니다. 재발급 버튼으로 다시 시도해 주세요.${preservedSuffix}`,
        });
      }
    }).finally(() => {
      if (issuanceRunRef.current === runId) {
        setIsIssuingDocument(false);
      }
    });
  }, [
    isOpen,
    isIssuanceSummaryRefreshing,
    currentTaskId,
    currentIssuanceStatus,
    backendIssuanceType,
    nestId,
  ]);

  if (!isOpen) {
    return null;
  }

  const isBusy = isIssuingDocument || isManualUploading;
  const downloadUrl = sessionSuccessUrl ?? (canUseIssuanceSummary ? existingFileUrl : null) ?? null;
  const canDownload = Boolean(downloadUrl) && (
    Boolean(sessionSuccessUrl) || (canUseIssuanceSummary && hasFile)
  );

  const handleClose = () => {
    onClose();
  };

  const performIssuance = async (force: boolean) => {
    if (!backendIssuanceType || !nestId) {
      setNotice({
        kind: 'error',
        message: `${title} 발급을 요청하려면 먼저 프로필에서 둥지를 선택해 주세요.`,
      });
      return;
    }

    const hadPriorFile = hasFile || sessionSuccessUrl !== null;
    const preservedSuffix = hadPriorFile ? ` 기존 ${title} 파일은 그대로 저장돼 있어요.` : '';

    const runId = issuanceRunRef.current + 1;
    issuanceRunRef.current = runId;
    setIsIssuingDocument(true);
    setIssuanceTimedOut(false);
    setSessionSuccessUrl(null);

    setNotice({
      kind: 'info',
      message: `${title} 자동발급 요청을 접수했습니다. 상태를 확인하는 중이에요.`,
    });

    try {
      const request = await analysisAPI.requestIssuance(nestId, backendIssuanceType, { force });

      if (issuanceRunRef.current !== runId) return;

      onIssuanceTaskCreated?.(request.task_id, request.status);

      // force=false + LEDGER 캐시 히트 등으로 이미 SUCCESS 상태로 반환될 수 있음
      if (request.status === 'SUCCESS') {
        const existingStatus = await analysisAPI.getIssuanceStatus(
          nestId, backendIssuanceType, request.task_id,
        );
        if (issuanceRunRef.current !== runId) return;
        if (existingStatus.file_url) {
          setSessionSuccessUrl(existingStatus.file_url);
          setNotice({
            kind: 'success',
            message: `${title} 발급이 완료됐습니다. 다운로드 버튼으로 파일을 확인할 수 있어요.`,
          });
          fireCompletionOnce();
        } else {
          setNotice({
            kind: 'error',
            message: `${title} 발급 완료 상태이나 파일을 찾을 수 없습니다.`,
          });
        }
        return;
      }

      const status = await pollIssuanceUntilSettled(
        nestId,
        backendIssuanceType,
        request.task_id,
        {
          intervalMs: 5_000,
          maxAttempts: 36,
          shouldContinue: () => issuanceRunRef.current === runId,
        },
      );

      if (issuanceRunRef.current !== runId) return;

      if (!status) {
        setIssuanceTimedOut(true);
        setNotice({
          kind: 'error',
          message: `${title} 발급이 예상보다 오래 걸리고 있어요. 잠시 후 다시 시도해 주세요.${preservedSuffix}`,
        });
        return;
      }

      if (status.status === 'SUCCESS' && status.file_url) {
        setSessionSuccessUrl(status.file_url);
        setNotice({
          kind: 'success',
          message: `${title} 발급이 완료됐습니다. 다운로드 버튼으로 파일을 확인할 수 있어요.`,
        });
        fireCompletionOnce();
        return;
      }

      setNotice({
        kind: 'error',
        message: renderIssuanceFailureMessage(preservedSuffix),
      });
    } catch (error) {
      console.error('Backend issuance request failed:', error);
      if (issuanceRunRef.current === runId) {
        setIssuanceTimedOut(true);
        setNotice({
          kind: 'error',
          message: `${title} 발급 요청 중 오류가 발생했습니다. 재발급 버튼으로 다시 시도해 주세요.${preservedSuffix}`,
        });
      }
    } finally {
      if (issuanceRunRef.current === runId) {
        setIsIssuingDocument(false);
      }
    }
  };

  const handleIssuanceButtonClick = () => {
    if (!canUseBackendIssuance) {
      setNotice({
        kind: 'error',
        message: `${title} 발급을 요청하려면 먼저 프로필에서 둥지를 선택해 주세요.`,
      });
      return;
    }
    if (hasFile || sessionSuccessUrl) {
      setPendingConfirm({ kind: 'issue' });
      return;
    }
    void performIssuance(false);
  };

  const handleManualUploadButtonClick = () => {
    if (!backendIssuanceType || !nestId) {
      setNotice({
        kind: 'error',
        message: '직접 업로드를 하려면 먼저 프로필에서 둥지를 선택해 주세요.',
      });
      return;
    }
    if (hasFile || sessionSuccessUrl) {
      setPendingConfirm({ kind: 'upload' });
      return;
    }
    manualUploadInputRef.current?.click();
  };

  const handleConfirmReplace = () => {
    const pending = pendingConfirm;
    setPendingConfirm(null);
    if (!pending) return;
    if (pending.kind === 'issue') {
      void performIssuance(true);
    } else {
      manualUploadInputRef.current?.click();
    }
  };

  const handleCancelReplace = () => {
    setPendingConfirm(null);
  };

  const handleManualUploadInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    event.target.value = '';

    if (!selectedFile) return;

    if (selectedFile.type !== 'application/pdf') {
      setNotice({ kind: 'error', message: 'PDF 파일만 업로드할 수 있어요.' });
      return;
    }

    if (selectedFile.size > MANUAL_UPLOAD_MAX_BYTES) {
      setNotice({ kind: 'error', message: '파일 크기는 10MB 이하여야 해요.' });
      return;
    }

    void runManualUpload(selectedFile);
  };

  const runManualUpload = async (uploadFile: File) => {
    if (!backendIssuanceType || !nestId) return;

    const runId = issuanceRunRef.current + 1;
    issuanceRunRef.current = runId;
    setIsManualUploading(true);
    setIssuanceTimedOut(false);
    setSessionSuccessUrl(null);
    setNotice({
      kind: 'info',
      message: `${title} PDF를 업로드하는 중이에요.`,
    });

    try {
      const presign = await analysisAPI.createManualUploadUrl(nestId, backendIssuanceType);
      if (issuanceRunRef.current !== runId) return;

      await uploadPdfToPresignedUrl(presign.upload_url, uploadFile);
      if (issuanceRunRef.current !== runId) return;

      const complete = await analysisAPI.completeManualUpload(
        nestId,
        backendIssuanceType,
        presign.s3_key,
      );
      if (issuanceRunRef.current !== runId) return;

      onIssuanceTaskCreated?.(complete.issuance_task_id, complete.status);

      if (complete.status === 'SUCCESS') {
        fireCompletionOnce();

        try {
          const statusData = await analysisAPI.getIssuanceStatus(
            nestId,
            backendIssuanceType,
            complete.issuance_task_id,
          );
          if (issuanceRunRef.current !== runId) return;
          if (statusData.file_url) {
            setSessionSuccessUrl(statusData.file_url);
          }
        } catch (statusError) {
          console.error('Manual upload status refresh failed:', statusError);
        }
      }

      setNotice({
        kind: 'success',
        message: `${title} PDF 등록이 완료됐어요.`,
      });
    } catch (error: any) {
      console.error('Manual upload failed:', error);
      const serverMessage = error?.response?.data?.message as string | undefined;
      setNotice({
        kind: 'error',
        message: serverMessage ?? `${title} 업로드 중 오류가 발생했어요.`,
      });
    } finally {
      if (issuanceRunRef.current === runId) {
        setIsManualUploading(false);
      }
    }
  };

  const renderBackendIssuanceCard = () => {
    if (!backendIssuanceType) {
      return null;
    }

    const issuanceDisabled = !canUseBackendIssuance || isBusy || isIssuanceSummaryRefreshing;
    const uploadDisabled = !canUseBackendIssuance || isBusy || isIssuanceSummaryRefreshing;
    const downloadDisabled = !canDownload || isBusy || isIssuanceSummaryRefreshing;

    return (
      <div
        style={{
          backgroundColor: COLORS.bgSub,
          borderRadius: '10px',
          padding: '16px',
          border: `1px solid ${COLORS.border}`,
        }}
      >
        <h4
          style={{
            fontSize: '15px',
            fontWeight: 700,
            color: COLORS.textMain,
            margin: '0 0 6px',
          }}
        >
          {title} 발급 / 업로드
        </h4>
        <p
          style={{
            fontSize: '13px',
            lineHeight: '1.6',
            color: COLORS.textSub,
            margin: '0 0 16px',
          }}
        >
          {canUseBackendIssuance
            ? `자동발급으로 ${EXTERNAL_ISSUANCE_INFO[backendIssuanceType].serviceName}에서 바로 받거나, 이미 가지고 있는 PDF를 업로드할 수 있어요. 가장 최근 파일은 다운로드로 다시 받을 수 있어요.`
            : '발급을 요청하려면 먼저 둥지를 선택해 주세요.'}
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '8px',
          }}
        >
          <button
            onClick={handleIssuanceButtonClick}
            disabled={issuanceDisabled}
            style={unifiedButtonStyle(issuanceDisabled)}
          >
            {ISSUANCE_BUTTON_LABEL[issuanceButtonState]}
          </button>

          <button
            onClick={handleManualUploadButtonClick}
            disabled={uploadDisabled}
            style={unifiedButtonStyle(uploadDisabled)}
          >
            {isManualUploading ? '업로드 중...' : 'PDF 업로드'}
          </button>

          <input
            ref={manualUploadInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleManualUploadInputChange}
            style={{ display: 'none' }}
          />

          <button
            onClick={() => downloadUrl && openUrlInNewTab(downloadUrl)}
            disabled={downloadDisabled}
            style={unifiedButtonStyle(downloadDisabled)}
          >
            다운로드
          </button>
        </div>

        {/* 발급·업로드·다운로드 버튼 아래에 피드백을 붙인다. 버튼이 없는 임대차계약서 분기는 상단에 유지. */}
        {(notice || issuanceButtonState === 'failed') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
            {notice && (
              <InlineFeedback kind={notice.kind} message={notice.message} size="md" />
            )}
            {issuanceButtonState === 'failed' && !notice && (
              <InlineFeedback
                kind="info"
                size="md"
                message={
                  <>
                    자동발급에 계속해서 실패할 경우{' '}
                    <a
                      href={externalIssuanceInfo?.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: COLORS.primary, textDecoration: 'underline', fontWeight: 600 }}
                    >
                      {externalIssuanceInfo?.linkLabel}
                    </a>
                  </>
                }
              />
            )}
          </div>
        )}
      </div>
    );
  };

  if (!backendIssuanceType) {
    return (
      <ModalShell title={title} onClose={handleClose}>
        {/* 임대차계약서 등 버튼이 없는 안내 전용 화면은 피드백을 상단에 둔다. */}
        {notice && (
          <div style={{ marginBottom: '16px' }}>
            <InlineFeedback kind={notice.kind} message={notice.message} size="md" />
          </div>
        )}
        <div
          style={{
            padding: '18px 20px',
            borderRadius: '10px',
            backgroundColor: COLORS.infoBg,
            color: COLORS.infoText,
            fontSize: '13px',
            lineHeight: '1.6',
          }}
        >
          {title} 기능은 아직 준비 중이에요.
        </div>
      </ModalShell>
    );
  }

  return (
    <>
      <ModalShell title={title} onClose={handleClose}>
        {renderBackendIssuanceCard()}
      </ModalShell>

      <ConfirmModal
        isOpen={pendingConfirm !== null}
        title={`이미 ${title} 이 있어요`}
        message={
          <>
            이미 발급된 {title} 파일이 있어요.
            <br />
            {pendingConfirm?.kind === 'issue'
              ? '새로 자동발급을 받으면 다운로드 파일이 새 문서로 바뀌어요. 계속할까요?'
              : '새 PDF를 업로드하면 다운로드 파일이 업로드한 문서로 바뀌어요. 계속할까요?'}
          </>
        }
        confirmLabel={pendingConfirm?.kind === 'issue' ? '자동발급 진행' : '업로드 진행'}
        onConfirm={handleConfirmReplace}
        onCancel={handleCancelReplace}
      />
    </>
  );
}

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '20px',
      }}
    >
      <div
        style={{
          backgroundColor: COLORS.bgCard,
          borderRadius: '16px',
          width: '100%',
          maxWidth: '560px',
          maxHeight: '90vh',
          overflow: 'auto',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          style={{
            padding: '20px 24px',
            borderBottom: `1px solid ${COLORS.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <h2
            style={{
              fontSize: '18px',
              fontWeight: 700,
              color: COLORS.textMain,
              margin: 0,
            }}
          >
            {title}
          </h2>
          <button
            onClick={onClose}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              border: 'none',
              backgroundColor: COLORS.bgSub,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: COLORS.textSub,
            }}
          >
            <X size={20} />
          </button>
        </div>
        <div style={{ padding: '24px' }}>{children}</div>
      </div>
    </div>
  );
}
