import { type ChangeEvent, type DragEvent, useState } from 'react';
import { AlertCircle, FileText, Upload } from 'lucide-react';
import { scanAPI } from '../api/scan';
import { Header } from '../components/common/Header';

type Notice = {
  kind: 'success' | 'error';
  message: string;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_FILE_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']);

const getFileKey = (file: File) => `${file.name}:${file.size}:${file.lastModified}`;

const validateFile = (file: File) => {
  if (!ALLOWED_FILE_TYPES.has(file.type)) {
    return `${file.name}: PDF, JPG, PNG 파일만 업로드할 수 있습니다.`;
  }

  if (file.size > MAX_FILE_SIZE) {
    return `${file.name}: 파일 크기는 10MB를 초과할 수 없습니다.`;
  }

  return '';
};

export default function ScanPage() {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const addFiles = (nextFiles: File[]) => {
    if (nextFiles.length === 0) {
      return;
    }

    const errors: string[] = [];
    const acceptedFiles: File[] = [];

    nextFiles.forEach((file) => {
      const validationMessage = validateFile(file);

      if (validationMessage) {
        errors.push(validationMessage);
        return;
      }

      acceptedFiles.push(file);
    });

    if (acceptedFiles.length > 0) {
      setUploadedFiles((prev) => {
        const existingKeys = new Set(prev.map(getFileKey));
        const uniqueFiles = acceptedFiles.filter((file) => !existingKeys.has(getFileKey(file)));

        return [...prev, ...uniqueFiles];
      });
      setNotice(
        errors.length > 0
          ? {
              kind: 'error',
              message: errors.join('\n'),
            }
          : null,
      );
      return;
    }

    setNotice({
      kind: 'error',
      message: errors.join('\n'),
    });
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  };

  const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files) {
      return;
    }

    addFiles(Array.from(event.target.files));
    event.target.value = '';
  };

  const handleRemoveFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, fileIndex) => fileIndex !== index));
  };

  const handleAnalyze = async () => {
    if (uploadedFiles.length === 0) {
      setNotice({
        kind: 'error',
        message: '분석할 파일을 먼저 업로드해 주세요.',
      });
      return;
    }

    setIsAnalyzing(true);
    setNotice(null);

    try {
      const result = await scanAPI.scanDocuments(uploadedFiles);

      if (result.success) {
        setNotice({
          kind: 'success',
          message:
            `${result.message || '문서 분석 요청을 접수했습니다.'}\n` +
            '현재는 상세 결과를 이 화면에서 바로 보여주지 않습니다. 결과 확인 흐름은 후속 연동 단계에서 정리할 예정입니다.',
        });
        setUploadedFiles([]);
        return;
      }

      setNotice({
        kind: 'error',
        message: result.message || '문서 분석 요청에 실패했습니다.',
      });
    } catch (error) {
      console.error('문서 분석 요청 실패:', error);
      setNotice({
        kind: 'error',
        message: '서버 연결 중 오류가 발생했습니다.',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--color-bg-primary)',
      }}
    >
      <Header title="문서 스캔" showBack showLogin />

      <div
        style={{
          padding: 'var(--spacing-lg)',
          textAlign: 'center',
          backgroundColor: 'var(--color-bg-white)',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <div style={{ fontSize: '48px', marginBottom: 'var(--spacing-sm)' }}>문서</div>
        <h2 style={{ marginBottom: 'var(--spacing-sm)' }}>문서 분석 접수</h2>
        <p
          style={{
            fontSize: '14px',
            color: 'var(--color-text-secondary)',
            lineHeight: '1.6',
          }}
        >
          등기부등본, 임대차계약서, 건축물대장 파일을 업로드해 레거시 분석 접수를 보낼 수 있습니다.
        </p>
      </div>

      <div
        style={{
          padding: 'var(--spacing-lg)',
          maxWidth: '800px',
          margin: '0 auto',
        }}
      >
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          style={{
            border: `2px dashed ${isDragging ? 'var(--color-accent-green)' : 'var(--color-border)'}`,
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--spacing-2xl)',
            textAlign: 'center',
            backgroundColor: isDragging ? 'var(--color-accent-green-light)' : 'var(--color-bg-white)',
            transition: 'all 0.2s ease',
            marginBottom: 'var(--spacing-lg)',
          }}
        >
          <Upload
            size={48}
            color={isDragging ? 'var(--color-accent-green)' : 'var(--color-text-light)'}
            style={{ margin: '0 auto var(--spacing-md)' }}
          />
          <h3 style={{ marginBottom: 'var(--spacing-sm)' }}>파일을 드래그하거나 선택해 주세요</h3>
          <p
            style={{
              fontSize: '14px',
              color: 'var(--color-text-secondary)',
              marginBottom: 'var(--spacing-md)',
            }}
          >
            PDF, JPG, PNG 파일만 업로드할 수 있으며 파일당 최대 크기는 10MB입니다.
          </p>
          <input
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
            id="scan-file-upload"
          />
          <label htmlFor="scan-file-upload">
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '12px 24px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-accent-green)',
                backgroundColor: 'var(--color-accent-green)',
                color: 'white',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              파일 선택
            </span>
          </label>
        </div>

        <div
          style={{
            backgroundColor: 'var(--color-info)20',
            border: '1px solid var(--color-info)',
            borderRadius: 'var(--radius-md)',
            padding: 'var(--spacing-md)',
            marginBottom: 'var(--spacing-lg)',
            display: 'flex',
            gap: 'var(--spacing-sm)',
          }}
        >
          <AlertCircle size={20} color="var(--color-info)" style={{ flexShrink: 0 }} />
          <div>
            <p style={{ fontSize: '13px', lineHeight: '1.6' }}>
              <strong>현재 상태:</strong> 이 화면은 업로드와 접수까지만 연결되어 있습니다.
            </p>
            <p
              style={{
                fontSize: '13px',
                lineHeight: '1.6',
                marginTop: 'var(--spacing-xs)',
                color: 'var(--color-text-secondary)',
              }}
            >
              상세 결과 조회 UI와 서버 저장은 아직 후속 연동 단계에 남아 있습니다.
            </p>
          </div>
        </div>

        {notice ? (
          <div
            style={{
              backgroundColor:
                notice.kind === 'success' ? 'rgba(59, 122, 87, 0.08)' : 'rgba(140, 7, 7, 0.08)',
              border: `1px solid ${
                notice.kind === 'success' ? 'rgba(59, 122, 87, 0.2)' : 'rgba(140, 7, 7, 0.2)'
              }`,
              borderRadius: 'var(--radius-md)',
              padding: 'var(--spacing-md)',
              marginBottom: 'var(--spacing-lg)',
              color: notice.kind === 'success' ? '#3B7A57' : '#8C0707',
              whiteSpace: 'pre-line',
              fontSize: '14px',
              lineHeight: '1.6',
            }}
          >
            {notice.message}
          </div>
        ) : null}

        {uploadedFiles.length > 0 ? (
          <div
            style={{
              backgroundColor: 'var(--color-bg-white)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--spacing-md)',
              marginBottom: 'var(--spacing-lg)',
            }}
          >
            <h3 style={{ marginBottom: 'var(--spacing-md)' }}>업로드한 파일 ({uploadedFiles.length})</h3>
            {uploadedFiles.map((file, index) => (
              <div
                key={getFileKey(file)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--spacing-sm)',
                  padding: 'var(--spacing-sm)',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--color-bg-secondary)',
                  marginBottom: index === uploadedFiles.length - 1 ? 0 : 'var(--spacing-sm)',
                }}
              >
                <FileText size={20} color="var(--color-accent-green)" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '14px', fontWeight: 600 }}>{file.name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </div>
                </div>
                <button
                  onClick={() => handleRemoveFile(index)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: 'var(--radius-sm)',
                    border: 'none',
                    backgroundColor: 'var(--color-warning)20',
                    color: 'var(--color-warning)',
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                >
                  삭제
                </button>
              </div>
            ))}
          </div>
        ) : null}

        {uploadedFiles.length > 0 ? (
          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            style={{
              width: '100%',
              padding: '16px',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              backgroundColor: isAnalyzing ? 'var(--color-text-light)' : 'var(--color-accent-green)',
              color: 'white',
              fontWeight: '600',
              fontSize: '16px',
              cursor: isAnalyzing ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            {isAnalyzing ? '요청 전송 중...' : '문서 분석 요청하기'}
          </button>
        ) : null}

        {isAnalyzing ? (
          <div
            style={{
              marginTop: 'var(--spacing-lg)',
              backgroundColor: 'var(--color-bg-white)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--spacing-lg)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '48px',
                height: '48px',
                margin: '0 auto var(--spacing-md)',
                border: '4px solid var(--color-accent-green)',
                borderTopColor: 'transparent',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
              }}
            />
            <p style={{ color: 'var(--color-text-secondary)', lineHeight: '1.6' }}>
              업로드한 문서를 레거시 분석 접수 흐름으로 전달하고 있습니다.
            </p>
          </div>
        ) : null}
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
