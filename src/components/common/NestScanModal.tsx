import { useState } from 'react';
import { CheckCircle, Mail, X } from 'lucide-react';
import { scanAPI } from '../../api/scan';

interface NestScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  file: File | null;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_FILE_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']);

const validateFile = (file: File | null) => {
  if (!file) {
    return '파일이 선택되지 않았습니다.';
  }

  if (!ALLOWED_FILE_TYPES.has(file.type)) {
    return 'PDF, JPG, PNG 파일만 업로드할 수 있습니다.';
  }

  if (file.size > MAX_FILE_SIZE) {
    return '파일 크기는 10MB를 초과할 수 없습니다.';
  }

  return '';
};

const validateEmail = (value: string) => /\S+@\S+\.\S+/.test(value.trim());

export default function NestScanModal({ isOpen, onClose, file }: NestScanModalProps) {
  const [email, setEmail] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [step, setStep] = useState<'email' | 'complete'>('email');
  const [errorMessage, setErrorMessage] = useState('');
  const [requestMessage, setRequestMessage] = useState('');

  const COLORS = {
    brand: '#A68263',
    brandDark: '#8C6F5D',
    brandLight: 'rgba(166, 130, 99, 0.1)',
    textMain: '#402211',
    textSub: '#857162',
    border: '#E6D8CC',
    bgOverlay: 'rgba(0, 0, 0, 0.6)',
    successBg: 'rgba(59, 122, 87, 0.08)',
    successText: '#3B7A57',
    errorBg: 'rgba(140, 7, 7, 0.08)',
    errorText: '#8C0707',
  } as const;

  if (!isOpen || !file) {
    return null;
  }

  const fileValidationMessage = validateFile(file);

  const handleClose = () => {
    setEmail('');
    setIsUploading(false);
    setStep('email');
    setErrorMessage('');
    setRequestMessage('');
    onClose();
  };

  const handleEmailSubmit = async () => {
    if (fileValidationMessage) {
      setErrorMessage(fileValidationMessage);
      return;
    }

    if (!validateEmail(email)) {
      setErrorMessage('요청에 사용할 이메일 주소를 정확히 입력해 주세요.');
      return;
    }

    setIsUploading(true);
    setErrorMessage('');

    try {
      const result = await scanAPI.scanDocuments([file], email.trim());

      if (result.success) {
        setRequestMessage(result.message || '문서 분석 요청을 접수했습니다.');
        setStep('complete');
        return;
      }

      setErrorMessage(result.message || '요청 전송에 실패했습니다.');
    } catch (error) {
      console.error('Nest scan request failed:', error);
      setErrorMessage('분석 요청 중 오류가 발생했습니다.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: COLORS.bgOverlay,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        backdropFilter: 'blur(4px)',
      }}
      onClick={handleClose}
    >
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '24px',
          padding: '40px',
          maxWidth: '500px',
          width: '100%',
          position: 'relative',
          boxShadow: '0 10px 40px rgba(166, 130, 99, 0.2)',
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          onClick={handleClose}
          style={{
            position: 'absolute',
            top: '24px',
            right: '24px',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <X size={24} color={COLORS.textSub} />
        </button>

        {step === 'email' ? (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  backgroundColor: COLORS.brandLight,
                  borderRadius: '50%',
                  margin: '0 auto 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Mail size={32} color={COLORS.brand} />
              </div>
              <h2
                style={{
                  fontSize: '22px',
                  fontWeight: '700',
                  color: COLORS.textMain,
                  marginBottom: '8px',
                }}
              >
                분석 요청 이메일 입력
              </h2>
              <p style={{ fontSize: '14px', color: COLORS.textSub, lineHeight: '1.6' }}>
                홈 화면에서 선택한 파일을 레거시 분석 접수 흐름으로 전달합니다.
                <br />
                요청에 사용할 이메일을 먼저 입력해 주세요.
              </p>
            </div>

            <div
              style={{
                backgroundColor: COLORS.brandLight,
                border: `1px solid ${COLORS.border}`,
                borderRadius: '12px',
                padding: '14px 16px',
                marginBottom: '16px',
              }}
            >
              <div style={{ fontSize: '12px', color: COLORS.textSub, marginBottom: '4px' }}>선택한 파일</div>
              <div style={{ fontSize: '14px', color: COLORS.textMain, fontWeight: '700' }}>{file.name}</div>
              <div style={{ fontSize: '12px', color: COLORS.textSub, marginTop: '4px' }}>
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </div>
            </div>

            {fileValidationMessage ? (
              <div
                style={{
                  marginBottom: '16px',
                  backgroundColor: COLORS.errorBg,
                  borderRadius: '10px',
                  padding: '12px 14px',
                  color: COLORS.errorText,
                  fontSize: '13px',
                  lineHeight: '1.6',
                }}
              >
                {fileValidationMessage}
              </div>
            ) : null}

            {errorMessage ? (
              <div
                style={{
                  marginBottom: '16px',
                  backgroundColor: COLORS.errorBg,
                  borderRadius: '10px',
                  padding: '12px 14px',
                  color: COLORS.errorText,
                  fontSize: '13px',
                  lineHeight: '1.6',
                }}
              >
                {errorMessage}
              </div>
            ) : null}

            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="example@email.com"
              style={{
                width: '100%',
                padding: '14px 16px',
                marginBottom: '20px',
                border: `1px solid ${COLORS.border}`,
                borderRadius: '8px',
                fontSize: '15px',
                color: COLORS.textMain,
                outline: 'none',
                boxSizing: 'border-box',
              }}
              onFocus={(event) => {
                event.currentTarget.style.borderColor = COLORS.brand;
              }}
              onBlur={(event) => {
                event.currentTarget.style.borderColor = COLORS.border;
              }}
            />

            <button
              onClick={handleEmailSubmit}
              disabled={isUploading || Boolean(fileValidationMessage)}
              style={{
                width: '100%',
                backgroundColor: isUploading || fileValidationMessage ? '#CCCCCC' : COLORS.brand,
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: '600',
                padding: '14px',
                borderRadius: '8px',
                border: 'none',
                cursor: isUploading || fileValidationMessage ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(event) => {
                if (!isUploading && !fileValidationMessage) {
                  event.currentTarget.style.backgroundColor = COLORS.brandDark;
                }
              }}
              onMouseLeave={(event) => {
                if (!isUploading && !fileValidationMessage) {
                  event.currentTarget.style.backgroundColor = COLORS.brand;
                }
              }}
            >
              {isUploading ? '요청 전송 중...' : '분석 요청 보내기'}
            </button>
          </div>
        ) : (
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                width: '80px',
                height: '80px',
                backgroundColor: '#E8F5E9',
                borderRadius: '50%',
                margin: '0 auto 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CheckCircle size={48} color="#4CAF50" />
            </div>

            <h2
              style={{
                fontSize: '24px',
                fontWeight: '700',
                color: COLORS.textMain,
                marginBottom: '12px',
              }}
            >
              분석 요청이 접수됐습니다.
            </h2>

            <p
              style={{
                fontSize: '14px',
                color: COLORS.textSub,
                lineHeight: '1.7',
                marginBottom: '20px',
              }}
            >
              요청 이메일: <strong style={{ color: COLORS.brand }}>{email}</strong>
            </p>

            <div
              style={{
                backgroundColor: COLORS.successBg,
                borderRadius: '10px',
                padding: '14px 16px',
                marginBottom: '16px',
                color: COLORS.successText,
                fontSize: '13px',
                lineHeight: '1.6',
                textAlign: 'left',
              }}
            >
              {requestMessage}
            </div>

            <div
              style={{
                backgroundColor: COLORS.brandLight,
                border: `1px solid ${COLORS.border}`,
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '24px',
                textAlign: 'left',
              }}
            >
              <p
                style={{
                  fontSize: '13px',
                  color: COLORS.textMain,
                  lineHeight: '1.6',
                  margin: 0,
                }}
              >
                현재 이 흐름은 레거시 분석 접수까지만 연결돼 있습니다.
                <br />
                상세 결과 확인 방식은 백엔드 교체 단계에서 다시 정리될 예정입니다.
              </p>
            </div>

            <button
              onClick={handleClose}
              style={{
                width: '100%',
                backgroundColor: COLORS.brand,
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: '600',
                padding: '14px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.backgroundColor = COLORS.brandDark;
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.backgroundColor = COLORS.brand;
              }}
            >
              확인
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
