import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  analysisAPI,
  pollIssuanceUntilSettled,
  uploadPdfToPresignedUrl,
} from '../../api/analysis';
import type { LegacyDocumentType } from '../../api/checklist';
import type { AnalysisDocumentType, IssuanceTaskStatus } from '../../types/analysis';

interface DocumentAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  docType: LegacyDocumentType;
  nestId?: string | null;
  // 과거 호환용 prop. 현재는 동작에 영향 없음.
  preferredAction?: 'analysis' | 'issuance';
  currentIssuanceStatus?: IssuanceTaskStatus | null;
  currentTaskId?: string | null;
  onIssuanceTaskCreated?: (taskId: string) => void;
  onIssuanceComplete?: () => void;
}

type Notice = {
  kind: 'success' | 'error' | 'info';
  message: string;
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

const COLORS = {
  bgCard: '#FFFFFF',
  bgSub: '#F9F7F5',
  primary: '#A68263',
  textMain: '#402211',
  textSub: '#857162',
  border: '#E6D8CC',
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

export default function DocumentAnalysisModal({
  isOpen,
  onClose,
  docType,
  nestId = null,
  currentIssuanceStatus = null,
  currentTaskId = null,
  onIssuanceTaskCreated,
  onIssuanceComplete,
}: DocumentAnalysisModalProps) {
  const [isIssuingDocument, setIsIssuingDocument] = useState(false);
  const [isManualUploading, setIsManualUploading] = useState(false);
  const [issuanceTimedOut, setIssuanceTimedOut] = useState(false);
  const [issuedDocumentUrl, setIssuedDocumentUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const manualUploadInputRef = useRef<HTMLInputElement>(null);
  const issuanceRunRef = useRef(0);
  const completionFiredRef = useRef(false);

  const fireCompletionOnce = () => {
    if (completionFiredRef.current) return;
    completionFiredRef.current = true;
    onIssuanceComplete?.();
  };

  const backendIssuanceType = DOCUMENT_ISSUANCE_TYPE[docType] ?? null;
  const canUseBackendIssuance = Boolean(backendIssuanceType && nestId);
  const title = DOCUMENT_LABELS[docType];
  const showAsIssuing = !issuanceTimedOut && isIssuingDocument;
  const isDbPendingIdle =
    !issuanceTimedOut &&
    !isIssuingDocument &&
    !!currentTaskId &&
    (currentIssuanceStatus === 'PENDING' || currentIssuanceStatus === 'PROCESSING');

  type IssuanceButtonState = 'idle' | 'issuing' | 'timedOut' | 'dbPending';
  const issuanceButtonState: IssuanceButtonState = showAsIssuing
    ? 'issuing'
    : issuanceTimedOut
      ? 'timedOut'
      : isDbPendingIdle
        ? 'dbPending'
        : 'idle';
  const ISSUANCE_BUTTON_LABEL: Record<IssuanceButtonState, string> = {
    idle: '발급 요청',
    issuing: '발급 중...',
    timedOut: '재발급 요청',
    dbPending: '발급 상태 확인',
  };

  useEffect(() => {
    if (!isOpen) return;
    if (!currentTaskId || !backendIssuanceType || !nestId) return;
    if (isIssuingDocument || issuanceTimedOut) return;
    if (currentIssuanceStatus !== 'PENDING' && currentIssuanceStatus !== 'PROCESSING') return;

    const runId = issuanceRunRef.current + 1;
    issuanceRunRef.current = runId;
    setIsIssuingDocument(true);

    pollIssuanceUntilSettled(nestId, backendIssuanceType, currentTaskId, {
      intervalMs: 5_000,
      maxAttempts: 36,
      shouldContinue: () => issuanceRunRef.current === runId,
    }).then((status) => {
      if (issuanceRunRef.current !== runId) return;
      if (!status) {
        setIssuanceTimedOut(true);
        setNotice({
          kind: 'error',
          message: `${title} 발급 확인이 3분을 초과했어요. 워커 상태를 확인하거나 재발급을 시도해 주세요.`,
        });
        return;
      }
      if (status.status === 'SUCCESS' && status.file_url) {
        setIssuedDocumentUrl(status.file_url);
        setNotice({
          kind: 'success',
          message: `${title} 발급이 완료됐습니다. 발급 문서 열기 버튼으로 파일을 확인할 수 있습니다.`,
        });
        fireCompletionOnce();
        return;
      }
      setNotice({
        kind: 'error',
        message: status.error_code
          ? `${title} 발급에 실패했습니다. 오류 코드: ${status.error_code}`
          : `${title} 발급에 실패했습니다.`,
      });
    }).catch((error) => {
      console.error('Auto-resume polling failed:', error);
      if (issuanceRunRef.current === runId) {
        setIssuanceTimedOut(true);
        setNotice({
          kind: 'error',
          message: `${title} 발급 요청 중 오류가 발생했습니다. 재발급 버튼으로 다시 시도해 주세요.`,
        });
      }
    }).finally(() => {
      if (issuanceRunRef.current === runId) {
        setIsIssuingDocument(false);
      }
    });
  }, [isOpen, currentTaskId, currentIssuanceStatus, backendIssuanceType, nestId]);

  if (!isOpen) {
    return null;
  }

  const isBusy = isIssuingDocument || isManualUploading;

  const resetState = () => {
    issuanceRunRef.current += 1;
    completionFiredRef.current = false;
    setIsIssuingDocument(false);
    setIsManualUploading(false);
    setIssuanceTimedOut(false);
    setIssuedDocumentUrl(null);
    setNotice(null);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleManualUploadButtonClick = () => {
    if (!backendIssuanceType || !nestId) {
      setNotice({
        kind: 'error',
        message: '직접 업로드를 하려면 먼저 프로필에서 둥지를 선택해 주세요.',
      });
      return;
    }
    manualUploadInputRef.current?.click();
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
    setIssuedDocumentUrl(null);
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

      onIssuanceTaskCreated?.(complete.issuance_task_id);

      if (complete.status === 'SUCCESS') {
        const statusData = await analysisAPI.getIssuanceStatus(
          nestId,
          backendIssuanceType,
          complete.issuance_task_id,
        );
        if (issuanceRunRef.current !== runId) return;
        if (statusData.file_url) {
          setIssuedDocumentUrl(statusData.file_url);
        }
        fireCompletionOnce();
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

  const handleRequestIssuance = async () => {
    if (!backendIssuanceType || !nestId) {
      setNotice({
        kind: 'error',
        message: `${title} 발급을 요청하려면 먼저 프로필에서 둥지를 선택해 주세요.`,
      });
      return;
    }

    const runId = issuanceRunRef.current + 1;
    issuanceRunRef.current = runId;
    setIsIssuingDocument(true);
    setIssuedDocumentUrl(null);

    setNotice({
      kind: 'info',
      message: `${title} 백엔드 발급 요청을 접수했습니다. 상태를 확인하는 중입니다.`,
    });

    try {
      const request = await analysisAPI.requestIssuance(nestId, backendIssuanceType);

      if (issuanceRunRef.current !== runId) {
        return;
      }

      onIssuanceTaskCreated?.(request.task_id);

      // 이미 발급 완료된 task를 재사용한 경우 polling 없이 바로 상태 조회
      if (request.status === 'SUCCESS') {
        const existingStatus = await analysisAPI.getIssuanceStatus(
          nestId, backendIssuanceType, request.task_id,
        );
        if (issuanceRunRef.current !== runId) return;
        if (existingStatus.file_url) {
          setIssuedDocumentUrl(existingStatus.file_url);
          setNotice({
            kind: 'success',
            message: `${title} 발급이 완료됐습니다. 발급 문서 열기 버튼으로 파일을 확인할 수 있습니다.`,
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
          onStatus: undefined,
        },
      );

      if (issuanceRunRef.current !== runId) {
        return;
      }

      if (!status) {
        setIssuanceTimedOut(true);
        setNotice({
          kind: 'error',
          message: `${title} 발급 확인이 3분을 초과했어요. 워커 상태를 확인하거나 재발급을 시도해 주세요.`,
        });
        return;
      }

      if (status.status === 'SUCCESS' && status.file_url) {
        setIssuedDocumentUrl(status.file_url);
        setNotice({
          kind: 'success',
          message: `${title} 발급이 완료됐습니다. 발급 문서 열기 버튼으로 파일을 확인할 수 있습니다.`,
        });
        fireCompletionOnce();
        return;
      }

      setNotice({
        kind: 'error',
        message: status.error_code
          ? `${title} 발급에 실패했습니다. 오류 코드: ${status.error_code}`
          : `${title} 발급에 실패했습니다.`,
      });
    } catch (error) {
      console.error('Backend issuance request failed:', error);
      if (issuanceRunRef.current === runId) {
        setIssuanceTimedOut(true);
        setNotice({
          kind: 'error',
          message: `${title} 발급 요청 중 오류가 발생했습니다. 재발급 버튼으로 다시 시도해 주세요.`,
        });
      }
    } finally {
      if (issuanceRunRef.current === runId) {
        setIsIssuingDocument(false);
      }
    }
  };

  const renderNotice = () =>
    notice ? (
      <div
        style={{
          marginBottom: '20px',
          padding: '14px 16px',
          borderRadius: '10px',
          backgroundColor:
            notice.kind === 'success'
              ? COLORS.successBg
              : notice.kind === 'info'
                ? COLORS.infoBg
                : COLORS.errorBg,
          color:
            notice.kind === 'success'
              ? COLORS.successText
              : notice.kind === 'info'
                ? COLORS.infoText
                : COLORS.errorText,
          fontSize: '13px',
          lineHeight: '1.6',
          whiteSpace: 'pre-line',
        }}
      >
        {notice.message}
      </div>
    ) : null;

  const renderBackendIssuanceCard = () => {
    if (!backendIssuanceType) {
      return null;
    }

    return (
      <div
        style={{
          backgroundColor: COLORS.bgSub,
          borderRadius: '10px',
          padding: '16px',
          marginBottom: '20px',
          border: `1px solid ${COLORS.border}`,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: 1, minWidth: '220px' }}>
            <h4
              style={{
                fontSize: '15px',
                fontWeight: '700',
                color: COLORS.textMain,
                margin: '0 0 8px',
              }}
            >
              {title} 자동 발급
            </h4>
            <p
              style={{
                fontSize: '13px',
                lineHeight: '1.6',
                color: COLORS.textSub,
                margin: 0,
              }}
            >
              {canUseBackendIssuance
                ? `버튼을 누르면 정부24에서 ${title}을 자동으로 발급해요. 완료되면 바로 다운로드할 수 있어요.`
                : '발급을 요청하려면 먼저 둥지를 선택해 주세요.'}
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <button
              onClick={() => { setIssuanceTimedOut(false); void handleRequestIssuance(); }}
              disabled={!canUseBackendIssuance || isBusy}
              style={{
                padding: '12px 14px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor:
                  !canUseBackendIssuance || isBusy
                    ? '#CCCCCC'
                    : issuanceButtonState === 'timedOut'
                      ? COLORS.errorText
                      : COLORS.primary,
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: '600',
                cursor: !canUseBackendIssuance || isBusy ? 'not-allowed' : 'pointer',
              }}
            >
              {ISSUANCE_BUTTON_LABEL[issuanceButtonState]}
            </button>

            <button
              onClick={handleManualUploadButtonClick}
              disabled={!canUseBackendIssuance || isBusy}
              style={{
                padding: '12px 14px',
                borderRadius: '8px',
                border: `1px solid ${!canUseBackendIssuance || isBusy ? '#CCCCCC' : COLORS.primary}`,
                backgroundColor: COLORS.bgCard,
                color: !canUseBackendIssuance || isBusy ? '#999999' : COLORS.primary,
                fontSize: '13px',
                fontWeight: '600',
                cursor: !canUseBackendIssuance || isBusy ? 'not-allowed' : 'pointer',
              }}
            >
              {isManualUploading ? '업로드 중...' : '내 PDF 올리기'}
            </button>

            <input
              ref={manualUploadInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleManualUploadInputChange}
              style={{ display: 'none' }}
            />

            {issuedDocumentUrl ? (
              <button
                onClick={() => openUrlInNewTab(issuedDocumentUrl)}
                style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: `1px solid ${COLORS.primary}`,
                  backgroundColor: COLORS.bgCard,
                  color: COLORS.primary,
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                발급 문서 열기
              </button>
            ) : null}
          </div>
        </div>
      </div>
    );
  };

  if (!backendIssuanceType) {
    return (
      <ModalShell title={title} onClose={handleClose}>
        {renderNotice()}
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
    <ModalShell title={title} onClose={handleClose}>
      {renderNotice()}
      {renderBackendIssuanceCard()}
    </ModalShell>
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
      onClick={onClose}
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
