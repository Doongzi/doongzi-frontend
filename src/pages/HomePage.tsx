import { type ChangeEvent, useState } from 'react';
import { ChevronRight, ChevronsRight, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navigation from '../components/common/Navigation';
import NestScanModal from '../components/common/NestScanModal';
import { routes } from '../routes/paths';

export default function HomePage() {
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (file) {
      setSelectedFile(file);
    }

    event.target.value = '';
  };

  const COLORS = {
    bg: '#F2E5D5',
    textMain: '#402211',
    textSub: '#A68263',
    brand: 'rgba(166, 130, 99, 1)',
    brandLight: 'rgba(166, 130, 99, 0.1)',
    danger: '#8D0707',
    border: '#E6D8CC',
    success: '#3B7A57',
  } as const;

  const glassStyle = {
    background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(245, 240, 235, 0.5) 100%)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.9)',
    boxShadow: '0 8px 32px 0 rgba(166, 130, 99, 0.15)',
    borderRadius: '24px',
  } as const;

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '80px', backgroundColor: COLORS.bg }}>
      <Navigation />

      <svg width="0" height="0" style={{ position: 'absolute', visibility: 'hidden' }}>
        <defs>
          <linearGradient id="arrow-gradient" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="24" y2="0">
            <stop offset="20%" stopColor={COLORS.brand} />
            <stop offset="110%" stopColor={COLORS.danger} />
          </linearGradient>
        </defs>
      </svg>

      <div style={{ textAlign: 'center', padding: '60px 20px 32px' }}>
        <div
          style={{
            display: 'inline-block',
            padding: '8px 16px',
            borderRadius: '30px',
            background: COLORS.brandLight,
            color: COLORS.brand,
            fontSize: '15px',
            fontWeight: '600',
            marginBottom: '16px',
          }}
        >
          전월세 계약 전 점검 흐름
        </div>
        <h1
          style={{
            fontSize: '42px',
            fontWeight: '800',
            color: COLORS.textMain,
            marginBottom: '12px',
            letterSpacing: '-0.5px',
          }}
        >
          둥지에서 계약 전 점검을 시작하세요
        </h1>
        <p style={{ fontSize: '17px', color: COLORS.danger, fontWeight: 500 }}>
          문서 접수, 체크리스트 확인, 발급 테스트 흐름을 현재 구조 기준으로 바로 확인할 수 있습니다.
        </p>
      </div>

      <div
        style={{
          maxWidth: '980px',
          margin: '0 auto 32px',
          padding: '0 24px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          justifyContent: 'center',
        }}
      >
        {[
          { label: 'Auth', value: '연결됨', color: COLORS.success },
          { label: 'Scan', value: '레거시 접수', color: COLORS.brand },
          { label: 'Checklist', value: '브라우저 임시 저장', color: COLORS.danger },
        ].map((item) => (
          <div
            key={item.label}
            style={{
              ...glassStyle,
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              minWidth: '180px',
            }}
          >
            <strong style={{ color: COLORS.textMain, fontSize: '14px' }}>{item.label}</strong>
            <span style={{ color: item.color, fontSize: '13px', fontWeight: 700 }}>{item.value}</span>
          </div>
        ))}
      </div>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 24px' }}>
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.4)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.07)',
            borderRadius: '40px',
            padding: '40px',
            border: `1px solid ${COLORS.border}`,
            marginBottom: '32px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'row', gap: '16px', alignItems: 'stretch', flexWrap: 'wrap' }}>
            <label
              style={{
                ...glassStyle,
                flex: '0 0 320px',
                padding: '32px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'transform 0.2s',
                position: 'relative',
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.transform = 'translateY(-4px)';
                event.currentTarget.style.borderColor = COLORS.brand;
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.transform = 'translateY(0)';
                event.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.9)';
              }}
            >
              <input type="file" onChange={handleFileSelect} accept=".pdf,.jpg,.jpeg,.png" hidden />
              <div
                style={{
                  background: COLORS.brand,
                  color: 'white',
                  padding: '6px 18px',
                  borderRadius: '20px',
                  fontSize: '14px',
                  fontWeight: '500',
                  marginBottom: '20px',
                }}
              >
                레거시 분석 접수
              </div>

              <div
                style={{
                  width: '80px',
                  height: '80px',
                  background: '#F9F7F5',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '16px',
                  boxShadow: 'inset 0 4px 8px rgba(0,0,0,0.05)',
                }}
              >
                <img src="/scan.png" alt="문서 스캔" style={{ width: '100px' }} />
              </div>

              <h3 style={{ fontSize: '24px', fontWeight: '800', color: COLORS.textMain, marginBottom: '12px' }}>
                문서 스캔 시작
              </h3>
              <p style={{ fontSize: '14px', color: COLORS.textSub, lineHeight: '1.6', marginBottom: '24px', flex: 1 }}>
                문서를 업로드해 분석 요청을 보낼 수 있습니다.
                <br />
                현재는 접수와 후속 진입 준비 중심으로 동작합니다.
              </p>

              <div
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '12px',
                  background: COLORS.brand,
                  border: `1px solid ${COLORS.brand}`,
                  color: 'white',
                  height: '52px',
                  fontSize: '17px',
                  fontWeight: '600',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Upload size={20} /> 문서 파일 선택
              </div>
            </label>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ChevronsRight size={56} strokeWidth={3} style={{ stroke: 'url(#arrow-gradient)' }} />
            </div>

            <div
              onClick={() => navigate(routes.checklist)}
              style={{
                ...glassStyle,
                flex: 1,
                minWidth: '320px',
                padding: '32px 48px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                cursor: 'pointer',
                transition: 'transform 0.2s',
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.transform = 'translateY(-4px)';
                event.currentTarget.style.borderColor = COLORS.danger;
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.transform = 'translateY(0)';
                event.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.9)';
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
                <div
                  style={{
                    background: '#EAE0D5',
                    marginBottom: '24px',
                    color: COLORS.danger,
                    padding: '6px 18px',
                    borderRadius: '20px',
                    fontSize: '14px',
                    fontWeight: '500',
                  }}
                >
                  체크리스트 허브
                </div>
                <img src="/rest.png" alt="체크리스트" style={{ width: '80px' }} />
              </div>

              <h3 style={{ fontSize: '24px', fontWeight: '800', color: COLORS.textMain, marginBottom: '12px' }}>
                체크리스트 확인
              </h3>
              <p style={{ fontSize: '14px', color: COLORS.danger, lineHeight: '1.6', marginBottom: '24px' }}>
                로그인 후 체크리스트를 확인하고, 현재 진행 상태를 브라우저에 임시 저장할 수 있습니다.
              </p>

              <div style={{ display: 'grid', gap: '10px', marginBottom: '24px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: '14px',
                    backgroundColor: 'rgba(255,255,255,0.7)',
                  }}
                >
                  <span style={{ color: COLORS.textMain, fontSize: '14px', fontWeight: 600 }}>저장 방식</span>
                  <span style={{ color: COLORS.danger, fontSize: '14px', fontWeight: 700 }}>브라우저 임시 저장</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: '14px',
                    backgroundColor: 'rgba(255,255,255,0.7)',
                  }}
                >
                  <span style={{ color: COLORS.textMain, fontSize: '14px', fontWeight: 600 }}>서버 저장</span>
                  <span style={{ color: COLORS.brand, fontSize: '14px', fontWeight: 700 }}>미연결</span>
                </div>
              </div>

              <div
                style={{
                  width: '100%',
                  padding: '14px',
                  borderRadius: '12px',
                  background: COLORS.danger,
                  color: 'white',
                  border: `1px solid ${COLORS.danger}`,
                  fontSize: '17px',
                  fontWeight: '600',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                  height: '52px',
                }}
              >
                체크리스트 보러가기
                <ChevronRight size={20} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {selectedFile ? (
        <NestScanModal
          isOpen={Boolean(selectedFile)}
          file={selectedFile}
          onClose={() => setSelectedFile(null)}
        />
      ) : null}
    </div>
  );
}
