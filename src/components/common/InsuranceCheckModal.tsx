import { type ReactNode, useMemo, useRef, useState } from 'react';
import { formatNumberWithCommas, getKoreanCurrencyLabel } from '../../utils/currency';
import {
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Shield,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { analysisAPI, pollIssuanceUntilSettled } from '../../api/analysis';
import { checklistAPI } from '../../api/checklist';
import type { AnalysisDocumentType, IssuanceStatusData, IssuanceTaskStatus } from '../../types/analysis';
import type { InsuranceCheckItem } from '../../types/checklist';

interface InsuranceCheckModalProps {
  isOpen: boolean;
  nestId: string | null;
  onClose: () => void;
}

type Notice = {
  kind: 'success' | 'error' | 'info';
  message: ReactNode;
};

type InsuranceDocumentType = 'registry' | 'building';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_FILE_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']);

const COLORS = {
  bgCard: '#FFFFFF',
  bgSub: '#F9F7F5',
  primary: '#A68263',
  textMain: '#402211',
  textSub: '#857162',
  textLight: '#999999',
  border: '#E6D8CC',
  riskLow: '#4CAF50',
  successBg: 'rgba(59, 122, 87, 0.08)',
  successText: '#3B7A57',
  infoBg: 'rgba(120, 144, 156, 0.12)',
  infoText: '#50636F',
  errorBg: 'rgba(140, 7, 7, 0.08)',
  errorText: '#8C0707',
} as const;

const DOCUMENT_LABELS: Record<InsuranceDocumentType, string> = {
  registry: '등기부등본',
  building: '건축물대장',
};

const EXTERNAL_ISSUANCE_INFO: Record<InsuranceDocumentType, { linkLabel: string; url: string }> = {
  registry: { linkLabel: '인터넷등기소에서 직접 발급하기', url: 'https://www.iros.go.kr/index.jsp' },
  building: { linkLabel: '세움터에서 직접 발급하기', url: 'https://www.eais.go.kr/' },
};

const DOCUMENT_ISSUANCE_TYPE = {
  registry: 'registry',
  building: 'ledger',
} as const satisfies Record<InsuranceDocumentType, AnalysisDocumentType>;

const ISSUED_FILE_NAME: Record<InsuranceDocumentType, string> = {
  registry: 'registry-issued.pdf',
  building: 'ledger-issued.pdf',
};

const ISSUANCE_STATUS_LABELS: Record<IssuanceTaskStatus, string> = {
  PENDING: '대기 중',
  PROCESSING: '처리 중',
  SUCCESS: '완료',
  FAILED: '실패',
};

const validateFile = (file: File) => {
  if (!ALLOWED_FILE_TYPES.has(file.type)) {
    return 'PDF, JPG, PNG 파일만 업로드할 수 있습니다.';
  }

  if (file.size > MAX_FILE_SIZE) {
    return '파일 크기는 10MB 이하여야 합니다.';
  }

  return null;
};

const getStatusLabel = (status?: IssuanceTaskStatus | null) =>
  status ? ISSUANCE_STATUS_LABELS[status] : '대기 전';

const renderExternalIssuanceLink = (type: InsuranceDocumentType) => (
  <a
    href={EXTERNAL_ISSUANCE_INFO[type].url}
    target="_blank"
    rel="noopener noreferrer"
    style={{ color: COLORS.primary, textDecoration: 'underline', fontWeight: 600 }}
  >
    {EXTERNAL_ISSUANCE_INFO[type].linkLabel}
  </a>
);

const renderIssuanceFailureMessage = (type: InsuranceDocumentType, prefix: string) => (
  <>
    {prefix} {renderExternalIssuanceLink(type)}
  </>
);

export default function InsuranceCheckModal({
  isOpen,
  nestId,
  onClose,
}: InsuranceCheckModalProps) {
  const [deposit, setDeposit] = useState('');
  const [registryFile, setRegistryFile] = useState<File | null>(null);
  const [buildingFile, setBuildingFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [checkItems, setCheckItems] = useState<InsuranceCheckItem[] | null>(null);
  const [showPassItems, setShowPassItems] = useState(false);
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [currentReviewIndex, setCurrentReviewIndex] = useState(0);
  const [reviewAnswers, setReviewAnswers] = useState<Map<number, boolean>>(new Map());
  const [issuanceStatus, setIssuanceStatus] = useState<
    Partial<Record<InsuranceDocumentType, IssuanceStatusData>>
  >({});
  const [isIssuing, setIsIssuing] = useState<Record<InsuranceDocumentType, boolean>>({
    registry: false,
    building: false,
  });
  const [issuanceTimedOut, setIssuanceTimedOut] = useState<Record<InsuranceDocumentType, boolean>>({
    registry: false,
    building: false,
  });
  const [notice, setNotice] = useState<Notice | null>(null);
  const issuanceRunRef = useRef(0);

  const failItems = useMemo(
    () => checkItems?.filter((item) => item.verdict === 'FAIL') ?? [],
    [checkItems],
  );
  const reviewItems = useMemo(
    () => checkItems?.filter((item) => item.verdict === 'REVIEW_REQUIRED') ?? [],
    [checkItems],
  );
  const passItems = useMemo(
    () => checkItems?.filter((item) => item.verdict === 'PASS') ?? [],
    [checkItems],
  );

  if (!isOpen) {
    return null;
  }

  const currentReviewItem = reviewItems[currentReviewIndex] ?? null;
  const hasFail = failItems.length > 0;
  const hasReview = reviewItems.length > 0;

  const resetState = () => {
    issuanceRunRef.current += 1;
    setDeposit('');
    setRegistryFile(null);
    setBuildingFile(null);
    setIsAnalyzing(false);
    setCheckItems(null);
    setShowPassItems(false);
    setIsReviewMode(false);
    setCurrentReviewIndex(0);
    setReviewAnswers(new Map());
    setIssuanceStatus({});
    setIsIssuing({
      registry: false,
      building: false,
    });
    setIssuanceTimedOut({
      registry: false,
      building: false,
    });
    setNotice(null);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileSelect = (file: File, type: InsuranceDocumentType) => {
    const validationMessage = validateFile(file);

    if (validationMessage) {
      setNotice({
        kind: 'error',
        message: validationMessage,
      });
      return;
    }

    setNotice(null);

    if (type === 'registry') {
      setRegistryFile(file);
      return;
    }

    setBuildingFile(file);
  };

  const loadIssuedFile = async (fileUrl: string, type: InsuranceDocumentType) => {
    const response = await fetch(fileUrl);

    if (!response.ok) {
      throw new Error(`Failed to download issued file: ${response.status}`);
    }

    const blob = await response.blob();
    const file = new File([blob], ISSUED_FILE_NAME[type], {
      type: blob.type || 'application/pdf',
    });

    handleFileSelect(file, type);
  };

  const handleIssueFile = async (type: InsuranceDocumentType) => {
    if (!nestId) {
      setNotice({
        kind: 'error',
        message: '둥지가 선택되지 않아 문서 발급 기능을 사용할 수 없습니다.',
      });
      return;
    }

    const runId = issuanceRunRef.current + 1;
    issuanceRunRef.current = runId;

    setIsIssuing((prev) => ({ ...prev, [type]: true }));
    setIssuanceTimedOut((prev) => ({ ...prev, [type]: false }));
    setIssuanceStatus((prev) => ({ ...prev, [type]: undefined }));
    setNotice({
      kind: 'info',
      message: `${DOCUMENT_LABELS[type]} 발급을 요청했습니다. 이 기능은 dev 테스트용 보조 흐름이며, 성공하면 현재 업로드 슬롯에 파일을 채웁니다.`,
    });

    try {
      const documentType = DOCUMENT_ISSUANCE_TYPE[type];
      const request = await analysisAPI.requestIssuance(nestId, documentType);

      if (issuanceRunRef.current !== runId) {
        return;
      }

      setIssuanceStatus((prev) => ({
        ...prev,
        [type]: {
          task_id: request.task_id,
          status: request.status,
          file_url: null,
          error_code: null,
        },
      }));

      const status = await pollIssuanceUntilSettled(nestId, documentType, request.task_id, {
        intervalMs: 5_000,
        maxAttempts: 36,
        shouldContinue: () => issuanceRunRef.current === runId,
        onStatus: (nextStatus) => {
          setIssuanceStatus((prev) => ({
            ...prev,
            [type]: nextStatus,
          }));
        },
      });

      if (issuanceRunRef.current !== runId) {
        return;
      }

      if (!status) {
        setIssuanceTimedOut((prev) => ({ ...prev, [type]: true }));
        setNotice({
          kind: 'error',
          message: renderIssuanceFailureMessage(
            type,
            `${DOCUMENT_LABELS[type]} 발급 상태를 확인하지 못했습니다.`,
          ),
        });
        return;
      }

      if (status.status !== 'SUCCESS' || !status.file_url) {
        setNotice({
          kind: 'error',
          message: renderIssuanceFailureMessage(
            type,
            `${DOCUMENT_LABELS[type]} 발급에 실패했습니다.`,
          ),
        });
        return;
      }

      await loadIssuedFile(status.file_url, type);
      setNotice({
        kind: 'success',
        message: `${DOCUMENT_LABELS[type]} 발급 파일을 현재 업로드 슬롯에 채웠습니다. 이제 아래의 레거시 보증보험 점검을 이어서 실행할 수 있습니다.`,
      });
    } catch (error) {
      console.error('Issued document load failed:', error);
      if (issuanceRunRef.current === runId) {
        setIssuanceTimedOut((prev) => ({ ...prev, [type]: true }));
        setNotice({
          kind: 'error',
          message: renderIssuanceFailureMessage(
            type,
            `${DOCUMENT_LABELS[type]} 발급 요청 중 오류가 발생했습니다.`,
          ),
        });
      }
    } finally {
      if (issuanceRunRef.current === runId) {
        setIsIssuing((prev) => ({ ...prev, [type]: false }));
      }
    }
  };

  const handleAnalyze = async () => {
    if (!deposit.trim()) {
      setNotice({
        kind: 'error',
        message: '보증금을 입력해 주세요.',
      });
      return;
    }

    if (!registryFile || !buildingFile) {
      setNotice({
        kind: 'error',
        message: '등기부등본과 건축물대장을 모두 준비해 주세요.',
      });
      return;
    }

    const depositNumber = Number(deposit.replace(/,/g, ''));
    if (!Number.isFinite(depositNumber) || depositNumber <= 0) {
      setNotice({
        kind: 'error',
        message: '보증금은 0보다 큰 숫자로 입력해 주세요.',
      });
      return;
    }

    setIsAnalyzing(true);
    setNotice(null);

    try {
      const response = await checklistAPI.checkInsurance(registryFile, buildingFile, depositNumber);

      if (!response.success || !response.results) {
        setNotice({
          kind: 'error',
          message: response.message || '레거시 보증보험 점검 응답을 불러오지 못했습니다.',
        });
        return;
      }

      setCheckItems(response.results);

      const nextReviewItems = response.results.filter((item) => item.verdict === 'REVIEW_REQUIRED');
      if (nextReviewItems.length > 0) {
        setIsReviewMode(true);
        setCurrentReviewIndex(0);
        setReviewAnswers(new Map());
        setNotice({
          kind: 'info',
          message: '추가 확인이 필요한 항목이 있습니다. 질문에 답한 뒤 전체 결과를 계속 확인해 주세요.',
        });
        return;
      }

      setNotice({
        kind: 'success',
        message: '레거시 보증보험 점검 결과를 불러왔습니다.',
      });
    } catch (error) {
      console.error('Insurance check failed:', error);
      setNotice({
        kind: 'error',
        message: '보증보험 점검 중 오류가 발생했습니다.',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnswerQuestion = (answer: boolean) => {
    if (!currentReviewItem) {
      return;
    }

    const nextAnswers = new Map(reviewAnswers);
    nextAnswers.set(currentReviewItem.id, answer);
    setReviewAnswers(nextAnswers);

    if (currentReviewIndex < reviewItems.length - 1) {
      setCurrentReviewIndex((prev) => prev + 1);
      return;
    }

    setIsReviewMode(false);
    setNotice({
      kind: 'success',
      message: '추가 확인 응답을 저장했습니다. 아래에서 결과 요약을 확인해 주세요.',
    });
  };

  const handlePrevQuestion = () => {
    if (currentReviewIndex > 0) {
      setCurrentReviewIndex((prev) => prev - 1);
    }
  };

  const handleNextQuestion = () => {
    if (currentReviewItem && currentReviewIndex < reviewItems.length - 1 && reviewAnswers.has(currentReviewItem.id)) {
      setCurrentReviewIndex((prev) => prev + 1);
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

  const FileUploadBox = ({
    title,
    file,
    onSelect,
  }: {
    title: string;
    file: File | null;
    onSelect: (file: File) => void;
  }) => (
    <label
      style={{
        border: `1px dashed ${file ? COLORS.primary : COLORS.border}`,
        borderRadius: '8px',
        padding: '20px',
        textAlign: 'center',
        cursor: 'pointer',
        backgroundColor: file ? COLORS.bgSub : '#FAFAFA',
        marginBottom: '12px',
        transition: 'all 0.2s',
        display: 'block',
      }}
    >
      <input
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        style={{ display: 'none' }}
        onChange={(event) => {
          const selectedFile = event.target.files?.[0];
          if (selectedFile) {
            onSelect(selectedFile);
          }
          event.target.value = '';
        }}
      />

      {file ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            color: COLORS.textMain,
          }}
        >
          <CheckCircle size={20} color={COLORS.primary} />
          <span style={{ fontSize: '14px', fontWeight: '500' }}>{file.name}</span>
        </div>
      ) : (
        <div style={{ color: COLORS.textSub }}>
          <Upload size={24} style={{ marginBottom: '8px', color: COLORS.textLight }} />
          <div style={{ fontSize: '14px', fontWeight: '600', color: COLORS.textMain }}>{title} 업로드</div>
          <div style={{ fontSize: '12px', color: COLORS.textLight }}>PDF, JPG, PNG / 최대 10MB</div>
        </div>
      )}
    </label>
  );

  const renderLegacyFlowCard = () => (
    <div
      style={{
        backgroundColor: COLORS.bgSub,
        borderRadius: '10px',
        padding: '16px',
        marginBottom: '20px',
        border: `1px solid ${COLORS.border}`,
      }}
    >
      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
        <AlertTriangle size={18} color="#C27B2C" style={{ flexShrink: 0, marginTop: '2px' }} />
        <div>
          <h4
            style={{
              fontSize: '15px',
              fontWeight: '700',
              color: COLORS.textMain,
              margin: '0 0 8px',
            }}
          >
            현재 연결 상태
          </h4>
          <p
            style={{
              fontSize: '13px',
              lineHeight: '1.6',
              color: COLORS.textSub,
              margin: 0,
            }}
          >
            이 보증보험 점검은 아직 레거시 checklist 경로를 사용합니다. 새 백엔드의 보험/계약 분석 API와는
            연결되지 않았으므로, 결과는 현재 레거시 응답 기준으로 확인해 주세요.
          </p>
        </div>
      </div>
    </div>
  );

  const renderIssuanceHelperCard = () => (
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
            dev 문서 발급 보조
          </h4>
          <p
            style={{
              fontSize: '13px',
              lineHeight: '1.6',
              color: COLORS.textSub,
              margin: 0,
            }}
          >
            {nestId
              ? '등기부등본과 건축물대장을 백엔드 발급 API로 가져와 업로드 슬롯에 채우는 테스트용 보조 기능입니다. 보증보험 점검 자체는 여전히 아래의 레거시 흐름을 사용합니다.'
              : '둥지가 선택되지 않아 문서 발급 보조 기능은 비활성화되어 있습니다.'}
          </p>

          {issuanceStatus.registry || issuanceStatus.building ? (
            <div
              style={{
                marginTop: '12px',
                fontSize: '12px',
                lineHeight: '1.6',
                color: COLORS.textSub,
              }}
            >
              {issuanceStatus.registry ? (
                <div>
                  등기부등본 상태: {getStatusLabel(issuanceStatus.registry.status)} / task_id:{' '}
                  {issuanceStatus.registry.task_id}
                </div>
              ) : null}
              {issuanceStatus.building ? (
                <div>
                  건축물대장 상태: {getStatusLabel(issuanceStatus.building.status)} / task_id:{' '}
                  {issuanceStatus.building.task_id}
                </div>
              ) : null}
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
          {(['registry', 'building'] as const).map((docKey) => {
            type IssueButtonState = 'idle' | 'issuing' | 'timedOut';
            const buttonState: IssueButtonState = isIssuing[docKey]
              ? 'issuing'
              : issuanceTimedOut[docKey]
                ? 'timedOut'
                : 'idle';
            const LABEL: Record<IssueButtonState, string> = {
              idle: docKey === 'registry' ? '등기부등본 발급' : '건축물대장 발급',
              issuing: docKey === 'registry' ? '등기부등본 발급 중...' : '건축물대장 발급 중...',
              timedOut: docKey === 'registry' ? '등기부등본 재발급' : '건축물대장 재발급',
            };
            return (
              <button
                key={docKey}
                onClick={() => handleIssueFile(docKey)}
                disabled={!nestId || buttonState === 'issuing'}
                style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor:
                    !nestId || buttonState === 'issuing'
                      ? '#CCCCCC'
                      : buttonState === 'timedOut'
                        ? COLORS.errorText
                        : COLORS.primary,
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: !nestId || buttonState === 'issuing' ? 'not-allowed' : 'pointer',
                }}
              >
                {LABEL[buttonState]}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderReviewStep = () => {
    if (!currentReviewItem) {
      return null;
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            backgroundColor: COLORS.bgSub,
            padding: '14px',
            borderRadius: '8px',
          }}
        >
          <Shield size={20} color={COLORS.primary} style={{ flexShrink: 0, marginTop: '2px' }} />
          <p style={{ fontSize: '13px', color: COLORS.textMain, margin: 0, lineHeight: '1.6' }}>
            아래 질문은 레거시 점검 응답에서 추가 확인이 필요하다고 표시한 항목입니다. 답변을 저장한 뒤 전체 결과
            요약을 확인할 수 있습니다.
          </p>
        </div>

        <div
          style={{
            textAlign: 'center',
            fontSize: '16px',
            fontWeight: '700',
            color: COLORS.primary,
            backgroundColor: COLORS.bgSub,
            padding: '12px',
            borderRadius: '999px',
          }}
        >
          {currentReviewIndex + 1} / {reviewItems.length}
        </div>

        <div
          style={{
            padding: '30px 24px',
            backgroundColor: COLORS.bgCard,
            borderRadius: '12px',
            border: `2px solid ${COLORS.border}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            position: 'relative',
            minHeight: '220px',
          }}
        >
          <button
            onClick={handlePrevQuestion}
            disabled={currentReviewIndex === 0}
            style={{
              position: 'absolute',
              left: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              backgroundColor: '#FFFFFF',
              border: `1px solid ${COLORS.border}`,
              borderRadius: '50%',
              width: '36px',
              height: '36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: currentReviewIndex === 0 ? 'not-allowed' : 'pointer',
              opacity: currentReviewIndex === 0 ? 0.3 : 1,
            }}
          >
            <ChevronLeft size={20} color={COLORS.textSub} />
          </button>

          <button
            onClick={handleNextQuestion}
            disabled={
              currentReviewIndex === reviewItems.length - 1 || !reviewAnswers.has(currentReviewItem.id)
            }
            style={{
              position: 'absolute',
              right: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              backgroundColor: '#FFFFFF',
              border: `1px solid ${COLORS.border}`,
              borderRadius: '50%',
              width: '36px',
              height: '36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor:
                currentReviewIndex === reviewItems.length - 1 || !reviewAnswers.has(currentReviewItem.id)
                  ? 'not-allowed'
                  : 'pointer',
              opacity:
                currentReviewIndex === reviewItems.length - 1 || !reviewAnswers.has(currentReviewItem.id)
                  ? 0.3
                  : 1,
            }}
          >
            <ChevronRight size={20} color={COLORS.textSub} />
          </button>

          <div style={{ padding: '0 50px' }}>
            <p
              style={{
                fontSize: '16px',
                fontWeight: '700',
                color: COLORS.textMain,
                lineHeight: '1.7',
                margin: 0,
                wordBreak: 'keep-all',
                textAlign: 'center',
              }}
            >
              {currentReviewItem.question}
            </p>

            {currentReviewItem.reason_why ? (
              <p
                style={{
                  fontSize: '12px',
                  color: COLORS.textSub,
                  marginTop: '12px',
                  textAlign: 'center',
                  lineHeight: '1.5',
                }}
              >
                {currentReviewItem.reason_why}
              </p>
            ) : null}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={() => handleAnswerQuestion(false)}
            style={{
              flex: 1,
              padding: '16px',
              borderRadius: '8px',
              border: `1px solid ${COLORS.border}`,
              backgroundColor: '#FFFFFF',
              color: COLORS.textSub,
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            아니오
          </button>
          <button
            onClick={() => handleAnswerQuestion(true)}
            style={{
              flex: 1,
              padding: '16px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: COLORS.primary,
              color: '#FFFFFF',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            예
          </button>
        </div>
      </div>
    );
  };

  const renderResultsStep = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div
        style={{
          textAlign: 'center',
          padding: '20px',
          backgroundColor: hasFail ? '#FFEBEE' : hasReview ? '#FFF3E0' : '#E8F5E9',
          borderRadius: '12px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
          {hasFail ? (
            <XCircle size={48} color="#F44336" />
          ) : hasReview ? (
            <AlertTriangle size={48} color="#FF9800" />
          ) : (
            <CheckCircle size={48} color="#4CAF50" />
          )}
        </div>

        <h3
          style={{
            fontSize: '20px',
            fontWeight: '700',
            margin: '0 0 8px',
            color: hasFail ? '#D32F2F' : hasReview ? '#E65100' : '#2E7D32',
          }}
        >
          {hasFail ? '주의 필요' : hasReview ? '추가 확인 결과 포함' : '점검 결과 확인'}
        </h3>

        <p style={{ fontSize: '14px', color: '#666666', margin: 0, lineHeight: '1.6' }}>
          {hasFail
            ? '레거시 보증보험 점검에서 즉시 확인이 필요한 항목이 있습니다.'
            : hasReview
              ? '추가 질문 응답을 포함한 결과입니다. 새 백엔드 보험 분석 결과와는 별개로 봐 주세요.'
              : '레거시 보증보험 점검에서 통과 항목 중심 결과를 불러왔습니다.'}
        </p>
      </div>

      {failItems.length > 0 ? (
        <div>
          <h4
            style={{
              fontSize: '16px',
              fontWeight: '700',
              color: '#D32F2F',
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <XCircle size={18} /> 즉시 확인 필요 ({failItems.length})
          </h4>

          {failItems.map((item) => (
            <div
              key={item.id}
              style={{
                padding: '16px',
                border: '1px solid #FFCDD2',
                borderRadius: '8px',
                marginBottom: '12px',
                backgroundColor: '#FFEBEE',
              }}
            >
              <p
                style={{
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#2C2C2C',
                  marginBottom: '8px',
                  lineHeight: '1.5',
                }}
              >
                {item.question}
              </p>
              <div
                style={{
                  fontSize: '13px',
                  color: '#D32F2F',
                  backgroundColor: 'rgba(255,255,255,0.6)',
                  padding: '10px',
                  borderRadius: '6px',
                  lineHeight: '1.5',
                }}
              >
                {item.reason_why}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {reviewItems.length > 0 && reviewAnswers.size > 0 ? (
        <div>
          <h4
            style={{
              fontSize: '16px',
              fontWeight: '700',
              color: '#F57C00',
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <AlertTriangle size={18} /> 추가 확인 응답 ({reviewItems.length})
          </h4>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {reviewItems.map((item) => {
              const answer = reviewAnswers.get(item.id);
              const answeredYes = answer === true;

              return (
                <div
                  key={item.id}
                  style={{
                    padding: '16px',
                    border: `1px solid ${answeredYes ? '#C8E6C9' : '#FFE0B2'}`,
                    borderRadius: '8px',
                    backgroundColor: answeredYes ? '#F1F8E9' : '#FFF8E1',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  {answeredYes ? (
                    <CheckCircle size={20} color="#4CAF50" style={{ flexShrink: 0 }} />
                  ) : (
                    <AlertTriangle size={20} color="#F57C00" style={{ flexShrink: 0 }} />
                  )}

                  <div style={{ flex: 1 }}>
                    <p
                      style={{
                        fontSize: '14px',
                        color: '#2C2C2C',
                        margin: 0,
                        lineHeight: '1.5',
                        fontWeight: '500',
                      }}
                    >
                      {item.question}
                    </p>
                    <p
                      style={{
                        fontSize: '12px',
                        color: answeredYes ? '#558B2F' : '#E65100',
                        margin: '4px 0 0',
                        fontWeight: '600',
                      }}
                    >
                      답변: {answeredYes ? '예' : '아니오'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {passItems.length > 0 ? (
        <div>
          <button
            onClick={() => setShowPassItems((prev) => !prev)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '14px',
              fontWeight: '600',
              color: COLORS.riskLow,
              backgroundColor: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            {showPassItems ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            통과 항목 보기 ({passItems.length})
          </button>

          {showPassItems ? (
            <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {passItems.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: '12px 16px',
                    backgroundColor: '#F1F8E9',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <CheckCircle size={16} color={COLORS.riskLow} style={{ flexShrink: 0 }} />
                  <p style={{ fontSize: '13px', color: '#558B2F', margin: 0, lineHeight: '1.4' }}>
                    {item.question}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <button
        onClick={resetState}
        style={{
          width: '100%',
          padding: '14px',
          borderRadius: '8px',
          border: `1px solid ${COLORS.border}`,
          backgroundColor: '#FFFFFF',
          color: COLORS.textSub,
          fontSize: '15px',
          fontWeight: '600',
          cursor: 'pointer',
        }}
      >
        다시 점검하기
      </button>
    </div>
  );

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={(event) => event.target === event.currentTarget && handleClose()}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '600px',
          maxHeight: '90vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          style={{
            padding: '24px',
            borderBottom: `1px solid ${COLORS.border}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Shield size={24} color={COLORS.primary} />
            <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0, color: COLORS.textMain }}>
              보증보험 점검
            </h2>
          </div>

          <button
            onClick={handleClose}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={24} color={COLORS.textSub} />
          </button>
        </div>

        <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
          {renderNotice()}

          {!checkItems ? (
            <>
              <div style={{ marginBottom: '24px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: '600',
                    marginBottom: '8px',
                    color: COLORS.textMain,
                  }}
                >
                  보증금 (만원)
                </label>

                <input
                  inputMode="numeric"
                  value={deposit}
                  onChange={(event) => setDeposit(formatNumberWithCommas(event.target.value))}
                  placeholder="예: 20,000"
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: `1px solid ${COLORS.border}`,
                    fontSize: '14px',
                    outline: 'none',
                    color: COLORS.textMain,
                    boxSizing: 'border-box',
                  }}
                />
                {getKoreanCurrencyLabel(deposit) && (
                  <p style={{ margin: '6px 0 0', fontSize: '12px', color: COLORS.textSub }}>
                    {getKoreanCurrencyLabel(deposit)}
                  </p>
                )}
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: '600',
                    marginBottom: '8px',
                    color: COLORS.textMain,
                  }}
                >
                  점검에 사용할 문서
                </label>

                <FileUploadBox
                  title="등기부등본"
                  file={registryFile}
                  onSelect={(file) => handleFileSelect(file, 'registry')}
                />
                <FileUploadBox
                  title="건축물대장"
                  file={buildingFile}
                  onSelect={(file) => handleFileSelect(file, 'building')}
                />
              </div>

              {renderLegacyFlowCard()}
              {renderIssuanceHelperCard()}

              <div
                style={{
                  backgroundColor: '#FFF3E0',
                  padding: '12px',
                  borderRadius: '8px',
                  marginBottom: '24px',
                  display: 'flex',
                  gap: '8px',
                }}
              >
                <AlertTriangle size={18} color="#F57C00" style={{ flexShrink: 0, marginTop: '2px' }} />
                <p style={{ fontSize: '12px', color: '#E65100', margin: 0, lineHeight: '1.6' }}>
                  결과 화면의 통과, 실패, 추가 확인은 현재 레거시 checklist 응답을 그대로 정리해서 보여주는 값입니다.
                </p>
              </div>

              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                style={{
                  width: '100%',
                  padding: '16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: isAnalyzing ? '#D8D8D8' : COLORS.primary,
                  color: '#FFFFFF',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: isAnalyzing ? 'not-allowed' : 'pointer',
                }}
              >
                {isAnalyzing ? '레거시 보증보험 점검 실행 중...' : '레거시 보증보험 점검 실행'}
              </button>
            </>
          ) : isReviewMode ? (
            renderReviewStep()
          ) : (
            renderResultsStep()
          )}
        </div>
      </div>
    </div>
  );
}
