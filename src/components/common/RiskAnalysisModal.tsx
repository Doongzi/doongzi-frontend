import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  X,
} from 'lucide-react';
import { checklistAPI } from '../../api/checklist';
import { nestsAPI } from '../../api/nests';
import type {
  RiskAnalysisData,
  RiskLevel,
  RiskReportData,
} from '../../types/checklist';
import type { NestSummary, PropertyType } from '../../types/profile';
import { PROPERTY_TYPE_LABELS } from '../../types/profile';
import { formatManwonToKorean, formatNumberWithCommas, getKoreanCurrencyLabel } from '../../utils/currency';
import InlineFeedback from './InlineFeedback';

interface RiskAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  nestId: string | null;
}

type Notice = {
  kind: 'success' | 'error' | 'info';
  message: string;
};

const COLORS = {
  bgCard: '#FFFFFF',
  bgSub: '#F9F7F5',
  primary: '#A68263',
  textMain: '#402211',
  textSub: '#857162',
  border: '#E6D8CC',
  riskSafe: '#3B7A57',
  riskCaution: '#FFC107',
  riskDanger: '#F57C00',
  riskCritical: '#C62828',
  successBg: 'rgba(59, 122, 87, 0.08)',
  successText: '#3B7A57',
  infoBg: 'rgba(120, 144, 156, 0.12)',
  infoText: '#50636F',
  errorBg: 'rgba(140, 7, 7, 0.08)',
  errorText: '#8C0707',
  warningBg: '#FFF9E6',
  warningBorder: '#FFE082',
} as const;

const RISK_LEVEL_LABEL: Record<RiskLevel, string> = {
  SAFE: '안전',
  CAUTION: '주의',
  DANGER: '위험',
  CRITICAL: '심각',
};

const RISK_LEVEL_COLOR: Record<RiskLevel, string> = {
  SAFE: COLORS.riskSafe,
  CAUTION: COLORS.riskCaution,
  DANGER: COLORS.riskDanger,
  CRITICAL: COLORS.riskCritical,
};

const RiskLevelIcon = ({ level, size = 24 }: { level: RiskLevel; size?: number }) => {
  switch (level) {
    case 'SAFE':
      return <ShieldCheck size={size} />;
    case 'CAUTION':
      return <Shield size={size} />;
    case 'DANGER':
      return <ShieldAlert size={size} />;
    case 'CRITICAL':
      return <ShieldOff size={size} />;
  }
};

const isRiskLevel = (value: unknown): value is RiskLevel =>
  value === 'SAFE' || value === 'CAUTION' || value === 'DANGER' || value === 'CRITICAL';

/**
 * 신규 분석(POST /analysis/risk)은 상세 입력값까지 담은 RiskAnalysisData를,
 * 저장 결과 복원(GET /analysis/risk)은 상세값이 없는 RiskReportData를 반환한다.
 * 두 출처를 더미 0/null로 합치지 않고 판별 유니온으로 구분해 렌더한다.
 */
type RiskResult =
  | { source: 'analysis'; data: RiskAnalysisData }
  | { source: 'report'; data: RiskReportData };

const formatWonAsManwon = (won: number): string => {
  if (!Number.isFinite(won)) return '-';
  const manwon = Math.round(won / 10_000);
  return formatManwonToKorean(manwon);
};

const extractAxiosErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const detail =
      (error.response?.data as { detail?: string; message?: string } | undefined)?.detail
      ?? (error.response?.data as { detail?: string; message?: string } | undefined)?.message;

    if (status === 429) {
      return detail ?? '요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.';
    }
    if (status === 404) {
      return detail ?? '시세 또는 둥지 정보를 찾을 수 없습니다.';
    }
    if (status === 400) {
      return detail ?? '입력 정보가 부족합니다. 둥지 상세 정보를 확인해 주세요.';
    }
    if (status === 403) {
      return detail ?? '접근 권한이 없습니다.';
    }
    return detail ?? `위험도 분석 중 오류가 발생했습니다. (HTTP ${status ?? '?'})`;
  }

  return error instanceof Error ? error.message : '위험도 분석 중 오류가 발생했습니다.';
};

export default function RiskAnalysisModal({ isOpen, onClose, nestId }: RiskAnalysisModalProps) {
  const [nest, setNest] = useState<NestSummary | null>(null);
  const [isLoadingNest, setIsLoadingNest] = useState(false);
  const [seniorInput, setSeniorInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [result, setResult] = useState<RiskResult | null>(null);

  useEffect(() => {
    if (!isOpen || !nestId) {
      return;
    }

    let cancelled = false;
    setIsLoadingNest(true);
    setNotice(null);
    setResult(null);
    setSeniorInput('');

    Promise.allSettled([
      nestsAPI.get(nestId),
      checklistAPI.getRiskReport(nestId),
    ])
      .then(([nestRes, reportRes]) => {
        if (cancelled) return;

        if (nestRes.status === 'fulfilled') {
          setNest(nestRes.value);
        } else {
          setNotice({
            kind: 'error',
            message: extractAxiosErrorMessage(nestRes.reason),
          });
          return;
        }

        if (reportRes.status === 'fulfilled' && reportRes.value) {
          const report = reportRes.value;
          if (!isRiskLevel(report.risk_level)) return;
          setResult({ source: 'report', data: report });
          setNotice({
            kind: 'info',
            message: report.is_stale
              ? '이전 분석 결과를 불러왔어요. 7일이 경과해 다시 분석을 권장해요.'
              : '이전 분석 결과를 불러왔어요. 다시 분석하면 최신 시세로 갱신돼요.',
          });
        }
      })
      .finally(() => {
        if (cancelled) return;
        setIsLoadingNest(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, nestId]);

  if (!isOpen) {
    return null;
  }

  const propertyType: PropertyType | null = nest?.property_type ?? null;
  const isDagagu = propertyType === 'DAGAGU';

  const handleClose = () => {
    setNest(null);
    setSeniorInput('');
    setIsAnalyzing(false);
    setNotice(null);
    setResult(null);
    onClose();
  };

  const handleAnalyze = async () => {
    if (!nestId) {
      setNotice({ kind: 'error', message: '둥지 정보가 없어 분석을 시작할 수 없습니다.' });
      return;
    }

    let seniorClaimAmount: number | null = null;
    if (isDagagu && seniorInput.trim()) {
      const manwon = Number(seniorInput.replace(/,/g, ''));
      if (!Number.isFinite(manwon) || manwon < 0) {
        setNotice({ kind: 'error', message: '선순위채권 금액은 0 이상의 숫자여야 합니다.' });
        return;
      }
      seniorClaimAmount = Math.round(manwon * 10_000);
    }

    setIsAnalyzing(true);
    setNotice(null);
    setResult(null);

    try {
      const data = await checklistAPI.analyzeRisk(nestId, {
        senior_claim_amount: seniorClaimAmount,
      });

      if (!isRiskLevel(data.risk_level)) {
        setNotice({
          kind: 'error',
          message: `서버에서 알 수 없는 위험 등급(${String(data.risk_level)})을 반환했습니다.`,
        });
        return;
      }

      setResult({ source: 'analysis', data });
      setNotice({
        kind: 'success',
        message: '위험도 분석이 완료되었습니다.',
      });
    } catch (error) {
      console.error('Risk analysis error:', error);
      setNotice({
        kind: 'error',
        message: extractAxiosErrorMessage(error),
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const renderNotice = () =>
    notice ? (
      <div style={{ marginBottom: '20px' }}>
        <InlineFeedback kind={notice.kind} message={notice.message} size="md" />
      </div>
    ) : null;

  const renderContext = () => {
    if (isLoadingNest) {
      return (
        <div
          style={{
            padding: '16px',
            borderRadius: '10px',
            backgroundColor: COLORS.bgSub,
            color: COLORS.textSub,
            fontSize: '13px',
            marginBottom: '20px',
          }}
        >
          둥지 정보를 불러오는 중입니다...
        </div>
      );
    }

    if (!nest) {
      return null;
    }

    const depositKorean = formatWonAsManwon(nest.deposit);

    return (
      <div
        style={{
          padding: '16px',
          borderRadius: '10px',
          backgroundColor: COLORS.bgSub,
          marginBottom: '20px',
          border: `1px solid ${COLORS.border}`,
        }}
      >
        <h4
          style={{
            margin: '0 0 12px',
            fontSize: '14px',
            fontWeight: 600,
            color: COLORS.textMain,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Info size={16} /> 분석 대상 둥지
        </h4>
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', fontSize: '13px', lineHeight: 1.7, color: COLORS.textMain }}>
          <li>
            <strong style={{ color: COLORS.textSub, marginRight: '8px' }}>이름</strong>
            {nest.name}
          </li>
          <li>
            <strong style={{ color: COLORS.textSub, marginRight: '8px' }}>주소</strong>
            {nest.address_road}
            {nest.address_detail ? ` ${nest.address_detail}` : ''}
          </li>
          <li>
            <strong style={{ color: COLORS.textSub, marginRight: '8px' }}>주택 유형</strong>
            {propertyType ? PROPERTY_TYPE_LABELS[propertyType] : '미지정'}
          </li>
          <li>
            <strong style={{ color: COLORS.textSub, marginRight: '8px' }}>보증금</strong>
            {depositKorean || `${nest.deposit.toLocaleString('ko-KR')}원`}
          </li>
          <li>
            <strong style={{ color: COLORS.textSub, marginRight: '8px' }}>전용면적</strong>
            {nest.exclusive_area != null ? `${nest.exclusive_area}㎡` : '미입력'}
          </li>
        </ul>
      </div>
    );
  };

  const renderSeniorInput = () => {
    if (!isDagagu) {
      return null;
    }

    return (
      <div style={{ marginBottom: '20px' }}>
        <label
          style={{
            display: 'block',
            fontSize: '14px',
            fontWeight: 600,
            color: COLORS.textMain,
            marginBottom: '8px',
          }}
        >
          선순위 임차인 보증금 합계 (만원, 선택)
        </label>
        <input
          inputMode="numeric"
          value={seniorInput}
          onChange={(event) => setSeniorInput(formatNumberWithCommas(event.target.value))}
          placeholder="예: 50,000 (5억)"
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
        {getKoreanCurrencyLabel(seniorInput) && (
          <p style={{ margin: '6px 0 0', fontSize: '12px', color: COLORS.textSub }}>
            {getKoreanCurrencyLabel(seniorInput)}
          </p>
        )}
        <p style={{ margin: '6px 0 0', fontSize: '12px', color: COLORS.textSub, lineHeight: 1.5 }}>
          다가구 주택은 한 등기부 안에 여러 세대가 묶여 있어요. 나보다 먼저 입주한 세입자들의 보증금
          총액을 입력하면 정확한 위험도를 계산할 수 있어요. 비워 두면 안전/위험 기준 금액을 역산해서
          보여드려요.
        </p>
      </div>
    );
  };

  const renderResult = () => {
    if (!result) return null;

    const gap_ratio = result.data.gap_ratio;
    const risk_level = result.data.risk_level;
    const risk_description = result.data.risk_description ?? '';
    const insurance_eligible = result.data.insurance_eligible;
    const insurance_ineligible_reasons = result.data.insurance_ineligible_reasons;
    // 상세 입력값(rank·선순위·역산기준)은 신규 분석에만 존재한다. 복원 결과면 null.
    const inputs = result.source === 'analysis' ? result.data.inputs : null;
    const threshold = result.source === 'analysis' ? result.data.threshold : null;
    const warnings = result.source === 'analysis'
      ? result.data.warnings
      : result.data.is_stale
        ? ['이전 분석 결과가 7일 이상 경과했어요. 정확한 판정을 위해 다시 분석해 주세요.']
        : [];
    const estimatedPrice = result.source === 'analysis' ? result.data.inputs.estimated_price : result.data.estimated_price;
    const deposit = result.source === 'analysis' ? result.data.inputs.deposit : result.data.deposit;
    const levelColor = RISK_LEVEL_COLOR[risk_level];

    return (
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          backgroundColor: COLORS.bgSub,
          border: `2px solid ${levelColor}`,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div
            style={{
              fontSize: '15px',
              color: COLORS.textSub,
              marginBottom: '8px',
            }}
          >
            깡통전세 위험도 분석
          </div>
          <div
            style={{
              fontSize: '44px',
              fontWeight: 700,
              color: levelColor,
              lineHeight: 1,
              marginBottom: '6px',
            }}
          >
            {Number.isFinite(gap_ratio) ? (100 - gap_ratio).toFixed(1) : '-'}%
          </div>
          <div
            style={{
              fontSize: '12px',
              color: COLORS.textSub,
              marginBottom: '16px',
            }}
          >
            보증금 ÷ 시세
          </div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 14px',
              borderRadius: '999px',
              backgroundColor: levelColor,
              color: '#FFFFFF',
              fontSize: '15px',
              fontWeight: 600,
            }}
          >
            <RiskLevelIcon level={risk_level} size={18} />
            {RISK_LEVEL_LABEL[risk_level]}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '4px',
            marginBottom: '16px',
            fontSize: '11px',
          }}
        >
          {(['SAFE', 'CAUTION', 'DANGER', 'CRITICAL'] as const).map((lvl) => (
            <div
              key={lvl}
              style={{
                padding: '8px 4px',
                borderRadius: '6px',
                textAlign: 'center',
                backgroundColor: lvl === risk_level ? RISK_LEVEL_COLOR[lvl] : '#FFFFFF',
                color: lvl === risk_level ? '#FFFFFF' : COLORS.textSub,
                fontWeight: lvl === risk_level ? 700 : 500,
                border: `1px solid ${RISK_LEVEL_COLOR[lvl]}`,
              }}
            >
              <div>{RISK_LEVEL_LABEL[lvl]}</div>
              <div style={{ fontSize: '10px', marginTop: '2px' }}>
                {lvl === 'SAFE' && '전세가율 ≤ 70%'}
                {lvl === 'CAUTION' && '70–80%'}
                {lvl === 'DANGER' && '80–100%'}
                {lvl === 'CRITICAL' && '전세가율 ≥ 100%'}
              </div>
            </div>
          ))}
        </div>

        {risk_description ? (
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '8px',
              backgroundColor: COLORS.bgCard,
              marginBottom: '12px',
            }}
          >
            <h4
              style={{
                margin: '0 0 8px',
                fontSize: '13px',
                fontWeight: 600,
                color: COLORS.textMain,
              }}
            >
              판정 근거
            </h4>
            <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.6, color: COLORS.textMain, whiteSpace: 'pre-line' }}>
              {risk_description}
            </p>
          </div>
        ) : null}

        <div
          style={{
            padding: '14px 16px',
            borderRadius: '8px',
            backgroundColor: COLORS.bgCard,
            marginBottom: '12px',
          }}
        >
          <h4
            style={{
              margin: '0 0 10px',
              fontSize: '13px',
              fontWeight: 600,
              color: COLORS.textMain,
            }}
          >
            상세
          </h4>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', fontSize: '12.5px', lineHeight: 1.7, color: COLORS.textSub }}>
            <li>
              추정 시세: <strong style={{ color: COLORS.textMain }}>{formatWonAsManwon(estimatedPrice)}</strong>
              {inputs ? <span style={{ marginLeft: '6px' }}>{`(rank ${inputs.price_rank})`}</span> : null}
            </li>
            <li>
              보증금: <strong style={{ color: COLORS.textMain }}>{formatWonAsManwon(deposit)}</strong>
            </li>
            {inputs && inputs.senior_claim_amount != null ? (
              <li>
                선순위채권(입력): <strong style={{ color: COLORS.textMain }}>{formatWonAsManwon(inputs.senior_claim_amount)}</strong>
              </li>
            ) : null}
          </ul>
        </div>

        {threshold ? (
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '8px',
              backgroundColor: COLORS.warningBg,
              border: `1px solid ${COLORS.warningBorder}`,
              marginBottom: '12px',
            }}
          >
            <h4
              style={{
                margin: '0 0 8px',
                fontSize: '13px',
                fontWeight: 600,
                color: '#A66E00',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <AlertTriangle size={16} /> 선순위채권 역산 기준 (다가구)
            </h4>
            <p style={{ margin: '0 0 8px', fontSize: '12.5px', color: COLORS.textMain, lineHeight: 1.6 }}>
              {threshold.message}
            </p>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', fontSize: '12.5px', lineHeight: 1.7, color: COLORS.textSub }}>
              <li>SAFE 기준: <strong style={{ color: COLORS.textMain }}>{formatWonAsManwon(threshold.safe_threshold)}</strong> 이하</li>
              <li>CAUTION 기준: <strong style={{ color: COLORS.textMain }}>{formatWonAsManwon(threshold.caution_threshold)}</strong> 이하</li>
              <li>DANGER 기준: <strong style={{ color: COLORS.textMain }}>{formatWonAsManwon(threshold.danger_threshold)}</strong> 이하</li>
            </ul>
          </div>
        ) : null}

        {warnings.length > 0 ? (
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '8px',
              backgroundColor: COLORS.warningBg,
              border: `1px solid ${COLORS.warningBorder}`,
              marginBottom: '12px',
            }}
          >
            <h4
              style={{
                margin: '0 0 8px',
                fontSize: '13px',
                fontWeight: 600,
                color: '#A66E00',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <AlertCircle size={16} /> 주의사항
            </h4>
            <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12.5px', lineHeight: 1.6, color: COLORS.textMain }}>
              {warnings.map((warning, idx) => (
                <li key={`${idx}-${warning.slice(0, 8)}`}>{warning}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div
          style={{
            padding: '14px 16px',
            borderRadius: '8px',
            backgroundColor: '#E3F2FD',
            border: '1px solid #90CAF9',
          }}
        >
          <h4
            style={{
              margin: '0 0 8px',
              fontSize: '13px',
              fontWeight: 600,
              color: '#1976D2',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {insurance_eligible === true ? <CheckCircle2 size={16} /> : insurance_eligible === false ? <AlertTriangle size={16} /> : <HelpCircle size={16} />}
            보증보험 가입 가능 여부
          </h4>
          {insurance_eligible == null ? (
            <p style={{ margin: 0, fontSize: '12.5px', color: '#1565C0', lineHeight: 1.6 }}>
              아직 보증보험 가입 가능 여부 분석 결과가 없거나 7일이 경과했어요. 별도로 보증보험 분석을
              실행하면 또 다른 리스크도 함께 확인할 수 있어요. 지금 바로 해보세요!
            </p>
          ) : insurance_eligible ? (
            <p style={{ margin: 0, fontSize: '12.5px', color: '#1565C0', lineHeight: 1.6 }}>
              현재 조건으로 보증보험 가입 요건을 충족합니다.
            </p>
          ) : (
            <>
              <p style={{ margin: '0 0 6px', fontSize: '12.5px', color: '#C62828', lineHeight: 1.6, fontWeight: 600 }}>
                보증보험 가입이 어려운 사유가 있어요.
              </p>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12.5px', lineHeight: 1.6, color: COLORS.textMain }}>
                {(insurance_ineligible_reasons ?? []).map((reason, idx) => (
                  <li key={`${idx}-${reason.slice(0, 8)}`}>{reason}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    );
  };

  const isAnalyzeDisabled = isAnalyzing || isLoadingNest || !nest;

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
            padding: '20px 24px',
            borderBottom: `1px solid ${COLORS.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <h2
            style={{
              fontSize: '18px',
              fontWeight: 700,
              color: COLORS.textMain,
              margin: 0,
            }}
          >
            깡통전세 위험도 분석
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

          {renderContext()}

          {renderSeniorInput()}

          <button
            onClick={handleAnalyze}
            disabled={isAnalyzeDisabled}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: isAnalyzeDisabled ? '#CCCCCC' : COLORS.primary,
              color: '#FFFFFF',
              fontSize: '15px',
              fontWeight: 600,
              cursor: isAnalyzeDisabled ? 'not-allowed' : 'pointer',
              marginBottom: '20px',
            }}
          >
            {isAnalyzing ? '위험도 분석 중...' : result ? '위험도 분석 다시 실행' : '위험도 분석 실행'}
          </button>

          {renderResult()}
        </div>
      </div>
    </div>
  );
}
