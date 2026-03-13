import { type ChangeEvent, type DragEvent, useRef, useState } from 'react';
import { analysisAPI } from '../../api/analysis';
import { AlertTriangle, CheckCircle, Download, FileText, Mail, Shield, Upload, X } from 'lucide-react';
import { checklistAPI } from '../../api/checklist';
import { env } from '../../config/env';
import type {
  AnalysisDocumentType,
  IssuanceStatusData,
  RiskGrade,
  ScanResponse,
} from '../../types/analysis';

type LegacyDocumentType = '임대차계약서' | '등기부등본' | '건축물대장';

interface DocumentAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  docType: LegacyDocumentType;
}

type Notice = {
  kind: 'success' | 'error' | 'info';
  message: string;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_FILE_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']);
const ISSUANCE_POLL_INTERVAL_MS = 2000;
const ISSUANCE_MAX_POLL_ATTEMPTS = 15;

const DOCUMENT_LABELS: Record<LegacyDocumentType, string> = {
  임대차계약서: '임대차계약서',
  등기부등본: '등기부등본',
  건축물대장: '건축물대장',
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

const DOCUMENT_ISSUANCE_TYPE: Partial<Record<LegacyDocumentType, AnalysisDocumentType>> = {
  등기부등본: 'registry',
  건축물대장: 'ledger',
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function DocumentAnalysisModal({
  isOpen,
  onClose,
  docType,
}: DocumentAnalysisModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ScanResponse | null>(null);
  const [reportHtml, setReportHtml] = useState<string | null>(null);
  const [fileKey, setFileKey] = useState<string | null>(null);
  const [isIssuingDocument, setIsIssuingDocument] = useState(false);
  const [issuanceStatus, setIssuanceStatus] = useState<IssuanceStatusData | null>(null);
  const [issuedDocumentUrl, setIssuedDocumentUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const issuanceRunRef = useRef(0);

  if (!isOpen) {
    return null;
  }

  const title = DOCUMENT_LABELS[docType];
  const backendIssuanceType = DOCUMENT_ISSUANCE_TYPE[docType] ?? null;
  const canUseBackendIssuance = Boolean(backendIssuanceType && env.devNestId);

  const resetState = () => {
    issuanceRunRef.current += 1;
    setFile(null);
    setPreviewUrl(null);
    setIsDragging(false);
    setIsAnalyzing(false);
    setAnalysisResult(null);
    setReportHtml(null);
    setFileKey(null);
    setIsIssuingDocument(false);
    setIssuanceStatus(null);
    setIssuedDocumentUrl(null);
    setNotice(null);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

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
    if (!ALLOWED_FILE_TYPES.has(selectedFile.type)) {
      setNotice({
        kind: 'error',
        message: 'PDF, JPG, PNG 형식만 업로드할 수 있습니다.',
      });
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setNotice({
        kind: 'error',
        message: '파일 크기는 10MB 이하만 업로드할 수 있습니다.',
      });
      return;
    }

    setFile(selectedFile);
    setAnalysisResult(null);
    setReportHtml(null);
    setFileKey(null);
    setNotice(null);
    setPreviewForFile(selectedFile);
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
    setFileKey(null);

    try {
      const result = await checklistAPI.analyzeDocuments([file], docType);
      setAnalysisResult(result);

      if (!result.success) {
        setNotice({
          kind: 'error',
          message: result.message || '문서 분석에 실패했습니다.',
        });
        return;
      }

      if (result.result) {
        setReportHtml(result.result);
      }

      if (result.fileKey) {
        setFileKey(result.fileKey);
      }

      if (!result.result) {
        setNotice({
          kind: 'success',
          message: result.message || '문서 분석 결과를 불러왔습니다.',
        });
      }
    } catch (error: any) {
      console.error('Document analysis request failed:', error);
      setNotice({
        kind: 'error',
        message:
          error?.code === 'ECONNABORTED'
            ? '분석 응답이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.'
            : '문서 분석 중 오류가 발생했습니다.',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const pollIssuanceStatus = async (
    nestId: string,
    documentType: AnalysisDocumentType,
    taskId: string,
    runId: number,
  ) => {
    for (let attempt = 0; attempt < ISSUANCE_MAX_POLL_ATTEMPTS; attempt += 1) {
      const status = await analysisAPI.getIssuanceStatus(nestId, documentType, taskId);

      if (issuanceRunRef.current !== runId) {
        return null;
      }

      setIssuanceStatus(status);

      if (status.status === 'SUCCESS' || status.status === 'FAILED') {
        return status;
      }

      await wait(ISSUANCE_POLL_INTERVAL_MS);
    }

    return null;
  };

  const handleRequestIssuance = async () => {
    if (!backendIssuanceType || !env.devNestId) {
      setNotice({
        kind: 'error',
        message: '개발용 nestId가 설정되지 않아 백엔드 발급 테스트를 실행할 수 없습니다.',
      });
      return;
    }

    const runId = issuanceRunRef.current + 1;
    issuanceRunRef.current = runId;
    setIsIssuingDocument(true);
    setIssuedDocumentUrl(null);
    setIssuanceStatus(null);
    setNotice({
      kind: 'info',
      message: `${title} 백엔드 발급 요청을 접수했고 상태를 확인하는 중입니다.`,
    });

    try {
      const request = await analysisAPI.requestIssuance(env.devNestId, backendIssuanceType);

      if (issuanceRunRef.current !== runId) {
        return;
      }

      setIssuanceStatus({
        task_id: request.task_id,
        status: request.status,
        file_url: null,
        error_code: null,
      });

      const status = await pollIssuanceStatus(env.devNestId, backendIssuanceType, request.task_id, runId);

      if (issuanceRunRef.current !== runId) {
        return;
      }

      if (!status) {
        setNotice({
          kind: 'error',
          message: '백엔드 발급 상태 확인 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.',
        });
        return;
      }

      if (status.status === 'SUCCESS' && status.file_url) {
        setIssuedDocumentUrl(status.file_url);
        setNotice({
          kind: 'success',
          message: `${title} 발급이 완료되었습니다. 아래 버튼에서 파일을 열 수 있습니다.`,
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
      setNotice({
        kind: 'error',
        message: `${title} 백엔드 발급 요청 중 오류가 발생했습니다.`,
      });
    } finally {
      if (issuanceRunRef.current === runId) {
        setIsIssuingDocument(false);
      }
    }
  };

  const handleDownloadPDF = async () => {
    if (!analysisResult) {
      setNotice({
        kind: 'error',
        message: '분석 결과가 있어야 PDF를 저장할 수 있습니다.',
      });
      return;
    }

    try {
      const result = await checklistAPI.exportAnalysisPDF(
        analysisResult.analysis || analysisResult,
        fileKey || undefined,
      );

      if (result.success && result.downloadUrl) {
        window.open(result.downloadUrl, '_blank');
        setNotice({
          kind: 'success',
          message: 'PDF 저장 링크를 열었습니다.',
        });
        return;
      }

      setNotice({
        kind: 'error',
        message: result.message || 'PDF 저장에 실패했습니다.',
      });
    } catch (error) {
      console.error('PDF download failed:', error);
      setNotice({
        kind: 'error',
        message: 'PDF 저장 중 오류가 발생했습니다.',
      });
    }
  };

  const handleSendEmail = async () => {
    if (!analysisResult) {
      setNotice({
        kind: 'error',
        message: '분석 결과가 있어야 메일로 보낼 수 있습니다.',
      });
      return;
    }

    try {
      const result = await checklistAPI.sendAnalysisEmail(
        analysisResult.analysis || analysisResult,
        fileKey || undefined,
      );

      setNotice({
        kind: result.success ? 'success' : 'error',
        message:
          result.message || (result.success ? '메일 발송 요청을 완료했습니다.' : '메일 발송에 실패했습니다.'),
      });
    } catch (error) {
      console.error('Analysis email request failed:', error);
      setNotice({
        kind: 'error',
        message: '메일 발송 중 오류가 발생했습니다.',
      });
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

  const renderActionButtons = () =>
    analysisResult ? (
      <div
        style={{
          display: 'flex',
          gap: '12px',
          marginTop: '20px',
        }}
      >
        <button
          onClick={handleDownloadPDF}
          style={{
            flex: 1,
            padding: '12px',
            borderRadius: '8px',
            border: `1px solid ${COLORS.primary}`,
            backgroundColor: COLORS.bgCard,
            color: COLORS.primary,
            fontSize: '15px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          <Download size={18} />
          PDF 저장
        </button>
        <button
          onClick={handleSendEmail}
          style={{
            flex: 1,
            padding: '12px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: COLORS.primary,
            color: '#FFFFFF',
            fontSize: '15px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          <Mail size={18} />
          메일 보내기
        </button>
      </div>
    ) : null;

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

          <div style={{ padding: '16px 24px 0', flexShrink: 0 }}>{renderNotice()}</div>

          <div style={{ flex: 1, overflow: 'hidden' }}>
            <iframe
              srcDoc={reportHtml}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: '#f9f9f9',
              }}
              title="Analysis Report"
            />
          </div>

          <div
            style={{
              padding: '16px 24px',
              borderTop: `1px solid ${COLORS.border}`,
              backgroundColor: COLORS.bgCard,
              flexShrink: 0,
            }}
          >
            {renderActionButtons()}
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

              <p style={{ fontSize: '13px', color: COLORS.textSub, margin: 0 }}>PDF, JPG, PNG, 최대 10MB</p>
            </div>

            {previewUrl ? (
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
                    alt="문서 미리보기"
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
            ) : null}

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
              현재는 레거시 문서 분석 경로를 사용 중입니다. 문서 종류에 따라 결과 형식이 다를 수 있고,
              리포트 생성이나 메일 발송이 지연될 수 있습니다.
            </div>

            {backendIssuanceType ? (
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
                      백엔드 발급 테스트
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
                        ? 'dev용 nestId가 설정되어 있으면 새 백엔드 발급 API로 문서 발급과 상태 조회를 테스트할 수 있습니다.'
                        : 'VITE_DEV_NEST_ID가 설정되지 않아 새 백엔드 발급 테스트는 아직 실행할 수 없습니다.'}
                    </p>
                    {issuanceStatus ? (
                      <div
                        style={{
                          marginTop: '12px',
                          fontSize: '12px',
                          lineHeight: '1.6',
                          color: COLORS.textSub,
                        }}
                      >
                        <div>작업 상태: {issuanceStatus.status}</div>
                        <div>task_id: {issuanceStatus.task_id}</div>
                      </div>
                    ) : null}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <button
                      onClick={handleRequestIssuance}
                      disabled={!canUseBackendIssuance || isIssuingDocument}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor:
                          !canUseBackendIssuance || isIssuingDocument ? '#CCCCCC' : COLORS.primary,
                        color: '#FFFFFF',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor:
                          !canUseBackendIssuance || isIssuingDocument ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {isIssuingDocument ? '발급 상태 확인 중...' : '백엔드 발급 요청'}
                    </button>

                    {issuedDocumentUrl ? (
                      <button
                        onClick={() => window.open(issuedDocumentUrl, '_blank')}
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
            ) : null}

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

            {analysisResult && !reportHtml ? (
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
                    <p style={{ fontSize: '14px', color: COLORS.textSub, margin: 0 }}>{title} 분석 결과</p>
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

                {renderActionButtons()}
              </div>
            ) : null}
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
