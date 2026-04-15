import { type ChangeEvent, type DragEvent, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle, FileText, Shield, Upload, X } from 'lucide-react';
import { analysisAPI, pollIssuanceUntilSettled } from '../../api/analysis';
import { checklistAPI, type LegacyDocumentType } from '../../api/checklist';
import type {
  AnalysisDocumentType,
  IssuanceTaskStatus,
  RiskGrade,
  ScanResponse,
} from '../../types/analysis';

interface DocumentAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  docType: LegacyDocumentType;
  nestId?: string | null;
  preferredAction?: 'analysis' | 'issuance';
  currentIssuanceStatus?: IssuanceTaskStatus | null;
  currentTaskId?: string | null;
  onIssuanceTaskCreated?: (taskId: string) => void;
}

type Notice = {
  kind: 'success' | 'error' | 'info';
  message: string;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_FILE_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']);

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
  primaryDark: '#8C6F5D',
  textMain: '#402211',
  textSub: '#857162',
  border: '#E6D8CC',
  riskHigh: '#F44336',
  riskMedium: '#FFC107',
  riskLow: '#4CAF50',
  successBg: 'rgba(59, 122, 87, 0.08)',
  successText: '#3B7A57',
  infoBg: 'rgba(120, 144, 156, 0.12)',
  infoText: '#50636F',
  errorBg: 'rgba(140, 7, 7, 0.08)',
  errorText: '#8C0707',
} as const;

const getRiskColor = (grade: RiskGrade) => {
  switch (grade) {
    case 'low':
      return COLORS.riskLow;
    case 'medium':
      return COLORS.riskMedium;
    case 'high':
      return COLORS.riskHigh;
  }
};

const getRiskLabel = (grade: RiskGrade) => {
  switch (grade) {
    case 'low':
      return '낮음';
    case 'medium':
      return '주의';
    case 'high':
      return '위험';
  }
};

const getRiskIcon = (grade: RiskGrade) => {
  switch (grade) {
    case 'low':
      return <Shield size={24} />;
    case 'medium':
    case 'high':
      return <AlertTriangle size={24} />;
  }
};

const validateFile = (selectedFile: File) => {
  if (!ALLOWED_FILE_TYPES.has(selectedFile.type)) {
    return 'PDF, JPG, PNG 형식만 업로드할 수 있습니다.';
  }

  if (selectedFile.size > MAX_FILE_SIZE) {
    return '파일 크기는 10MB 이하여야 합니다.';
  }

  return null;
};

const openUrlInNewTab = (url: string) => {
  window.open(url, '_blank', 'noopener,noreferrer');
};

export default function DocumentAnalysisModal({
  isOpen,
  onClose,
  docType,
  nestId = null,
  preferredAction = 'analysis',
  currentIssuanceStatus = null,
  currentTaskId = null,
  onIssuanceTaskCreated,
}: DocumentAnalysisModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ScanResponse | null>(null);
  const [reportHtml, setReportHtml] = useState<string | null>(null);
  const [isIssuingDocument, setIsIssuingDocument] = useState(false);
  const [issuanceTimedOut, setIssuanceTimedOut] = useState(false);
  const [issuedDocumentUrl, setIssuedDocumentUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const issuanceRunRef = useRef(0);

  const backendIssuanceType = DOCUMENT_ISSUANCE_TYPE[docType] ?? null;
  const canUseBackendIssuance = Boolean(backendIssuanceType && nestId);
  const title = DOCUMENT_LABELS[docType];
  const showAsIssuing = !issuanceTimedOut && isIssuingDocument;
  const isDbPendingIdle =
    !issuanceTimedOut &&
    !isIssuingDocument &&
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

  // 모달 재오픈 시 DB PENDING 상태 + taskId가 있으면 자동으로 폴링 재개
  // (requestIssuance POST 재호출 없이 GET 폴링만)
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

  const isIssuancePreferred = preferredAction === 'issuance';

  const resetState = () => {
    issuanceRunRef.current += 1;
    setFile(null);
    setPreviewUrl(null);
    setIsDragging(false);
    setIsAnalyzing(false);
    setAnalysisResult(null);
    setReportHtml(null);
    setIsIssuingDocument(false);
    setIssuanceTimedOut(false);

    setIssuedDocumentUrl(null);
    setNotice(null);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const setPreviewForFile = (selectedFile: File) => {
    if (selectedFile.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setPreviewUrl((event.target?.result as string) ?? null);
      };
      reader.readAsDataURL(selectedFile);
      return;
    }

    if (selectedFile.type === 'application/pdf') {
      setPreviewUrl('pdf');
      return;
    }

    setPreviewUrl(null);
  };

  const handleFileSelect = (selectedFile: File) => {
    const validationMessage = validateFile(selectedFile);

    if (validationMessage) {
      setNotice({
        kind: 'error',
        message: validationMessage,
      });
      return;
    }

    setFile(selectedFile);
    setPreviewForFile(selectedFile);
    setAnalysisResult(null);
    setReportHtml(null);
    setIssuedDocumentUrl(null);

    setNotice(null);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    const droppedFile = event.dataTransfer.files[0];
    if (droppedFile) {
      handleFileSelect(droppedFile);
    }
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];

    if (selectedFile) {
      handleFileSelect(selectedFile);
    }

    event.target.value = '';
  };

  const handleAnalyze = async () => {
    if (!file) {
      setNotice({
        kind: 'error',
        message: '분석할 문서를 먼저 업로드해 주세요.',
      });
      return;
    }

    setIsAnalyzing(true);
    setNotice(null);
    setReportHtml(null);

    try {
      const result = await checklistAPI.analyzeDocuments([file], docType);
      setAnalysisResult(result);

      if (!result.success) {
        setNotice({
          kind: 'error',
          message: result.message || `${title} 분석 요청에 실패했습니다.`,
        });
        return;
      }

      if (result.result) {
        setReportHtml(result.result);
      }

      setNotice({
        kind: 'info',
        message:
          result.message ||
          `${title} 레거시 분석 응답을 불러왔습니다. 상세 결과는 현재 연결된 범위 안에서만 표시됩니다.`,
      });
    } catch (error: any) {
      console.error('Document analysis request failed:', error);
      setNotice({
        kind: 'error',
        message:
          error?.code === 'ECONNABORTED'
            ? '분석 응답이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.'
            : `${title} 분석 중 오류가 발생했습니다.`,
      });
    } finally {
      setIsAnalyzing(false);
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
            message: `${title} 발급이 이미 완료되어 있습니다. 발급 문서 열기 버튼으로 파일을 확인할 수 있습니다.`,
          });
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

  const renderPreview = () => {
    if (!previewUrl) {
      return null;
    }

    return (
      <div
        style={{
          marginBottom: '20px',
          padding: '16px',
          backgroundColor: COLORS.bgSub,
          borderRadius: '8px',
        }}
      >
        <h4 style={{ fontSize: '14px', fontWeight: '600', color: COLORS.textMain, marginBottom: '12px' }}>
          업로드 미리보기
        </h4>

        {previewUrl === 'pdf' ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '16px',
              backgroundColor: COLORS.bgCard,
              borderRadius: '8px',
            }}
          >
            <FileText size={40} color={COLORS.riskHigh} />
            <div>
              <p style={{ fontSize: '14px', fontWeight: '600', color: COLORS.textMain, margin: '0 0 4px' }}>
                {file?.name}
              </p>
              <p style={{ fontSize: '12px', color: COLORS.textSub, margin: 0 }}>
                {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : ''}
              </p>
            </div>
          </div>
        ) : (
          <img
            src={previewUrl}
            alt={`${title} 미리보기`}
            style={{
              width: '100%',
              maxHeight: '300px',
              objectFit: 'contain',
              borderRadius: '8px',
              backgroundColor: COLORS.bgCard,
            }}
          />
        )}
      </div>
    );
  };

  const renderLegacyStatusBox = () => (
    <div
      style={{
        backgroundColor: COLORS.bgSub,
        borderRadius: '10px',
        padding: '14px 16px',
        marginBottom: '20px',
        fontSize: '13px',
        lineHeight: '1.6',
        color: COLORS.textSub,
      }}
    >
      현재 이 모달의 분석은 레거시 checklist 경계를 사용합니다.
      새 백엔드의 report/export API가 열리기 전까지는 이 상태를 유지합니다.
    </div>
  );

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
              disabled={!canUseBackendIssuance || issuanceButtonState === 'issuing'}
              style={{
                padding: '12px 14px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor:
                  !canUseBackendIssuance || issuanceButtonState === 'issuing'
                    ? '#CCCCCC'
                    : issuanceButtonState === 'timedOut'
                      ? COLORS.errorText
                      : COLORS.primary,
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: '600',
                cursor: !canUseBackendIssuance || issuanceButtonState === 'issuing' ? 'not-allowed' : 'pointer',
              }}
            >
              {ISSUANCE_BUTTON_LABEL[issuanceButtonState]}
            </button>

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

  const renderIssuanceModeGuide = () => {
    if (!isIssuancePreferred || !backendIssuanceType) {
      return null;
    }

    return (
      <div
        style={{
          marginBottom: '20px',
          padding: '14px 16px',
          borderRadius: '10px',
          backgroundColor: COLORS.infoBg,
          color: COLORS.infoText,
          fontSize: '13px',
          lineHeight: '1.6',
        }}
      >
        {canUseBackendIssuance
          ? `${title} 발급 화면입니다. 먼저 발급을 요청하고, 필요하면 아래에서 바로 분석도 이어서 진행할 수 있어요.`
          : `${title} 발급 화면입니다. 발급 요청을 보내려면 먼저 프로필에서 둥지를 선택해 주세요.`}
      </div>
    );
  };

  const renderAnalysisSummary = () => {
    if (!analysisResult) {
      return null;
    }

    return (
      <div
        style={{
          padding: '24px',
          borderRadius: '12px',
          backgroundColor: COLORS.bgSub,
          border: `2px solid ${getRiskColor(analysisResult.analysis.riskGrade)}`,
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: getRiskColor(analysisResult.analysis.riskGrade),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
            }}
          >
            {getRiskIcon(analysisResult.analysis.riskGrade)}
          </div>
          <div>
            <h3
              style={{
                fontSize: '18px',
                fontWeight: '700',
                color: getRiskColor(analysisResult.analysis.riskGrade),
                margin: '0 0 4px',
              }}
            >
              {getRiskLabel(analysisResult.analysis.riskGrade)}
            </h3>
            <p style={{ fontSize: '14px', color: COLORS.textSub, margin: 0 }}>
              {title} 레거시 분석 결과
            </p>
          </div>
        </div>

        <div
          style={{
            padding: '16px',
            borderRadius: '8px',
            backgroundColor: COLORS.bgCard,
            marginBottom: analysisResult.analysis.issues.length > 0 ? '16px' : 0,
          }}
        >
          <h4 style={{ fontSize: '14px', fontWeight: '600', color: COLORS.textMain, marginBottom: '8px' }}>
            요약
          </h4>
          <p style={{ fontSize: '14px', color: '#424242', lineHeight: '1.6', margin: 0 }}>
            {analysisResult.analysis.summary}
          </p>
        </div>

        {analysisResult.analysis.issues.length > 0 ? (
          <div>
            <h4 style={{ fontSize: '14px', fontWeight: '600', color: COLORS.textMain, marginBottom: '12px' }}>
              확인이 필요한 항목
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {analysisResult.analysis.issues.map((issue, index) => (
                <div
                  key={`${issue.title}-${index}`}
                  style={{
                    padding: '12px',
                    borderRadius: '8px',
                    backgroundColor: COLORS.bgCard,
                    borderLeft: `3px solid ${
                      issue.severity === 'danger' ? COLORS.riskHigh : COLORS.riskMedium
                    }`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    {issue.severity === 'danger' ? (
                      <AlertTriangle
                        size={16}
                        color={COLORS.riskHigh}
                        style={{ marginTop: '2px', flexShrink: 0 }}
                      />
                    ) : (
                      <CheckCircle
                        size={16}
                        color={COLORS.riskMedium}
                        style={{ marginTop: '2px', flexShrink: 0 }}
                      />
                    )}
                    <div style={{ flex: 1 }}>
                      <p
                        style={{
                          fontSize: '13px',
                          fontWeight: '600',
                          color: COLORS.textMain,
                          margin: '0 0 4px',
                        }}
                      >
                        {issue.title}
                      </p>
                      <p
                        style={{
                          fontSize: '12px',
                          color: COLORS.textSub,
                          lineHeight: '1.5',
                          margin: 0,
                        }}
                      >
                        {issue.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  };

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
      onClick={handleClose}
    >
      {reportHtml ? (
        <div
          style={{
            backgroundColor: COLORS.bgCard,
            borderRadius: '16px',
            width: '100%',
            maxWidth: '900px',
            height: '90vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <div
            style={{
              padding: '16px 24px',
              borderBottom: `1px solid ${COLORS.border}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexShrink: 0,
            }}
          >
            <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0, color: COLORS.textMain }}>
              {title} 분석 리포트
            </h2>
            <button onClick={handleClose} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
              <X size={24} color={COLORS.textSub} />
            </button>
          </div>

          <div style={{ padding: '16px 24px 0', flexShrink: 0 }}>
            {renderNotice()}
            {renderLegacyStatusBox()}
          </div>

          <div style={{ flex: 1, overflow: 'hidden' }}>
            <iframe
              srcDoc={reportHtml}
              sandbox=""
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: '#f9f9f9',
              }}
              title="Analysis Report"
            />
          </div>

        </div>
      ) : (
        <div
          style={{
            backgroundColor: COLORS.bgCard,
            borderRadius: '16px',
            width: '100%',
            maxWidth: '700px',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <div
            style={{
              padding: '24px',
              borderBottom: `1px solid ${COLORS.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h2 style={{ fontSize: '20px', fontWeight: '700', color: COLORS.textMain, margin: 0 }}>
              {title} 분석
            </h2>
            <button
              onClick={handleClose}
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

          <div style={{ padding: '24px' }}>
            {renderNotice()}
            {renderIssuanceModeGuide()}
            {isIssuancePreferred ? renderBackendIssuanceCard() : null}

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: `2px dashed ${isDragging ? COLORS.primary : COLORS.border}`,
                borderRadius: '12px',
                padding: '40px 20px',
                textAlign: 'center',
                cursor: 'pointer',
                backgroundColor: isDragging ? COLORS.bgSub : '#FAFAFA',
                transition: 'all 0.2s',
                marginBottom: '20px',
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileInputChange}
                style={{ display: 'none' }}
              />

              <Upload size={48} color={isDragging ? COLORS.primary : '#CCCCCC'} style={{ margin: '0 auto 16px' }} />

              <p style={{ fontSize: '16px', fontWeight: '600', color: COLORS.textMain, margin: '0 0 8px' }}>
                {file ? file.name : '문서를 드래그하거나 클릭해서 선택해 주세요'}
              </p>

              <p style={{ fontSize: '13px', color: COLORS.textSub, margin: 0 }}>
                PDF, JPG, PNG, 최대 10MB
              </p>
            </div>

            {renderPreview()}
            {renderLegacyStatusBox()}
            {!isIssuancePreferred ? renderBackendIssuanceCard() : null}

            {file && !analysisResult ? (
              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                style={{
                  width: '100%',
                  padding: '14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: isAnalyzing ? '#CCCCCC' : COLORS.primary,
                  color: '#FFFFFF',
                  fontSize: '15px',
                  fontWeight: '600',
                  cursor: isAnalyzing ? 'not-allowed' : 'pointer',
                  marginBottom: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                {isAnalyzing ? (
                  <>
                    <div
                      style={{
                        width: '16px',
                        height: '16px',
                        border: '2px solid #FFFFFF',
                        borderTopColor: 'transparent',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite',
                      }}
                    />
                    <span>문서를 분석하고 있습니다...</span>
                  </>
                ) : (
                  '문서 분석 시작'
                )}
              </button>
            ) : null}

            {renderAnalysisSummary()}
          </div>

          <style>{`
            @keyframes spin {
              to { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      )}
    </div>
  );
}
