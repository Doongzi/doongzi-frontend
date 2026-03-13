import { useState } from 'react';
import { X, AlertTriangle, Shield, TrendingUp } from 'lucide-react';
import { PieChart, Pie, Cell } from 'recharts';
import { checklistAPI } from '../../api/checklist';

interface RiskAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type PropertyType = '아파트' | '오피스텔' | '연립,다세대주택' | '단독,다가구';

type RiskResult = {
  riskLevel: 'safe' | 'warning' | 'danger';
  ratio: number;
  message: string;
  graphData: {
    safeLine: number;
    current: number;
  };
  extraToWarning_만원: number;
  extraToDanger_만원: number;
  mortgageMessage: string;
};

type Notice = {
  kind: 'success' | 'error';
  message: string;
};

const PROPERTY_OPTIONS: Array<{ label: string; value: PropertyType }> = [
  { label: '아파트', value: '아파트' },
  { label: '오피스텔', value: '오피스텔' },
  { label: '연립·다세대', value: '연립,다세대주택' },
  { label: '단독·다가구', value: '단독,다가구' },
];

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
  errorBg: 'rgba(140, 7, 7, 0.08)',
  errorText: '#8C0707',
} as const;

export default function RiskAnalysisModal({ isOpen, onClose }: RiskAnalysisModalProps) {
  const [address, setAddress] = useState('');
  const [deposit, setDeposit] = useState('');
  const [area, setArea] = useState('');
  const [propertyType, setPropertyType] = useState<PropertyType>('아파트');
  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [result, setResult] = useState<RiskResult | null>(null);

  if (!isOpen) {
    return null;
  }

  const handleClose = () => {
    setAddress('');
    setDeposit('');
    setArea('');
    setPropertyType('아파트');
    setIsLoading(false);
    setNotice(null);
    setResult(null);
    onClose();
  };

  const handleAnalyze = async () => {
    if (!address || !deposit || !area) {
      setNotice({
        kind: 'error',
        message: '주소, 보증금, 전용면적을 모두 입력해 주세요.',
      });
      return;
    }

    setIsLoading(true);
    setNotice(null);

    try {
      const response = await checklistAPI.analyzeRisk({
        address,
        deposit: Number(deposit),
        area: Number(area),
        propertyType,
      });

      if (!response.success || !response.result) {
        setNotice({
          kind: 'error',
          message: response.message || '위험도 분석 결과를 불러오지 못했습니다.',
        });
        return;
      }

      setResult(response.result);
      setNotice({
        kind: 'success',
        message: '위험도 분석 결과를 불러왔습니다.',
      });
    } catch (error) {
      console.error('Risk analysis error:', error);
      setNotice({
        kind: 'error',
        message: '위험도 분석 중 오류가 발생했습니다.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getRiskColor = (level: 'safe' | 'warning' | 'danger') => {
    switch (level) {
      case 'safe':
        return COLORS.riskLow;
      case 'warning':
        return COLORS.riskMedium;
      case 'danger':
        return COLORS.riskHigh;
      default:
        return COLORS.textSub;
    }
  };

  const getRiskLabel = (level: 'safe' | 'warning' | 'danger') => {
    switch (level) {
      case 'safe':
        return '안전';
      case 'warning':
        return '주의';
      case 'danger':
        return '위험';
      default:
        return '미확인';
    }
  };

  const getRiskIcon = (level: 'safe' | 'warning' | 'danger') => {
    switch (level) {
      case 'safe':
        return <Shield size={24} />;
      case 'warning':
        return <TrendingUp size={24} />;
      case 'danger':
        return <AlertTriangle size={24} />;
    }
  };

  const getGaugeData = () => [
    { name: '안전', value: 70, color: COLORS.riskLow },
    { name: '주의', value: 10, color: COLORS.riskMedium },
    { name: '위험', value: 20, color: COLORS.riskHigh },
  ];

  const getNeedleAngle = () => {
    const ratio = result?.ratio || 0;
    const normalizedRatio = Math.min(ratio, 100);
    return -90 + normalizedRatio * 1.8;
  };

  const renderNotice = () =>
    notice ? (
      <div
        style={{
          marginBottom: '20px',
          padding: '14px 16px',
          borderRadius: '10px',
          backgroundColor: notice.kind === 'success' ? COLORS.successBg : COLORS.errorBg,
          color: notice.kind === 'success' ? COLORS.successText : COLORS.errorText,
          fontSize: '13px',
          lineHeight: '1.6',
          whiteSpace: 'pre-line',
        }}
      >
        {notice.message}
      </div>
    ) : null;

  const extraToWarning = result?.extraToWarning_만원 ?? 0;
  const extraToDanger = result?.extraToDanger_만원 ?? 0;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '20px',
      }}
      onClick={handleClose}
    >
      <div
        style={{
          backgroundColor: COLORS.bgCard,
          borderRadius: '16px',
          width: '100%',
          maxWidth: '600px',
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
          <h2
            style={{
              fontSize: '20px',
              fontWeight: '700',
              color: COLORS.textMain,
              margin: 0,
            }}
          >
            전세가 위험도 분석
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

          <div style={{ marginBottom: '24px' }}>
            <div style={{ marginBottom: '16px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: COLORS.textMain,
                  marginBottom: '8px',
                }}
              >
                주소
              </label>
              <input
                type="text"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="예: 서울시 강남구 테헤란로 123"
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  border: `1px solid ${COLORS.border}`,
                  fontSize: '14px',
                  color: COLORS.textMain,
                  outline: 'none',
                  boxSizing: 'border-box',
                  marginBottom: '6px',
                }}
                onFocus={(event) => {
                  event.currentTarget.style.borderColor = COLORS.primary;
                }}
                onBlur={(event) => {
                  event.currentTarget.style.borderColor = COLORS.border;
                }}
              />
              <p
                style={{
                  fontSize: '12px',
                  color: COLORS.riskHigh,
                  margin: 0,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <AlertTriangle size={14} />
                주소가 정확할수록 분석 결과가 안정적입니다.
              </p>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: COLORS.textMain,
                  marginBottom: '8px',
                }}
              >
                보증금 (만원)
              </label>
              <input
                type="number"
                value={deposit}
                onChange={(event) => setDeposit(event.target.value)}
                placeholder="예: 40000"
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  border: `1px solid ${COLORS.border}`,
                  fontSize: '14px',
                  color: COLORS.textMain,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                onFocus={(event) => {
                  event.currentTarget.style.borderColor = COLORS.primary;
                }}
                onBlur={(event) => {
                  event.currentTarget.style.borderColor = COLORS.border;
                }}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: COLORS.textMain,
                  marginBottom: '8px',
                }}
              >
                전용면적 (m²)
              </label>
              <input
                type="number"
                value={area}
                onChange={(event) => setArea(event.target.value)}
                placeholder="예: 84"
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  border: `1px solid ${COLORS.border}`,
                  fontSize: '14px',
                  color: COLORS.textMain,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                onFocus={(event) => {
                  event.currentTarget.style.borderColor = COLORS.primary;
                }}
                onBlur={(event) => {
                  event.currentTarget.style.borderColor = COLORS.border;
                }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: COLORS.textMain,
                  marginBottom: '8px',
                }}
              >
                주택 유형
              </label>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '8px',
                }}
              >
                {PROPERTY_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setPropertyType(option.value)}
                    style={{
                      padding: '12px',
                      borderRadius: '8px',
                      border: propertyType === option.value ? 'none' : `1px solid ${COLORS.border}`,
                      backgroundColor: propertyType === option.value ? COLORS.primary : COLORS.bgCard,
                      color: propertyType === option.value ? '#FFFFFF' : COLORS.textSub,
                      fontSize: '14px',
                      fontWeight: propertyType === option.value ? '600' : '500',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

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
              현재는 레거시 위험도 분석 경로를 사용 중입니다. 실제 시세나 권리관계와 차이가 있을 수 있으니
              참고용으로만 확인해 주세요.
            </div>

            <button
              onClick={handleAnalyze}
              disabled={isLoading || !address || !deposit || !area}
              style={{
                width: '100%',
                padding: '14px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: isLoading || !address || !deposit || !area ? '#CCCCCC' : COLORS.primary,
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: '600',
                cursor: isLoading || !address || !deposit || !area ? 'not-allowed' : 'pointer',
              }}
            >
              {isLoading ? '분석 중...' : '위험도 분석 시작'}
            </button>
          </div>

          {result ? (
            <div
              style={{
                padding: '24px',
                borderRadius: '12px',
                backgroundColor: COLORS.bgSub,
                border: `2px solid ${getRiskColor(result.riskLevel)}`,
              }}
            >
              <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                <div style={{ marginBottom: '12px' }}>
                  <div
                    style={{
                      fontSize: '48px',
                      fontWeight: '700',
                      color: getRiskColor(result.riskLevel),
                      lineHeight: '1',
                    }}
                  >
                    {result.ratio.toFixed(1)}%
                  </div>
                  <div style={{ fontSize: '14px', color: COLORS.textSub, marginTop: '4px', marginBottom: '8px' }}>
                    전세가 위험 비율
                  </div>
                  <div
                    style={{
                      fontSize: '18px',
                      fontWeight: '600',
                      color: getRiskColor(result.riskLevel),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                    }}
                  >
                    {getRiskIcon(result.riskLevel)}
                    {getRiskLabel(result.riskLevel)}
                  </div>
                </div>

                <div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
                  <PieChart width={300} height={160}>
                    <Pie
                      data={getGaugeData()}
                      cx={150}
                      cy={150}
                      startAngle={180}
                      endAngle={0}
                      innerRadius={80}
                      outerRadius={120}
                      paddingAngle={0}
                      dataKey="value"
                    >
                      {getGaugeData().map((entry, index) => (
                        <Cell key={`cell-${entry.name}-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>

                  <div
                    style={{
                      position: 'absolute',
                      bottom: '10px',
                      left: '50%',
                      width: '2px',
                      height: '80px',
                      backgroundColor: COLORS.textMain,
                      transformOrigin: 'bottom center',
                      transform: `translateX(-50%) rotate(${getNeedleAngle()}deg)`,
                      transition: 'transform 0.5s ease-out',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: '-6px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        width: '0',
                        height: '0',
                        borderLeft: '6px solid transparent',
                        borderRight: '6px solid transparent',
                        borderBottom: `12px solid ${COLORS.textMain}`,
                      }}
                    />
                  </div>

                  <div
                    style={{
                      position: 'absolute',
                      bottom: '10px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      backgroundColor: COLORS.textMain,
                    }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '0 30px',
                    marginTop: '8px',
                  }}
                >
                  <span style={{ fontSize: '12px', color: COLORS.riskLow, fontWeight: '600' }}>
                    안전
                    <br />
                    0-70%
                  </span>
                  <span style={{ fontSize: '12px', color: COLORS.riskMedium, fontWeight: '600' }}>
                    주의
                    <br />
                    70-80%
                  </span>
                  <span style={{ fontSize: '12px', color: COLORS.riskHigh, fontWeight: '600' }}>
                    위험
                    <br />
                    80-100%
                  </span>
                </div>
              </div>

              <div
                style={{
                  padding: '16px',
                  borderRadius: '8px',
                  backgroundColor: COLORS.bgCard,
                  marginBottom: '16px',
                }}
              >
                <p
                  style={{
                    fontSize: '14px',
                    color: COLORS.textMain,
                    lineHeight: '1.6',
                    margin: 0,
                  }}
                >
                  {result.message}
                </p>
              </div>

              {(extraToWarning > 0 || extraToDanger > 0) ? (
                <div
                  style={{
                    padding: '16px',
                    borderRadius: '8px',
                    backgroundColor: '#FFF9E6',
                    border: '1px solid #FFE082',
                    marginBottom: '16px',
                  }}
                >
                  <h4
                    style={{
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#F57C00',
                      marginBottom: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <AlertTriangle size={16} />
                    추가 확인 금액
                  </h4>
                  {extraToWarning > 0 ? (
                    <p style={{ fontSize: '13px', color: '#424242', lineHeight: '1.6', margin: '0 0 6px 0' }}>
                      주의 구간까지 남은 차이: <strong>{extraToWarning.toLocaleString()}만원</strong>
                    </p>
                  ) : null}
                  {extraToDanger > 0 ? (
                    <p style={{ fontSize: '13px', color: '#424242', lineHeight: '1.6', margin: 0 }}>
                      위험 구간까지 남은 차이: <strong>{extraToDanger.toLocaleString()}만원</strong>
                    </p>
                  ) : null}
                </div>
              ) : null}

              {result.mortgageMessage ? (
                <div
                  style={{
                    padding: '16px',
                    borderRadius: '8px',
                    backgroundColor: '#E3F2FD',
                    border: '1px solid #90CAF9',
                  }}
                >
                  <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#1976D2', marginBottom: '8px' }}>
                    근저당 참고 메모
                  </h4>
                  <p style={{ fontSize: '13px', color: '#424242', lineHeight: '1.6', margin: 0 }}>
                    {result.mortgageMessage}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
