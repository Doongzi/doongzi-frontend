import { useMemo, useState } from 'react';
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
import { env } from '../../config/env';
import type { AnalysisDocumentType, IssuanceStatusData } from '../../types/analysis';
import type { InsuranceCheckItem } from '../../types/checklist';

interface InsuranceCheckModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Notice = {
  kind: 'success' | 'error' | 'info';
  message: string;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_FILE_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']);

const COLORS = {
  bgMain: '#F2E5D5',
  bgCard: '#FFFFFF',
  bgSub: '#F9F7F5',
  primary: '#A68263',
  primaryDark: '#8C6F5D',
  textMain: '#402211',
  textSub: '#857162',
  textLight: '#999999',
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

const DOCUMENT_ISSUANCE_TYPE = {
  registry: 'registry',
  building: 'ledger',
} as const satisfies Record<'registry' | 'building', AnalysisDocumentType>;

const ISSUED_FILE_NAME = {
  registry: 'registry-issued.pdf',
  building: 'ledger-issued.pdf',
} as const;

export default function InsuranceCheckModal({ isOpen, onClose }: InsuranceCheckModalProps) {
  const [deposit, setDeposit] = useState('');
  const [registryFile, setRegistryFile] = useState<File | null>(null);
  const [buildingFile, setBuildingFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [checkItems, setCheckItems] = useState<InsuranceCheckItem[] | null>(null);
  const [showPassItems, setShowPassItems] = useState(false);
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [currentReviewIndex, setCurrentReviewIndex] = useState(0);
  const [reviewAnswers, setReviewAnswers] = useState<Map<number, boolean>>(new Map());
  const [issuanceStatus, setIssuanceStatus] = useState<Partial<Record<'registry' | 'building', IssuanceStatusData>>>({});
  const [isIssuing, setIsIssuing] = useState<Record<'registry' | 'building', boolean>>({
    registry: false,
    building: false,
  });
  const [notice, setNotice] = useState<Notice | null>(null);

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

  const resetState = () => {
    setCheckItems(null);
    setDeposit('');
    setRegistryFile(null);
    setBuildingFile(null);
    setShowPassItems(false);
    setIsReviewMode(false);
    setCurrentReviewIndex(0);
    setReviewAnswers(new Map());
    setIssuanceStatus({});
    setIsIssuing({
      registry: false,
      building: false,
    });
    setNotice(null);
    setIsAnalyzing(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const validateFile = (file: File) => {
    if (!ALLOWED_FILE_TYPES.has(file.type)) {
      return 'PDF, JPG, PNG 형식만 업로드할 수 있습니다.';
    }

    if (file.size > MAX_FILE_SIZE) {
      return '파일 크기는 10MB 이하만 업로드할 수 있습니다.';
    }

    return null;
  };

  const handleFileSelect = (file: File, type: 'registry' | 'building') => {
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

  const loadIssuedFile = async (fileUrl: string, type: 'registry' | 'building') => {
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

  const handleIssueFile = async (type: 'registry' | 'building') => {
    if (!env.devNestId) {
      setNotice({
        kind: 'error',
        message: '개발용 nestId가 설정되지 않아 백엔드 발급 테스트를 실행할 수 없습니다.',
      });
      return;
    }

    setIsIssuing((prev) => ({ ...prev, [type]: true }));
    setNotice({
      kind: 'info',
      message:
        type === 'registry'
          ? '등기부등본 발급 요청을 접수했고 상태를 확인하는 중입니다.'
          : '건축물대장 발급 요청을 접수했고 상태를 확인하는 중입니다.',
    });

    try {
      const documentType = DOCUMENT_ISSUANCE_TYPE[type];
      const request = await analysisAPI.requestIssuance(env.devNestId, documentType);
      setIssuanceStatus((prev) => ({
        ...prev,
        [type]: {
          task_id: request.task_id,
          status: request.status,
          file_url: null,
          error_code: null,
        },
      }));

      const status = await pollIssuanceUntilSettled(env.devNestId, documentType, request.task_id, {
        onStatus: (nextStatus) => {
          setIssuanceStatus((prev) => ({
            ...prev,
            [type]: nextStatus,
          }));
        },
      });

      if (!status) {
        setNotice({
          kind: 'error',
          message: '백엔드 발급 상태 확인 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.',
        });
        return;
      }

      if (status.status !== 'SUCCESS' || !status.file_url) {
        setNotice({
          kind: 'error',
          message: status.error_code
            ? `문서 발급에 실패했습니다. 오류 코드: ${status.error_code}`
            : '문서 발급에 실패했습니다.',
        });
        return;
      }

      await loadIssuedFile(status.file_url, type);
      setNotice({
        kind: 'success',
        message:
          type === 'registry'
            ? '등기부등본 발급 파일을 불러왔습니다. 기존 보험 점검 흐름에 바로 사용할 수 있습니다.'
            : '건축물대장 발급 파일을 불러왔습니다. 기존 보험 점검 흐름에 바로 사용할 수 있습니다.',
      });
    } catch (error) {
      console.error('Issued document load failed:', error);
      setNotice({
        kind: 'error',
        message: '백엔드 발급 파일을 불러오는 중 오류가 발생했습니다.',
      });
    } finally {
      setIsIssuing((prev) => ({ ...prev, [type]: false }));
    }
  };

  const handleAnalyze = async () => {
    if (!deposit || !registryFile || !buildingFile) {
      setNotice({
        kind: 'error',
        message: '보증금과 등기부등본, 건축물대장을 모두 입력해 주세요.',
      });
      return;
    }

    setIsAnalyzing(true);
    setNotice(null);

    try {
      const response = await checklistAPI.checkInsurance(
        registryFile,
        buildingFile,
        Number(deposit),
      );

      if (!response.success || !response.results) {
        setNotice({
          kind: 'error',
          message: response.message || '보증보험 가능 여부를 확인하지 못했습니다.',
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
          kind: 'success',
          message: '추가 확인이 필요한 항목이 있습니다. 질문에 답변해 주세요.',
        });
        return;
      }

      setNotice({
        kind: 'success',
        message: '보증보험 검토 결과를 불러왔습니다.',
      });
    } catch (error) {
      console.error('Insurance check failed:', error);
      setNotice({
        kind: 'error',
        message: '보증보험 검토 중 오류가 발생했습니다.',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnswerQuestion = (answer: boolean) => {
    const currentItem = reviewItems[currentReviewIndex];
    const nextAnswers = new Map(reviewAnswers);
    nextAnswers.set(currentItem.id, answer);
    setReviewAnswers(nextAnswers);

    if (currentReviewIndex < reviewItems.length - 1) {
      setCurrentReviewIndex((prev) => prev + 1);
      return;
    }

    setIsReviewMode(false);
    setNotice({
      kind: 'success',
      message: '추가 확인 답변을 반영했습니다.',
    });
  };

  const handlePrevQuestion = () => {
    if (currentReviewIndex > 0) {
      setCurrentReviewIndex((prev) => prev - 1);
    }
  };

  const handleNextQuestion = () => {
    if (currentReviewIndex < reviewItems.length - 1) {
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

  const hasFail = failItems.length > 0;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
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
          backgroundColor: 'white',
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
              보증보험 가능 여부 검토
            </h2>
          </div>
          <button onClick={handleClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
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
                  type="number"
                  value={deposit}
                  onChange={(event) => setDeposit(event.target.value)}
                  placeholder="예: 20000"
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
                  onFocus={(event) => {
                    event.target.style.borderColor = COLORS.primary;
                  }}
                  onBlur={(event) => {
                    event.target.style.borderColor = COLORS.border;
                  }}
                />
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
                  검토할 서류 업로드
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

              <div
                style={{
                  backgroundColor: COLORS.bgSub,
                  borderRadius: '10px',
                  padding: '16px',
                  marginBottom: '24px',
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
                      백엔드 문서 발급으로 채우기
                    </h4>
                    <p
                      style={{
                        fontSize: '13px',
                        lineHeight: '1.6',
                        color: COLORS.textSub,
                        margin: 0,
                      }}
                    >
                      {env.devNestId
                        ? 'dev용 nestId가 설정되어 있으면 새 백엔드 발급 API로 등기부등본/건축물대장을 받아 현재 보험 점검 흐름에 바로 넣을 수 있습니다.'
                        : 'VITE_DEV_NEST_ID가 설정되지 않아 새 백엔드 발급 테스트는 아직 실행할 수 없습니다.'}
                    </p>
                    {(issuanceStatus.registry || issuanceStatus.building) ? (
                      <div
                        style={{
                          marginTop: '12px',
                          fontSize: '12px',
                          lineHeight: '1.6',
                          color: COLORS.textSub,
                        }}
                      >
                        {issuanceStatus.registry ? (
                          <div>등기부등본 상태: {issuanceStatus.registry.status}</div>
                        ) : null}
                        {issuanceStatus.building ? (
                          <div>건축물대장 상태: {issuanceStatus.building.status}</div>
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
                    <button
                      onClick={() => handleIssueFile('registry')}
                      disabled={!env.devNestId || isIssuing.registry}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: !env.devNestId || isIssuing.registry ? '#CCCCCC' : COLORS.primary,
                        color: '#FFFFFF',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: !env.devNestId || isIssuing.registry ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {isIssuing.registry ? '등기부등본 발급 중...' : '등기부등본 발급'}
                    </button>
                    <button
                      onClick={() => handleIssueFile('building')}
                      disabled={!env.devNestId || isIssuing.building}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: !env.devNestId || isIssuing.building ? '#CCCCCC' : COLORS.primary,
                        color: '#FFFFFF',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: !env.devNestId || isIssuing.building ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {isIssuing.building ? '건축물대장 발급 중...' : '건축물대장 발급'}
                    </button>
                  </div>
                </div>
              </div>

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
                <p style={{ fontSize: '12px', color: '#E65100', margin: 0, lineHeight: '1.5' }}>
                  현재는 레거시 검토 흐름을 사용하고 있어, 결과 일부가 추가 질문 형태로 표시될 수 있습니다.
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
                  backgroundColor: isAnalyzing ? '#E0E0E0' : COLORS.primary,
                  color: 'white',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: isAnalyzing ? 'not-allowed' : 'pointer',
                  transition: 'background-color 0.2s',
                }}
                onMouseEnter={(event) => {
                  if (!isAnalyzing) {
                    event.currentTarget.style.backgroundColor = COLORS.primaryDark;
                  }
                }}
                onMouseLeave={(event) => {
                  if (!isAnalyzing) {
                    event.currentTarget.style.backgroundColor = COLORS.primary;
                  }
                }}
              >
                {isAnalyzing ? '검토 중...' : '보증보험 검토 시작'}
              </button>
            </>
          ) : isReviewMode ? (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  backgroundColor: COLORS.bgSub,
                  padding: '14px',
                  borderRadius: '8px',
                  marginBottom: '24px',
                }}
              >
                <Shield size={20} color={COLORS.primary} style={{ flexShrink: 0, marginTop: '2px' }} />
                <p style={{ fontSize: '13px', color: COLORS.textMain, margin: 0, lineHeight: '1.5' }}>
                  자동 판별이 어려운 항목입니다. 실제 서류 내용을 확인한 뒤 답변해 주세요.
                </p>
              </div>

              <div
                style={{
                  textAlign: 'center',
                  fontSize: '18px',
                  fontWeight: '700',
                  color: COLORS.primary,
                  marginBottom: '20px',
                  backgroundColor: COLORS.bgSub,
                  padding: '12px',
                  borderRadius: '50px',
                }}
              >
                {currentReviewIndex + 1}/{reviewItems.length}
              </div>

              <div
                style={{
                  flex: 1,
                  padding: '30px 24px',
                  backgroundColor: COLORS.bgCard,
                  borderRadius: '12px',
                  border: `2px solid ${COLORS.border}`,
                  marginBottom: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  position: 'relative',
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
                    background: 'white',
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
                    currentReviewIndex === reviewItems.length - 1 ||
                    !reviewAnswers.has(reviewItems[currentReviewIndex].id)
                  }
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'white',
                    border: `1px solid ${COLORS.border}`,
                    borderRadius: '50%',
                    width: '36px',
                    height: '36px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor:
                      currentReviewIndex === reviewItems.length - 1 ||
                      !reviewAnswers.has(reviewItems[currentReviewIndex].id)
                        ? 'not-allowed'
                        : 'pointer',
                    opacity:
                      currentReviewIndex === reviewItems.length - 1 ||
                      !reviewAnswers.has(reviewItems[currentReviewIndex].id)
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
                      lineHeight: '1.6',
                      margin: 0,
                      wordBreak: 'keep-all',
                      textAlign: 'center',
                    }}
                  >
                    {reviewItems[currentReviewIndex].question}
                  </p>
                  {reviewItems[currentReviewIndex].reason_why ? (
                    <p
                      style={{
                        fontSize: '12px',
                        color: COLORS.textSub,
                        marginTop: '12px',
                        textAlign: 'center',
                        lineHeight: '1.4',
                      }}
                    >
                      {reviewItems[currentReviewIndex].reason_why}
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
                    backgroundColor: 'white',
                    color: COLORS.textSub,
                    fontSize: '16px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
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
                    color: 'white',
                    fontSize: '16px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  예
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div
                style={{
                  textAlign: 'center',
                  padding: '20px',
                  backgroundColor: hasFail ? '#FFEBEE' : reviewItems.length > 0 ? '#FFF3E0' : '#E8F5E9',
                  borderRadius: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
                  {hasFail ? (
                    <XCircle size={48} color="#F44336" />
                  ) : reviewItems.length > 0 ? (
                    <AlertTriangle size={48} color="#FF9800" />
                  ) : (
                    <CheckCircle size={48} color="#4CAF50" />
                  )}
                </div>
                <h3
                  style={{
                    fontSize: '20px',
                    fontWeight: '700',
                    margin: '0 0 8px 0',
                    color: hasFail ? '#D32F2F' : reviewItems.length > 0 ? '#E65100' : '#2E7D32',
                  }}
                >
                  {hasFail ? '검토 필요' : reviewItems.length > 0 ? '추가 확인 필요' : '검토 완료'}
                </h3>
                <p style={{ fontSize: '14px', color: '#666', margin: 0 }}>
                  {hasFail
                    ? '보증보험 가입 전에 위험 요인을 먼저 확인해 주세요.'
                    : reviewItems.length > 0
                      ? '추가 확인 답변을 바탕으로 결과를 다시 살펴보세요.'
                      : '현재 기준으로는 큰 문제 없이 검토되었습니다.'}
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
                    <XCircle size={18} /> 실패 항목 ({failItems.length})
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
                    <AlertTriangle size={18} /> 추가 확인 항목 ({reviewItems.length})
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {reviewItems.map((item) => {
                      const answer = reviewAnswers.get(item.id);
                      return (
                        <div
                          key={item.id}
                          style={{
                            padding: '16px',
                            border: `1px solid ${answer ? '#C8E6C9' : '#FFCDD2'}`,
                            borderRadius: '8px',
                            backgroundColor: answer ? '#F1F8E9' : '#FFEBEE',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                          }}
                        >
                          {answer ? (
                            <CheckCircle size={20} color="#4CAF50" style={{ flexShrink: 0 }} />
                          ) : (
                            <XCircle size={20} color="#F44336" style={{ flexShrink: 0 }} />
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
                                color: answer ? '#558B2F' : '#D32F2F',
                                margin: '4px 0 0 0',
                                fontWeight: '600',
                              }}
                            >
                              답변: {answer ? '예' : '아니오'}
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
                      background: 'none',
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
                  backgroundColor: 'white',
                  color: COLORS.textSub,
                  fontSize: '15px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  marginTop: '12px',
                }}
              >
                다시 검토하기
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
