import { type ReactNode, useEffect, useState } from 'react';
import axios from 'axios';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  ShieldCheck,
  ShieldOff,
  X,
} from 'lucide-react';
import { checklistAPI } from '../../api/checklist';
import { nestsAPI } from '../../api/nests';
import type {
  IneligibleReason,
  InsuranceAnalysisData,
  InsuranceIneligibleCode,
  InsuranceReportData,
  InsuranceStatus,
} from '../../types/checklist';
import type { NestSummary, PropertyType } from '../../types/profile';
import { PROPERTY_TYPE_LABELS } from '../../types/profile';
import { formatManwonToKorean, formatNumberWithCommas, getKoreanCurrencyLabel } from '../../utils/currency';
import InlineFeedback from './InlineFeedback';

interface InsuranceCheckModalProps {
  isOpen: boolean;
  nestId: string | null;
  onClose: () => void;
}

type Notice = {
  kind: 'success' | 'error' | 'info';
  message: ReactNode;
};

const COLORS = {
  bgCard: '#FFFFFF',
  bgSub: '#F9F7F5',
  primary: '#A68263',
  textMain: '#402211',
  textSub: '#857162',
  border: '#E6D8CC',
  eligible: '#3B7A57',
  ineligible: '#C62828',
  pending: '#F57C00',
  successBg: 'rgba(59, 122, 87, 0.08)',
  successText: '#3B7A57',
  infoBg: 'rgba(120, 144, 156, 0.12)',
  infoText: '#50636F',
  errorBg: 'rgba(140, 7, 7, 0.08)',
  errorText: '#8C0707',
  warningBg: '#FFF9E6',
  warningBorder: '#FFE082',
} as const;

const STATUS_LABEL: Record<InsuranceStatus, string> = {
  ELIGIBLE: '가입 가능',
  INELIGIBLE: '가입 불가',
  PENDING: '판정 보류',
};

const STATUS_COLOR: Record<InsuranceStatus, string> = {
  ELIGIBLE: COLORS.eligible,
  INELIGIBLE: COLORS.ineligible,
  PENDING: COLORS.pending,
};

const StatusIcon = ({ status, size = 18 }: { status: InsuranceStatus; size?: number }) => {
  switch (status) {
    case 'ELIGIBLE':
      return <ShieldCheck size={size} />;
    case 'INELIGIBLE':
      return <ShieldOff size={size} />;
    case 'PENDING':
      return <HelpCircle size={size} />;
  }
};

const isInsuranceStatus = (value: unknown): value is InsuranceStatus =>
  value === 'ELIGIBLE' || value === 'INELIGIBLE' || value === 'PENDING';

/**
 * 신규 분석(POST /analysis/insurance)은 상세 분석값(analysis)을 담은 InsuranceAnalysisData를,
 * 저장 결과 복원(GET /analysis/insurance)은 상세값이 없는 InsuranceReportData를 반환한다.
 * 상세값을 0으로 채우지 않고 판별 유니온으로 구분해, 복원 결과에는 상세 블록을 표시하지 않는다.
 */
type InsuranceResult =
  | { source: 'analysis'; data: InsuranceAnalysisData }
  | { source: 'report'; data: InsuranceReportData };

const REASON_TITLE: Record<InsuranceIneligibleCode, string> = {
  DEPOSIT_LIMIT_EXCEEDED: '전세보증금 한도 초과',
  COLLATERAL_RATIO_EXCEEDED: '담보인정비율 초과',
  MORTGAGE_EXCEEDED: '선순위채권비율 초과',
  ILLEGAL_BUILDING: '위반건축물',
  RIGHTS_INFRINGEMENT: '권리침해 (등기부)',
};

const reasonTitle = (code: string): string =>
  (REASON_TITLE as Record<string, string>)[code] ?? '미충족 사유';

const formatWonAsManwon = (won: number | null | undefined): string => {
  if (won == null || !Number.isFinite(won)) return '-';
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
    return detail ?? `보증보험 분석 중 오류가 발생했습니다. (HTTP ${status ?? '?'})`;
  }

  return error instanceof Error ? error.message : '보증보험 분석 중 오류가 발생했습니다.';
};

export default function InsuranceCheckModal({ isOpen, nestId, onClose }: InsuranceCheckModalProps) {
  const [nest, setNest] = useState<NestSummary | null>(null);
  const [isLoadingNest, setIsLoadingNest] = useState(false);
  const [seniorInput, setSeniorInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [result, setResult] = useState<InsuranceResult | null>(null);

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
      checklistAPI.getInsuranceReport(nestId),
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
          setResult({ source: 'report', data: report });
          setNotice({
            kind: 'info',
            message: report.is_stale
              ? '이전 판정 결과를 불러왔어요. 7일이 경과해 다시 분석을 권장해요.'
              : '이전 판정 결과를 불러왔어요. 다시 분석하면 최신 정보로 갱신돼요.',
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
        setNotice({ kind: 'error', message: '선순위 임차인 보증금은 0 이상의 숫자여야 합니다.' });
        return;
      }
      seniorClaimAmount = Math.round(manwon * 10_000);
    }

    setIsAnalyzing(true);
    setNotice(null);
    setResult(null);

    try {
      const data = await checklistAPI.analyzeInsurance(nestId, {
        senior_claim_amount: seniorClaimAmount,
      });

      if (!isInsuranceStatus(data.status)) {
        setNotice({
          kind: 'error',
          message: `서버에서 알 수 없는 판정 상태(${String(data.status)})를 반환했습니다.`,
        });
        return;
      }

      setResult({ source: 'analysis', data });
      setNotice({
        kind: 'success',
        message: '보증보험 가입 가능 여부 분석이 완료되었습니다.',
      });
    } catch (error) {
      console.error('Insurance analysis error:', error);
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
            <strong style={{ color: COLORS.textSub, marginRight: '8px' }}>위반건축물</strong>
            {nest.is_violation_building == null
              ? '미확인'
              : nest.is_violation_building
                ? '위반'
                : '해당 없음'}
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
          다가구는 한 등기부 안에 여러 세대가 묶여 있어요. 나보다 먼저 입주한 세입자들의 보증금
          합계를 입력하면 선순위채권비율(60%)·담보인정비율(90%) 검증이 더 정확해져요.
        </p>
      </div>
    );
  };

  const renderReasonCard = (reason: IneligibleReason, idx: number) => (
    <li
      key={`${idx}-${reason.code}`}
      style={{
        padding: '12px 14px',
        borderRadius: '8px',
        backgroundColor: '#FFEBEE',
        border: '1px solid #FFCDD2',
        marginBottom: '8px',
        listStyle: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '13px',
          fontWeight: 600,
          color: '#C62828',
          marginBottom: '4px',
        }}
      >
        <AlertTriangle size={14} />
        {reasonTitle(reason.code)}
      </div>
      <p style={{ margin: 0, fontSize: '12.5px', color: COLORS.textMain, lineHeight: 1.6 }}>
        {reason.message}
      </p>
    </li>
  );

  const renderResult = () => {
    if (!result) return null;
    const status: InsuranceStatus = result.source === 'analysis'
      ? result.data.status
      : result.data.eligible ? 'ELIGIBLE' : 'INELIGIBLE';
    const ineligible_reasons = result.data.ineligible_reasons;
    const warnings = result.source === 'analysis'
      ? result.data.warnings
      : result.data.is_stale
        ? ['이전 판정 결과가 7일 이상 경과했어요. 정확한 판정을 위해 다시 분석해 주세요.']
        : [];
    // 상세 분석값(analysis)은 신규 분석에만 존재. 복원 결과면 null → 상세 블록 대신 안내 문구.
    const analysis = result.source === 'analysis' ? result.data.analysis : null;
    const statusColor = STATUS_COLOR[status];

    return (
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          backgroundColor: COLORS.bgSub,
          border: `2px solid ${statusColor}`,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div
            style={{
              fontSize: '13px',
              color: COLORS.textSub,
              marginBottom: '8px',
            }}
          >
            HUG 전세보증금반환보증 가입 가능 여부
          </div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 22px',
              borderRadius: '999px',
              backgroundColor: statusColor,
              color: '#FFFFFF',
              fontSize: '18px',
              fontWeight: 700,
            }}
          >
            <StatusIcon status={status} size={22} />
            {STATUS_LABEL[status]}
          </div>
        </div>

        {status === 'ELIGIBLE' ? (
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '8px',
              backgroundColor: COLORS.successBg,
              color: COLORS.successText,
              fontSize: '13px',
              lineHeight: 1.6,
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
            }}
          >
            <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              현재 둥지 조건은 보증금 한도, 담보인정비율(90% 이내), 선순위채권비율(60% 이내),
              위반건축물·권리침해 항목을 모두 충족합니다.
            </span>
          </div>
        ) : null}

        {ineligible_reasons.length > 0 ? (
          <div style={{ marginBottom: '12px' }}>
            <h4
              style={{
                margin: '0 0 8px',
                fontSize: '13px',
                fontWeight: 600,
                color: COLORS.ineligible,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <AlertTriangle size={14} /> 가입 불가 사유 ({ineligible_reasons.length}건)
            </h4>
            <ul style={{ margin: 0, padding: 0 }}>
              {ineligible_reasons.map((reason, idx) => renderReasonCard(reason, idx))}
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
              <AlertCircle size={14} /> 주의사항 / 판정 보류 사유
            </h4>
            <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12.5px', lineHeight: 1.6, color: COLORS.textMain }}>
              {warnings.map((warning, idx) => (
                <li key={`${idx}-${warning.slice(0, 8)}`}>{warning}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {analysis ? (
        <div
          style={{
            padding: '14px 16px',
            borderRadius: '8px',
            backgroundColor: COLORS.bgCard,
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
              지역: <strong style={{ color: COLORS.textMain }}>{analysis.region}</strong>
              <span style={{ marginLeft: '6px' }}>(보증금 한도 {formatWonAsManwon(analysis.deposit_limit)})</span>
            </li>
            <li>
              보증금: <strong style={{ color: COLORS.textMain }}>{formatWonAsManwon(analysis.deposit)}</strong>
            </li>
            <li>
              산출 시세: <strong style={{ color: COLORS.textMain }}>
                {analysis.estimated_price != null ? formatWonAsManwon(analysis.estimated_price) : '미조회'}
              </strong>
            </li>
            <li>
              선순위채권 합계: <strong style={{ color: COLORS.textMain }}>{formatWonAsManwon(analysis.prior_lien_total)}</strong>
            </li>
            <li>
              선순위채권비율: <strong style={{ color: COLORS.textMain }}>
                {analysis.prior_lien_ratio != null ? `${analysis.prior_lien_ratio.toFixed(2)}%` : '미산출'}
              </strong>
              <span style={{ marginLeft: '6px' }}>(기준 60% 이내)</span>
            </li>
            <li>
              담보인정비율: <strong style={{ color: COLORS.textMain }}>
                {analysis.collateral_ratio != null ? `${analysis.collateral_ratio.toFixed(2)}%` : '미산출'}
              </strong>
              <span style={{ marginLeft: '6px' }}>(기준 90% 이내)</span>
            </li>
            <li>
              위반건축물: <strong style={{ color: COLORS.textMain }}>
                {analysis.is_violation_building == null
                  ? '미확인'
                  : analysis.is_violation_building
                    ? '위반'
                    : '해당 없음'}
              </strong>
            </li>
            <li>
              등기부 분석 결과: <strong style={{ color: COLORS.textMain }}>
                {analysis.has_ocr_data ? '확보됨' : '없음'}
              </strong>
            </li>
            <li>
              권리침해: <strong style={{ color: COLORS.textMain }}>
                {analysis.has_rights_infringement
                  ? `있음 (${analysis.rights_infringement_details.join(', ') || '내용 미상'})`
                  : '없음'}
              </strong>
            </li>
          </ul>
        </div>
        ) : (
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '8px',
              backgroundColor: COLORS.bgCard,
              fontSize: '12.5px',
              color: COLORS.textSub,
              lineHeight: 1.6,
            }}
          >
            저장된 판정 결과예요. 보증금·한도·선순위채권 등 상세 분석 수치는 다시 분석하면 확인할 수 있어요.
          </div>
        )}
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
            보증보험 가입 가능 여부 확인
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
            {isAnalyzing ? '보증보험 분석 중...' : result ? '보증보험 가입 가능 여부 다시 확인' : '보증보험 가입 가능 여부 확인'}
          </button>

          {renderResult()}
        </div>
      </div>
    </div>
  );
}
