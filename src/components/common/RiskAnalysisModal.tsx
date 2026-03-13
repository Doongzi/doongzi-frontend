import { useState } from 'react';
import { AlertTriangle, Shield, TrendingUp, X } from 'lucide-react';
import { Cell, Pie, PieChart } from 'recharts';
import { checklistAPI } from '../../api/checklist';
import type { RiskCheckResponse, RiskPropertyType } from '../../types/checklist';

interface RiskAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type RiskResult = RiskCheckResponse['result'] & {
  ['extraToWarning_\uB9CC\uC6D0']?: number;
  ['extraToDanger_\uB9CC\uC6D0']?: number;
};

type Notice = {
  kind: 'success' | 'error' | 'info';
  message: string;
};

const PROPERTY_OPTIONS: Array<{ label: string; value: RiskPropertyType }> = [
  { label: '\uC544\uD30C\uD2B8', value: '\uC544\uD30C\uD2B8' },
  { label: '\uC624\uD53C\uC2A4\uD154', value: '\uC624\uD53C\uC2A4\uD154' },
  { label: '\uC5F0\uB9BD,\uB2E4\uC138\uB300\uC8FC\uD0DD', value: '\uC5F0\uB9BD,\uB2E4\uC138\uB300\uC8FC\uD0DD' },
  { label: '\uB2E8\uB3C5,\uB2E4\uAC00\uAD6C', value: '\uB2E8\uB3C5,\uB2E4\uAC00\uAD6C' },
];

const GAUGE_DATA = [
  { name: '\uC548\uC804', value: 70, color: '#4CAF50' },
  { name: '\uC8FC\uC758', value: 10, color: '#FFC107' },
  { name: '\uC704\uD5D8', value: 20, color: '#F44336' },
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

const getRiskColor = (level: 'safe' | 'warning' | 'danger') => {
  switch (level) {
    case 'safe':
      return COLORS.riskLow;
    case 'warning':
      return COLORS.riskMedium;
    case 'danger':
      return COLORS.riskHigh;
  }
};

const getRiskLabel = (level: 'safe' | 'warning' | 'danger') => {
  switch (level) {
    case 'safe':
      return '\uC548\uC804';
    case 'warning':
      return '\uC8FC\uC758';
    case 'danger':
      return '\uC704\uD5D8';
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

const getNeedleAngle = (ratio: number) => {
  const normalizedRatio = Math.min(Math.max(ratio, 0), 100);
  return -90 + normalizedRatio * 1.8;
};

const getExtraToWarning = (result: RiskResult | null) =>
  Number(result?.extraToWarningAmount ?? result?.['extraToWarning_\uB9CC\uC6D0'] ?? 0);

const getExtraToDanger = (result: RiskResult | null) =>
  Number(result?.extraToDangerAmount ?? result?.['extraToDanger_\uB9CC\uC6D0'] ?? 0);

export default function RiskAnalysisModal({ isOpen, onClose }: RiskAnalysisModalProps) {
  const [address, setAddress] = useState('');
  const [deposit, setDeposit] = useState('');
  const [area, setArea] = useState('');
  const [propertyType, setPropertyType] = useState<RiskPropertyType>('\uC544\uD30C\uD2B8');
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
    setPropertyType('\uC544\uD30C\uD2B8');
    setIsLoading(false);
    setNotice(null);
    setResult(null);
    onClose();
  };

  const handleAnalyze = async () => {
    if (!address.trim() || !deposit.trim() || !area.trim()) {
      setNotice({
        kind: 'error',
        message: '\uC8FC\uC18C, \uBCF4\uC99D\uAE08, \uC804\uC6A9\uBA74\uC801\uC744 \uBAA8\uB450 \uC785\uB825\uD574 \uC8FC\uC138\uC694.',
      });
      return;
    }

    const depositNumber = Number(deposit);
    const areaNumber = Number(area);

    if (!Number.isFinite(depositNumber) || depositNumber <= 0) {
      setNotice({
        kind: 'error',
        message: '\uBCF4\uC99D\uAE08\uC740 0\uBCF4\uB2E4 \uD070 \uC22B\uC790\uB85C \uC785\uB825\uD574 \uC8FC\uC138\uC694.',
      });
      return;
    }

    if (!Number.isFinite(areaNumber) || areaNumber <= 0) {
      setNotice({
        kind: 'error',
        message: '\uC804\uC6A9\uBA74\uC801\uC740 0\uBCF4\uB2E4 \uD070 \uC22B\uC790\uB85C \uC785\uB825\uD574 \uC8FC\uC138\uC694.',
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
          message:
            response.message ||
            '\uB808\uAC70\uC2DC \uC704\uD5D8\uB3C4 \uBD84\uC11D \uC751\uB2F5\uC744 \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.',
        });
        return;
      }

      setResult(response.result as RiskResult);
      setNotice({
        kind: 'success',
        message:
          '\uB808\uAC70\uC2DC \uC704\uD5D8\uB3C4 \uBD84\uC11D \uACB0\uACFC\uB97C \uBD88\uB7EC\uC654\uC2B5\uB2C8\uB2E4. \uC785\uB825 \uAE30\uBC18 \uCC38\uACE0\uC6A9 \uACB0\uACFC\uB85C \uD655\uC778\uD574 \uC8FC\uC138\uC694.',
      });
    } catch (error) {
      console.error('Risk analysis error:', error);
      setNotice({
        kind: 'error',
        message: '\uC704\uD5D8\uB3C4 \uBD84\uC11D \uC911 \uC624\uB958\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4.',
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
            \uC804\uC138 \uC704\uD5D8\uB3C4 \uBD84\uC11D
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
            \uD604\uC7AC \uC704\uD5D8\uB3C4 \uBD84\uC11D\uC740 \uB808\uAC70\uC2DC checklist \uACBD\uB85C \uAE30\uBC18\uC758 \uCC38\uACE0\uC6A9 \uACC4\uC0B0\uC785\uB2C8\uB2E4.
            \uC8FC\uC18C \uC720\uD6A8\uC131 \uAC80\uC99D, \uC2E4\uC2DC\uC138 \uC5F0\uB3D9, \uC0C8 \uBC31\uC5D4\uB4DC risk API \uACB0\uACFC\uC640\uB294
            \uB2E4\uB985\uB2C8\uB2E4.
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
                \uC8FC\uC18C
              </label>
              <input
                type="text"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="\uC608: \uC11C\uC6B8\uD2B9\uBCC4\uC2DC \uB9C8\uD3EC\uAD6C \uB3C5\uB9C9\uB85C 123"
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
                \uC785\uB825\uD55C \uC8FC\uC18C\uB97C \uADF8\uB300\uB85C \uC804\uB2EC\uD558\uBA70, \uBCC4\uB3C4 \uC815\uD569\uC131 \uAC80\uC99D\uC740 \uD558\uC9C0
                \uC54A\uC2B5\uB2C8\uB2E4.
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
                \uBCF4\uC99D\uAE08 (\uB9CC\uC6D0)
              </label>
              <input
                type="number"
                value={deposit}
                onChange={(event) => setDeposit(event.target.value)}
                placeholder="\uC608: 40000"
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
                \uC804\uC6A9\uBA74\uC801 (m\u00B2)
              </label>
              <input
                type="number"
                value={area}
                onChange={(event) => setArea(event.target.value)}
                placeholder="\uC608: 84"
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
                \uC8FC\uD0DD \uC720\uD615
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
              {isLoading ? '\uB808\uAC70\uC2DC \uC704\uD5D8\uB3C4 \uACC4\uC0B0 \uC911...' : '\uB808\uAC70\uC2DC \uC704\uD5D8\uB3C4 \uBD84\uC11D \uC2E4\uD589'}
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
                    \uC785\uB825 \uAE30\uBC18 \uC804\uC138 \uC704\uD5D8 \uBE44\uC728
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
                    \uC548\uC804
                    <br />
                    0-70%
                  </span>
                  <span style={{ fontSize: '12px', color: COLORS.riskMedium, fontWeight: '600' }}>
                    \uC8FC\uC758
                    <br />
                    70-80%
                  </span>
                  <span style={{ fontSize: '12px', color: COLORS.riskHigh, fontWeight: '600' }}>
                    \uC704\uD5D8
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

              {(extraToWarning > 0 || extraToDanger > 0) ? (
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
                    \uAD6C\uAC04 \uBCC4 \uCC28\uC774
                  </h4>
                  {extraToWarning > 0 ? (
                    <p style={{ fontSize: '13px', color: '#424242', lineHeight: '1.6', margin: '0 0 6px 0' }}>
                      \uC8FC\uC758 \uAD6C\uAC04\uAE4C\uC9C0 \uB0A8\uC740 \uCC28\uC774: <strong>{extraToWarning.toLocaleString()}\uB9CC\uC6D0</strong>
                    </p>
                  ) : null}
                  {extraToDanger > 0 ? (
                    <p style={{ fontSize: '13px', color: '#424242', lineHeight: '1.6', margin: 0 }}>
                      \uC704\uD5D8 \uAD6C\uAC04\uAE4C\uC9C0 \uB0A8\uC740 \uCC28\uC774: <strong>{extraToDanger.toLocaleString()}\uB9CC\uC6D0</strong>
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
                    \uADFC\uC800\uB2F9 \uCC38\uACE0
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
