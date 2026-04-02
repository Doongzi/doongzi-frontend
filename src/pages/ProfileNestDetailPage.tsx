import axios from 'axios';
import { ArrowLeft, House, Pencil, Save, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { nestsAPI } from '../api/nests';
import Navigation from '../components/common/Navigation';
import { useAuth } from '../context/AuthContext';
import { useNest } from '../context/NestContext';
import { routes } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_RADII, WARM_THEME_SHADOWS } from '../styles/theme';
import type { ContractType, NestSummary, PropertyType } from '../types/profile';

type PageState = 'loading' | 'ready' | 'notFound' | 'error';

type EditForm = {
  contractType: ContractType;
  name: string;
  deposit: string;
  rent: string;
  memo: string;
};

const COLORS = WARM_THEME_COLORS;
const RADII = WARM_THEME_RADII;

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  APARTMENT: '아파트',
  OFFICETEL: '오피스텔',
  VILLA: '빌라',
  DETACHED: '단독주택',
  MULTI_FAMILY: '다가구',
  OTHERS: '기타',
};

const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
  JEONSE: '전세',
  WOLSE: '월세',
  BANJEONSE: '반전세',
};

const CONTRACT_TYPE_OPTIONS: Array<{ value: ContractType; label: string }> = [
  { value: 'JEONSE', label: '전세' },
  { value: 'WOLSE', label: '월세' },
  { value: 'BANJEONSE', label: '반전세' },
];

const formatDate = (value: string | null | undefined) => {
  if (!value) return '기록이 없어요';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(parsed);
};

const formatCurrency = (value: number | null | undefined, suffix: string) => {
  if (value === null || value === undefined) return null;
  return `${new Intl.NumberFormat('ko-KR').format(value)}${suffix}`;
};

const parseCurrencyInput = (value: string) => {
  if (!value.trim()) return null;
  const parsed = Number(value.replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
};

const formatApiError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string' && message.trim()) return message;
    const status = error.response?.status;
    if (status === 404) return '둥지를 찾을 수 없어요.';
    if (status === 403) return '이 둥지에 대한 권한이 없어요.';
    if (status && status >= 500) return '서버에서 문제가 생겼어요. 잠시 후 다시 시도해 주세요.';
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return '알 수 없는 오류가 발생했어요.';
};

const nestToEditForm = (nest: NestSummary): EditForm => ({
  contractType: nest.contract_type,
  name: nest.name,
  deposit: String(nest.deposit),
  rent: String(nest.rent),
  memo: nest.memo ?? '',
});

/* ------------------------------------------------------------------ */
/*  입력 필드 스타일                                                    */
/* ------------------------------------------------------------------ */

const inputStyle: React.CSSProperties = {
  width: '100%',
  minHeight: '52px',
  borderRadius: RADII.md,
  border: `1px solid ${COLORS.border}`,
  backgroundColor: COLORS.card,
  padding: '0 16px',
  color: COLORS.textMain,
  fontSize: '15px',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: '8px',
  color: COLORS.textMain,
  fontWeight: 700,
};

const readOnlyFieldStyle: React.CSSProperties = {
  padding: '14px 16px',
  borderRadius: RADII.md,
  backgroundColor: COLORS.cardSoft,
  color: COLORS.textMain,
  fontSize: '15px',
  lineHeight: 1.6,
  minHeight: '24px',
};

/* ------------------------------------------------------------------ */
/*  컴포넌트                                                           */
/* ------------------------------------------------------------------ */

export default function ProfileNestDetailPage() {
  const { nestId } = useParams<{ nestId: string }>();
  const navigate = useNavigate();
  const { isBootstrapped, isLoggedIn } = useAuth();
  const { selectedNestId, selectNest } = useNest();

  const [pageState, setPageState] = useState<PageState>('loading');
  const [nest, setNest] = useState<NestSummary | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<EditForm>({ contractType: 'WOLSE', name: '', deposit: '', rent: '', memo: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  /* 데이터 로딩 */
  useEffect(() => {
    if (!nestId || !isLoggedIn) return;

    let cancelled = false;
    setPageState('loading');

    nestsAPI
      .get(nestId)
      .then((data) => {
        if (cancelled) return;
        setNest(data);
        setPageState('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        if (axios.isAxiosError(err) && err.response?.status === 404) {
          setPageState('notFound');
        } else {
          setErrorMessage(formatApiError(err));
          setPageState('error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [nestId, isLoggedIn]);

  if (!isBootstrapped) return null;

  /* 편집 모드 진입 */
  const startEditing = () => {
    if (!nest) return;
    setEditForm(nestToEditForm(nest));
    setErrorMessage('');
    setStatusMessage('');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setErrorMessage('');
    setStatusMessage('');
  };

  /* 편집 저장 */
  const handleEditSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!nestId || !nest) return;

    setErrorMessage('');

    if (!editForm.name.trim()) {
      setErrorMessage('둥지 이름을 입력해 주세요.');
      return;
    }

    const deposit = parseCurrencyInput(editForm.deposit);
    const rent = parseCurrencyInput(editForm.rent);

    if (deposit === null) {
      setErrorMessage('보증금을 입력해 주세요. (0 이상의 숫자)');
      return;
    }
    if (deposit < 0) {
      setErrorMessage('보증금은 0 이상이어야 합니다.');
      return;
    }

    if (rent === null) {
      setErrorMessage('월세를 입력해 주세요. (0 이상의 숫자)');
      return;
    }
    if (rent < 0) {
      setErrorMessage('월세는 0 이상이어야 합니다.');
      return;
    }

    setIsSubmitting(true);

    try {
      const updated = await nestsAPI.update(nestId, {
        name: editForm.name.trim(),
        contract_type: editForm.contractType,
        deposit,
        rent,
        memo: editForm.memo.trim() || null,
      });
      setNest(updated);
      setIsEditing(false);
      setStatusMessage('둥지 정보를 수정했어요.');
    } catch (err) {
      setErrorMessage(formatApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  /* 삭제 */
  const handleDelete = async () => {
    if (!nestId) return;

    setIsSubmitting(true);
    setShowDeleteConfirm(false);

    try {
      await nestsAPI.remove(nestId);
      if (selectedNestId === nestId) selectNest(null);
      navigate(routes.profile, { replace: true });
    } catch (err) {
      setErrorMessage(formatApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ---- 로딩/에러/404 ---- */

  if (pageState === 'loading') {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0f0f0f' }}>
        <Navigation />
        <main style={{ maxWidth: '1120px', margin: '0 auto', padding: '80px 24px', textAlign: 'center' }}>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '16px' }}>둥지 정보를 불러오는 중이에요...</p>
        </main>
      </div>
    );
  }

  if (pageState === 'notFound') {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0f0f0f' }}>
        <Navigation />
        <main style={{ maxWidth: '960px', margin: '0 auto', padding: '56px 24px 72px' }}>
          <section
            style={{
              backgroundColor: COLORS.card,
              borderRadius: '28px',
              border: `1px solid ${COLORS.border}`,
              padding: '40px 32px',
              textAlign: 'center',
              boxShadow: WARM_THEME_SHADOWS.card,
            }}
          >
            <div
              style={{
                width: '84px',
                height: '84px',
                margin: '0 auto 18px',
                borderRadius: '50%',
                backgroundColor: COLORS.mutedBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: COLORS.primary,
              }}
            >
              <House size={36} />
            </div>
            <h1 style={{ margin: '0 0 12px', color: COLORS.textMain, fontSize: '34px', fontWeight: 800 }}>
              둥지를 찾을 수 없어요
            </h1>
            <p style={{ margin: '0 0 24px', color: COLORS.textSub, fontSize: '15px', lineHeight: 1.6 }}>
              삭제되었거나 접근 권한이 없는 둥지예요.
            </p>
            <button
              onClick={() => navigate(routes.profile)}
              style={{
                minHeight: '52px',
                padding: '0 24px',
                border: 'none',
                borderRadius: RADII.md,
                backgroundColor: COLORS.primary,
                color: COLORS.white,
                fontSize: '15px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              마이페이지로 돌아가기
            </button>
          </section>
        </main>
      </div>
    );
  }

  if (pageState === 'error' || !nest) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0f0f0f' }}>
        <Navigation />
        <main style={{ maxWidth: '960px', margin: '0 auto', padding: '56px 24px 72px' }}>
          <section
            style={{
              backgroundColor: COLORS.card,
              borderRadius: '28px',
              border: `1px solid ${COLORS.border}`,
              padding: '40px 32px',
              textAlign: 'center',
              boxShadow: WARM_THEME_SHADOWS.card,
            }}
          >
            <h1 style={{ margin: '0 0 12px', color: COLORS.textMain, fontSize: '28px', fontWeight: 800 }}>
              오류가 발생했어요
            </h1>
            <p style={{ margin: '0 0 24px', color: COLORS.textSub, fontSize: '15px', lineHeight: 1.6 }}>
              {errorMessage || '둥지 정보를 불러올 수 없어요.'}
            </p>
            <button
              onClick={() => navigate(routes.profile)}
              style={{
                minHeight: '52px',
                padding: '0 24px',
                border: 'none',
                borderRadius: RADII.md,
                backgroundColor: COLORS.primary,
                color: COLORS.white,
                fontSize: '15px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              마이페이지로 돌아가기
            </button>
          </section>
        </main>
      </div>
    );
  }

  /* ---- 정상 렌더링 ---- */

  const propertyTypeLabel = nest.property_type ? PROPERTY_TYPE_LABELS[nest.property_type] : '미설정';
  const fullAddress = [nest.address_road, nest.address_detail].filter(Boolean).join(' ');

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0f0f0f' }}>
      <Navigation />
      <main style={{ maxWidth: '1120px', margin: '0 auto', padding: '40px 24px 72px' }}>
        {/* 헤더 */}
        <section style={{ padding: '24px 0 36px' }}>
          <button
            onClick={() => navigate(routes.profile)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              border: 'none',
              background: 'transparent',
              color: 'rgba(255,255,255,0.72)',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
              padding: 0,
              marginBottom: '28px',
            }}
          >
            <ArrowLeft size={16} />
            마이페이지로 돌아가기
          </button>

          <h1
            style={{
              margin: '0 0 8px',
              color: '#ffffff',
              fontSize: 'clamp(2.2rem, 6vw, 3rem)',
              lineHeight: 1.08,
              letterSpacing: '-0.05em',
              fontWeight: 800,
            }}
          >
            {nest.name}
          </h1>
          <p style={{ margin: '0 0 8px', color: 'rgba(255,255,255,0.6)', fontSize: '16px', lineHeight: 1.7 }}>
            {fullAddress}
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-block',
                padding: '6px 12px',
                borderRadius: '999px',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: 'rgba(255,255,255,0.8)',
                fontSize: '13px',
                fontWeight: 700,
              }}
            >
              {propertyTypeLabel}
            </span>
            <span
              style={{
                display: 'inline-block',
                padding: '6px 12px',
                borderRadius: '999px',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: 'rgba(255,255,255,0.8)',
                fontSize: '13px',
                fontWeight: 700,
              }}
            >
              {CONTRACT_TYPE_LABELS[nest.contract_type]}
            </span>
            <span
              style={{
                display: 'inline-block',
                padding: '6px 12px',
                borderRadius: '999px',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: 'rgba(255,255,255,0.8)',
                fontSize: '13px',
                fontWeight: 700,
              }}
            >
              {formatDate(nest.created_at)} 등록
            </span>
          </div>
        </section>

        {/* 폼 영역 */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '24px',
            padding: '36px 32px',
            borderRadius: '30px',
            background: 'linear-gradient(180deg, #f6eadb 0%, #f4e8d7 100%)',
            boxShadow: '0 28px 58px rgba(0, 0, 0, 0.24)',
          }}
        >
          {isEditing ? (
            /* ---- 편집 모드 ---- */
            <form onSubmit={handleEditSubmit} style={{ display: 'grid', gap: '16px' }}>
              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '10px',
                    padding: '8px 12px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(177, 135, 95, 0.12)',
                    color: COLORS.primary,
                    fontSize: '12px',
                    fontWeight: 800,
                  }}
                >
                  <Pencil size={14} />
                  둥지 정보 수정
                </div>
                <h2
                  style={{
                    margin: '0 0 8px',
                    color: COLORS.textMain,
                    fontSize: 'clamp(1.8rem, 4vw, 2.125rem)',
                    lineHeight: 1.15,
                    fontWeight: 800,
                  }}
                >
                  수정할 내용을 입력해 주세요
                </h2>
              </div>

              <div>
                <label style={labelStyle}>둥지 이름</label>
                <input
                  value={editForm.name}
                  onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="예: 방학동 첫 둥지"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>도로명주소</label>
                <input value={nest.address_road} readOnly style={{ ...inputStyle, backgroundColor: '#f5efe7', cursor: 'not-allowed' }} />
              </div>

              <div>
                <label style={labelStyle}>상세주소</label>
                <input value={nest.address_detail ?? ''} readOnly style={{ ...inputStyle, backgroundColor: '#f5efe7', cursor: 'not-allowed' }} />
              </div>

              <div>
                <label style={labelStyle}>건물유형</label>
                <input value={propertyTypeLabel} readOnly style={{ ...inputStyle, backgroundColor: '#f5efe7', cursor: 'not-allowed' }} />
              </div>

              <div>
                <label style={labelStyle}>계약 형태</label>
                <select
                  value={editForm.contractType}
                  onChange={(e) => setEditForm((f) => ({ ...f, contractType: e.target.value as ContractType }))}
                  style={{
                    ...inputStyle,
                    cursor: 'pointer',
                    appearance: 'auto',
                  }}
                >
                  {CONTRACT_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={labelStyle}>보증금</label>
                  <input
                    inputMode="numeric"
                    value={editForm.deposit}
                    onChange={(e) => setEditForm((f) => ({ ...f, deposit: e.target.value }))}
                    placeholder="예: 20000000"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>월세</label>
                  <input
                    inputMode="numeric"
                    value={editForm.rent}
                    onChange={(e) => setEditForm((f) => ({ ...f, rent: e.target.value }))}
                    placeholder="예: 650000"
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label style={labelStyle}>메모</label>
                <textarea
                  value={editForm.memo}
                  onChange={(e) => setEditForm((f) => ({ ...f, memo: e.target.value }))}
                  placeholder="입주 시기, 특이사항, 기억해둘 내용을 적어두세요"
                  rows={4}
                  style={{
                    width: '100%',
                    borderRadius: RADII.md,
                    border: `1px solid ${COLORS.border}`,
                    backgroundColor: COLORS.card,
                    padding: '14px 16px',
                    color: COLORS.textMain,
                    fontSize: '15px',
                    lineHeight: 1.6,
                    boxSizing: 'border-box',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              {errorMessage ? (
                <div style={{ padding: '14px 16px', borderRadius: RADII.md, backgroundColor: COLORS.errorBg, color: COLORS.errorText, fontSize: '13px', lineHeight: 1.6 }}>
                  {errorMessage}
                </div>
              ) : null}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <button
                  type="button"
                  onClick={cancelEditing}
                  style={{
                    minHeight: '52px',
                    padding: '0 20px',
                    borderRadius: RADII.md,
                    border: `1px solid ${COLORS.border}`,
                    backgroundColor: COLORS.card,
                    color: COLORS.textMain,
                    fontSize: '15px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <X size={16} />
                  취소
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    minHeight: '52px',
                    padding: '0 22px',
                    borderRadius: RADII.md,
                    border: 'none',
                    backgroundColor: COLORS.primary,
                    color: COLORS.white,
                    fontSize: '15px',
                    fontWeight: 700,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    opacity: isSubmitting ? 0.75 : 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <Save size={16} />
                  {isSubmitting ? '저장 중...' : '저장하기'}
                </button>
              </div>
            </form>
          ) : (
            /* ---- 읽기 모드 ---- */
            <section style={{ display: 'grid', gap: '16px' }}>
              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '10px',
                    padding: '8px 12px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(177, 135, 95, 0.12)',
                    color: COLORS.primary,
                    fontSize: '12px',
                    fontWeight: 800,
                  }}
                >
                  <House size={14} />
                  둥지 상세 정보
                </div>
                <h2
                  style={{
                    margin: '0 0 8px',
                    color: COLORS.textMain,
                    fontSize: 'clamp(1.8rem, 4vw, 2.125rem)',
                    lineHeight: 1.15,
                    fontWeight: 800,
                  }}
                >
                  {nest.name}
                </h2>
              </div>

              <div>
                <label style={labelStyle}>도로명주소</label>
                <div style={readOnlyFieldStyle}>{nest.address_road}</div>
              </div>

              <div>
                <label style={labelStyle}>상세주소</label>
                <div style={readOnlyFieldStyle}>{nest.address_detail || '미입력'}</div>
              </div>

              <div>
                <label style={labelStyle}>건물유형</label>
                <div style={readOnlyFieldStyle}>{propertyTypeLabel}</div>
              </div>

              <div>
                <label style={labelStyle}>계약 형태</label>
                <div style={readOnlyFieldStyle}>{CONTRACT_TYPE_LABELS[nest.contract_type]}</div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={labelStyle}>보증금</label>
                  <div style={readOnlyFieldStyle}>
                    {formatCurrency(nest.deposit, '원')}
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>월세</label>
                  <div style={readOnlyFieldStyle}>
                    {formatCurrency(nest.rent, '원')}
                  </div>
                </div>
              </div>

              <div>
                <label style={labelStyle}>메모</label>
                <div style={{ ...readOnlyFieldStyle, whiteSpace: 'pre-wrap' }}>
                  {nest.memo || '메모가 없어요'}
                </div>
              </div>

              {errorMessage ? (
                <div style={{ padding: '14px 16px', borderRadius: RADII.md, backgroundColor: COLORS.errorBg, color: COLORS.errorText, fontSize: '13px', lineHeight: 1.6 }}>
                  {errorMessage}
                </div>
              ) : null}

              {statusMessage ? (
                <div style={{ padding: '14px 16px', borderRadius: RADII.md, backgroundColor: COLORS.successBg, color: COLORS.successText, fontSize: '13px', lineHeight: 1.6 }}>
                  {statusMessage}
                </div>
              ) : null}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <button
                  type="button"
                  onClick={startEditing}
                  style={{
                    minHeight: '52px',
                    padding: '0 22px',
                    borderRadius: RADII.md,
                    border: 'none',
                    backgroundColor: COLORS.primary,
                    color: COLORS.white,
                    fontSize: '15px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <Pencil size={16} />
                  수정하기
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  style={{
                    minHeight: '52px',
                    padding: '0 22px',
                    borderRadius: RADII.md,
                    border: `1px solid ${COLORS.error}`,
                    backgroundColor: 'transparent',
                    color: COLORS.error,
                    fontSize: '15px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <Trash2 size={16} />
                  삭제하기
                </button>
              </div>
            </section>
          )}

          {/* 사이드바 */}
          <aside style={{ display: 'grid', gap: '18px' }}>
            <article
              style={{
                borderRadius: '24px',
                backgroundColor: COLORS.card,
                border: `1px solid ${COLORS.border}`,
                boxShadow: WARM_THEME_SHADOWS.card,
                padding: '24px',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '14px',
                  padding: '8px 12px',
                  borderRadius: '999px',
                  backgroundColor: COLORS.cardSoft,
                  color: COLORS.primary,
                  fontSize: '12px',
                  fontWeight: 800,
                }}
              >
                <House size={14} />
                둥지 메타 정보
              </div>
              <div style={{ display: 'grid', gap: '12px' }}>
                {[
                  { label: '등록일', value: formatDate(nest.created_at) },
                  { label: '마지막 수정', value: formatDate(nest.updated_at) },
                  { label: '건물유형', value: propertyTypeLabel },
                  { label: '저장 위치', value: 'SERVER' },
                ].map((item) => (
                  <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                    <span style={{ color: COLORS.textSub, fontSize: '14px' }}>{item.label}</span>
                    <span style={{ color: COLORS.textMain, fontSize: '14px', fontWeight: 700, textAlign: 'right' }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </article>

            <article
              style={{
                borderRadius: '24px',
                backgroundColor: COLORS.card,
                border: `1px solid ${COLORS.border}`,
                boxShadow: WARM_THEME_SHADOWS.subtle,
                padding: '24px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: COLORS.textMain, marginBottom: '14px' }}>
                <House size={18} />
                <strong style={{ fontSize: '18px', fontWeight: 800 }}>빠른 실행</strong>
              </div>
              <div style={{ display: 'grid', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => {
                    selectNest(nest.id);
                    navigate(routes.checklist);
                  }}
                  style={{
                    width: '100%',
                    minHeight: '44px',
                    padding: '0 16px',
                    borderRadius: RADII.md,
                    border: `1px solid ${COLORS.border}`,
                    backgroundColor: COLORS.card,
                    color: COLORS.textMain,
                    fontSize: '14px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  이 둥지로 체크리스트 열기
                </button>
                <button
                  type="button"
                  onClick={() => navigate(routes.profileNestNew)}
                  style={{
                    width: '100%',
                    minHeight: '44px',
                    padding: '0 16px',
                    borderRadius: RADII.md,
                    border: `1px solid ${COLORS.border}`,
                    backgroundColor: COLORS.card,
                    color: COLORS.textMain,
                    fontSize: '14px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  새 둥지 등록하기
                </button>
              </div>
            </article>
          </aside>
        </div>
      </main>

      {/* 삭제 확인 모달 */}
      {showDeleteConfirm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div
            style={{
              backgroundColor: COLORS.card,
              borderRadius: '20px',
              maxWidth: '440px',
              width: '100%',
              padding: '32px 28px 24px',
              boxShadow: '0 20px 48px rgba(0,0,0,0.28)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 8px', color: COLORS.textMain, fontSize: '20px', fontWeight: 800 }}>
              이 둥지를 삭제할까요?
            </h3>
            <p style={{ margin: '0 0 20px', color: COLORS.textSub, fontSize: '14px', lineHeight: 1.6 }}>
              삭제하면 되돌릴 수 없어요. 둥지에 연결된 체크리스트 진행 상태도 함께 사라집니다.
            </p>

            <div
              style={{
                padding: '16px',
                borderRadius: RADII.md,
                backgroundColor: COLORS.cardSoft,
                marginBottom: '24px',
              }}
            >
              <div style={{ color: COLORS.textMain, fontSize: '15px', fontWeight: 700, lineHeight: 1.6 }}>
                {nest.name}
              </div>
              <div style={{ color: COLORS.textSub, fontSize: '14px', marginTop: '4px', lineHeight: 1.6 }}>
                {fullAddress}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                style={{
                  minHeight: '44px',
                  padding: '0 20px',
                  borderRadius: RADII.md,
                  border: `1px solid ${COLORS.border}`,
                  backgroundColor: COLORS.card,
                  color: COLORS.textMain,
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                아니요, 유지할게요
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSubmitting}
                style={{
                  minHeight: '44px',
                  padding: '0 20px',
                  borderRadius: RADII.md,
                  border: 'none',
                  backgroundColor: COLORS.error,
                  color: COLORS.white,
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  opacity: isSubmitting ? 0.75 : 1,
                }}
              >
                {isSubmitting ? '삭제 중...' : '네, 삭제할게요'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
