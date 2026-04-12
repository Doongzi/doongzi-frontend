import { useState } from 'react';
import { AlertTriangle, HelpCircle, Shield, TrendingUp, X } from 'lucide-react';
import { Cell, Pie, PieChart } from 'recharts';
import { checklistAPI } from '../../api/checklist';
import type { RiskCheckResponse, RiskLevel, RiskPropertyType } from '../../types/checklist';
import { formatNumberWithCommas, getKoreanCurrencyLabel } from '../../utils/currency';

interface RiskAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type RiskResult = RiskCheckResponse['result'] & {
  extraToWarning_만원?: number;
  extraToDanger_만원?: number;
};

type Notice = {
  kind: 'success' | 'error' | 'info';
  message: string;
};

const PROPERTY_OPTIONS: Array<{ label: string; value: RiskPropertyType }> = [
  { label: '아파트', value: '아파트' },
  { label: '오피스텔', value: '오피스텔' },
  { label: '연립,다세대주택', value: '연립,다세대주택' },
  { label: '단독,다가구', value: '단독,다가구' },
];

const GAUGE_DATA = [
  { name: '안전', value: 70, color: '#4CAF50' },
  { name: '주의', value: 10, color: '#FFC107' },
  { name: '위험', value: 20, color: '#F44336' },
];

const COLORS = {
  bgCard: '#FFFFFF',
  bgSub: '#F9F7F5',
  primary: '#A68263',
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

const getRiskColor = (level: RiskLevel) => {
  switch (level) {
    case 'safe':
      return COLORS.riskLow;
    case 'warning':
      return COLORS.riskMedium;
    case 'danger':
      return COLORS.riskHigh;
    case 'unknown':
      return COLORS.textSub;
  }
};

const getRiskLabel = (level: RiskLevel) => {
  switch (level) {
    case 'safe':
      return '안전';
    case 'warning':
      return '주의';
    case 'danger':
      return '위험';
    case 'unknown':
      return '분석 불가';
  }
};

const getRiskIcon = (level: RiskLevel) => {
  switch (level) {
    case 'safe':
      return <Shield size={24} />;
    case 'warning':
      return <TrendingUp size={24} />;
    case 'danger':
      return <AlertTriangle size={24} />;
    case 'unknown':
      return <HelpCircle size={24} />;
  }
};

const getNeedleAngle = (ratio: number) => {
  if (!Number.isFinite(ratio)) return -90;
  const normalizedRatio = Math.min(Math.max(ratio, 0), 100);
  return -90 + normalizedRatio * 1.8;
};

const getExtraToWarning = (result: RiskResult | null) =>
  Number(result?.extraToWarningAmount ?? result?.extraToWarning_만원 ?? 0);

const getExtraToDanger = (result: RiskResult | null) =>
  Number(result?.extraToDangerAmount ?? result?.extraToDanger_만원 ?? 0);

export default function RiskAnalysisModal({ isOpen, onClose }: RiskAnalysisModalProps) {
  const [address, setAddress] = useState('');
  const [deposit, setDeposit] = useState('');
  const [area, setArea] = useState('');
  const [propertyType, setPropertyType] = useState<RiskPropertyType>('아파트');
  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [result, setResult] = useState<RiskResult | null>(null);

  if (!isOpen) {
    return null;
  }

  const extraToWarning = getExtraToWarning(result);
  const extraToDanger = getExtraToDanger(result);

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
    if (!address.trim() || !deposit.trim() || !area.trim()) {
      setNotice({
        kind: 'error',
        message: '주소, 보증금, 전용면적을 모두 입력해 주세요.',
      });
      return;
    }

    const depositNumber = Number(deposit.replace(/,/g, ''));
    const areaNumber = Number(area);

    if (!Number.isFinite(depositNumber) || depositNumber <= 0) {
      setNotice({
        kind: 'error',
        message: '보증금은 0보다 큰 숫자로 입력해 주세요.',
      });
      return;
    }

    if (!Number.isFinite(areaNumber) || areaNumber <= 0) {
      setNotice({
        kind: 'error',
        message: '전용면적은 0보다 큰 숫자로 입력해 주세요.',
      });
      return;
    }

    setIsLoading(true);
    setNotice(null);

    try {
      const response = await checklistAPI.analyzeRisk({
        address: address.trim(),
        deposit: depositNumber,
        area: areaNumber,
        propertyType,
      });

      if (!response.success || !response.result) {
        setNotice({
          kind: 'error',
          message: response.message || '레거시 위험도 분석 응답을 불러오지 못했습니다.',
        });
        return;
      }

      const VALID_RISK_LEVELS = new Set<string>(['safe', 'warning', 'danger']);
      const raw = response.result as RiskResult;
      const normalized: RiskResult = VALID_RISK_LEVELS.has(raw.riskLevel)
        ? raw
        : { ...raw, riskLevel: 'unknown' as const };
      setResult(normalized);
      setNotice({
        kind: normalized.riskLevel === 'unknown' ? 'error' : 'success',
        message:
          normalized.riskLevel === 'unknown'
            ? '서버에서 유효하지 않은 위험도 등급이 반환되었습니다.'
            : '레거시 위험도 분석 결과를 불러왔습니다. 입력 기반 참고용 결과로 확인해 주세요.',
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
            전세 위험도 분석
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
            현재 위험도 분석은 레거시 checklist 경로 기반의 참고용 계산입니다. 주소 유효성 검증,
            실시세 연동, 새 백엔드 risk API 결과와는 다릅니다.
          </div>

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
                placeholder="예: 서울특별시 마포구 독막로 123"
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
                입력한 주소를 그대로 전달하며, 별도 정합성 검증은 하지 않습니다.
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
                inputMode="numeric"
                value={deposit}
                onChange={(event) => setDeposit(formatNumberWithCommas(event.target.value))}
                placeholder="예: 40,000"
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
              />
              {getKoreanCurrencyLabel(deposit) && (
                <p style={{ margin: '6px 0 0', fontSize: '12px', color: COLORS.textSub }}>
                  {getKoreanCurrencyLabel(deposit)}
                </p>
              )}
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
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleAnalyze}
              disabled={isLoading || !address.trim() || !deposit.trim() || !area.trim()}
              style={{
                width: '100%',
                padding: '14px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor:
                  isLoading || !address.trim() || !deposit.trim() || !area.trim()
                    ? '#CCCCCC'
                    : COLORS.primary,
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: '600',
                cursor:
                  isLoading || !address.trim() || !deposit.trim() || !area.trim()
                    ? 'not-allowed'
                    : 'pointer',
              }}
            >
              {isLoading ? '레거시 위험도 계산 중...' : '레거시 위험도 분석 실행'}
            </button>
          </div>

          {result?.riskLevel === 'unknown' ? (
            <div
              style={{
                padding: '24px',
                borderRadius: '12px',
                backgroundColor: COLORS.bgSub,
                border: `2px solid ${COLORS.textSub}`,
                textAlign: 'center',
              }}
            >
              <HelpCircle size={40} color={COLORS.textSub} style={{ marginBottom: '12px' }} />
              <p style={{ fontSize: '15px', fontWeight: 600, color: COLORS.textMain, margin: '0 0 8px' }}>
                분석 결과를 불러올 수 없습니다
              </p>
              <p style={{ fontSize: '13px', color: COLORS.textSub, margin: 0, lineHeight: 1.6 }}>
                서버에서 유효한 위험도 등급을 반환하지 않았습니다. 잠시 후 다시 시도해 주세요.
              </p>
            </div>
          ) : result ? (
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
                    {Number.isFinite(result.ratio) ? result.ratio.toFixed(1) : '-'}%
                  </div>
                  <div style={{ fontSize: '14px', color: COLORS.textSub, marginTop: '4px', marginBottom: '8px' }}>
                    입력 기반 전세 위험 비율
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
                      data={GAUGE_DATA}
                      cx={150}
                      cy={150}
                      startAngle={180}
                      endAngle={0}
                      innerRadius={80}
                      outerRadius={120}
                      paddingAngle={0}
                      dataKey="value"
                    >
                      {GAUGE_DATA.map((entry, index) => (
                        <Cell key={`${entry.name}-${index}`} fill={entry.color} />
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
                      transform: `translateX(-50%) rotate(${getNeedleAngle(result.ratio)}deg)`,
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
                  marginBottom: extraToWarning > 0 || extraToDanger > 0 || result.mortgageMessage ? '16px' : 0,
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

              {extraToWarning > 0 || extraToDanger > 0 ? (
                <div
                  style={{
                    padding: '16px',
                    borderRadius: '8px',
                    backgroundColor: '#FFF9E6',
                    border: '1px solid #FFE082',
                    marginBottom: result.mortgageMessage ? '16px' : 0,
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
                    구간 별 차이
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
                    근저당 참고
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
