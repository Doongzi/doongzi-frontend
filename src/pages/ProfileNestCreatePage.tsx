import axios from 'axios';
import { ArrowLeft, CheckCircle2, House, LockKeyhole, MapPinned, Sparkles } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { nestAddressAPI } from '../api/nestAddress';
import { nestsAPI } from '../api/nests';
import Navigation from '../components/common/Navigation';
import { useAuth } from '../context/AuthContext';
import { useNest } from '../context/NestContext';
import { routes } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_RADII, WARM_THEME_SHADOWS } from '../styles/theme';
import { openAddressSearch } from '../utils/addressSearch';
import type {
  PostcodeSelectedAddress,
  ValidateNestAddressData,
} from '../types';
import { PROPERTY_TYPE_LABELS } from '../types/profile';
import type { ContractType, PropertyType } from '../types/profile';
import { formatNumberWithCommas, getKoreanCurrencyLabel } from '../utils/currency';

const CONTRACT_TYPE_OPTIONS: Array<{ value: ContractType; label: string }> = [
  { value: 'JEONSE', label: '전세' },
  { value: 'WOLSE', label: '월세' },
];

const PROPERTY_TYPE_OPTIONS: Array<{
  value: PropertyType;
  label: string;
  description: string;
}> = [
  {
    value: 'APARTMENT',
    label: '아파트',
    description: '공동주택형 아파트에 해당할 때 선택해 주세요.',
  },
  {
    value: 'OFFICETEL',
    label: '오피스텔',
    description: '오피스텔이나 주거형 업무시설이면 선택해 주세요.',
  },
  {
    value: 'VILLA',
    label: '빌라',
    description: '연립, 다세대, 도시형생활주택이면 선택해 주세요.',
  },
  {
    value: 'DETACHED',
    label: '단독주택',
    description: '다가구가 아닌 단독주택이면 선택해 주세요.',
  },
  {
    value: 'DAGAGU',
    label: '다가구',
    description: '다가구주택에 해당하면 선택해 주세요.',
  },
];

const PROPERTY_TYPE_REASON_MESSAGES: Record<string, string> = {
  SINGLE_RESIDENTIAL_MATCH: '건축물대장 기준으로 주택 유형을 자동으로 확인했어요.',
  TITLE_SINGLE_MATCH: '건축물대장 표제부 기준으로 주택 유형을 자동으로 확인했어요.',
  NO_FLOOR_INFO: '상세주소에서 층 정보를 찾지 못해 주택 유형을 직접 선택해야 해요.',
  FLOOR_NOT_FOUND: '입력한 층과 일치하는 건축물대장 층 정보를 찾지 못했어요.',
  NO_RESIDENTIAL_CANDIDATE: '주택 유형을 자동으로 확정하기 어려워 직접 선택이 필요해요.',
  MULTIPLE_RESIDENTIAL_CANDIDATES: '여러 주택 후보가 보여 직접 선택이 필요해요.',
  TITLE_NON_RESIDENTIAL: '비주택으로 보이지만 계속 진행하려면 주택 유형을 직접 선택해 주세요.',
  LEDGER_LOOKUP_NO_RESULT: '건축물대장 조회 결과가 부족해 주택 유형을 직접 선택해야 해요.',
};

type LocationState = {
  fromSignup?: boolean;
  signupEmail?: string;
};

type FormState = {
  name: string;
  addressRoad: string;
  addressDetail: string;
  propertyType: PropertyType | '';
  contractType: ContractType | '';
  deposit: string;
  rent: string;
  memo: string;
};

const COLORS = WARM_THEME_COLORS;
const RADII = WARM_THEME_RADII;

const parseCurrencyInput = (value: string) => {
  if (!value.trim()) {
    return null;
  }

  const parsed = Number(value.replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
};

const formatValidationError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return '둥지 정보를 저장하는 중 오류가 발생했습니다.';
};

const suggestNestName = (selectedAddress: PostcodeSelectedAddress) => {
  const roadAddress = selectedAddress.roadAddress.trim() || selectedAddress.address.trim();
  return roadAddress || '새 둥지';
};

const getManualSelectionMessage = (reason: string | null) => {
  if (!reason) {
    return '건축물대장 기준 자동 판정이 어려워 주택 유형을 직접 선택해야 해요.';
  }

  return PROPERTY_TYPE_REASON_MESSAGES[reason];
};

const buildValidationLines = ({
  validatedAddress,
  confirmedPropertyType,
  propertyTypeSelectionReason,
}: {
  validatedAddress: ValidateNestAddressData | null;
  confirmedPropertyType: PropertyType | null;
  propertyTypeSelectionReason: string | null;
}) => {
  if (!validatedAddress) {
    return [
      '주소를 검색하고 상세주소를 입력하면 서버에서 검증 결과를 확인할 수 있어요.',
      '등기부등본, 건축물대장 발급에 쓰일 주소이므로 정확한 정보를 입력해 주세요.',
    ];
  }

  const lines = [
    `표준 주소: ${validatedAddress.road_address}`,
    validatedAddress.detail_validated
      ? `상세 주소 확인: ${
          [validatedAddress.dong, validatedAddress.floor, validatedAddress.ho]
            .filter(Boolean)
            .join(' ') || '추출 완료'
        }`
      : '상세주소가 자동 검증되지 않았어요. 입력값을 다시 확인해 주세요.',
  ];

  if (confirmedPropertyType) {
    lines.push(`주택 유형: ${PROPERTY_TYPE_LABELS[confirmedPropertyType]}로 확정되었어요.`);
  } else if (propertyTypeSelectionReason) {
    lines.push(getManualSelectionMessage(propertyTypeSelectionReason));
  }

  return lines;
};

export default function ProfileNestCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isBootstrapped, isLoggedIn } = useAuth();
  const { selectNest } = useNest();
  const locationState = (location.state as LocationState | null) ?? null;
  const isFromSignup = locationState?.fromSignup === true;
  const signupEmail = locationState?.signupEmail ?? '';

  const [form, setForm] = useState<FormState>({
    name: '',
    addressRoad: '',
    addressDetail: '',
    propertyType: '',
    contractType: '',
    deposit: '',
    rent: '',
    memo: '',
  });
  const [selectedAddress, setSelectedAddress] = useState<PostcodeSelectedAddress | null>(null);
  const [validatedAddress, setValidatedAddress] = useState<ValidateNestAddressData | null>(null);
  const [propertyTypeSelectionReason, setPropertyTypeSelectionReason] =
    useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [isValidatingAddress, setIsValidatingAddress] = useState(false);
  const [isSavingNest, setIsSavingNest] = useState(false);
  const [isAddressVerified, setIsAddressVerified] = useState(false);
  const [showAddressConfirm, setShowAddressConfirm] = useState(false);

  const hints = useMemo(
    () =>
      buildValidationLines({
        validatedAddress,
        confirmedPropertyType: form.propertyType || null,
        propertyTypeSelectionReason,
      }),
    [validatedAddress, form.propertyType, propertyTypeSelectionReason]
  );

  const resetAddressVerificationState = () => {
    setValidatedAddress(null);
    setPropertyTypeSelectionReason(null);
    setIsAddressVerified(false);
    setStatusMessage('');
    setForm((current) => ({ ...current, propertyType: '' }));
  };

  if (!isBootstrapped) {
    return null;
  }

  const updateField = <Key extends keyof FormState>(key: Key, value: FormState[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));

    if (key === 'addressDetail') {
      resetAddressVerificationState();
    }
  };

  const handleAddressSearch = async () => {
    setErrorMessage('');
    setStatusMessage('');
    setIsSearchingAddress(true);

    try {
      const result = await openAddressSearch();
      setSelectedAddress(result);
      resetAddressVerificationState();
      setForm((current) => ({
        ...current,
        name: current.name.trim() ? current.name : suggestNestName(result),
        addressRoad: result.roadAddress || result.address,
      }));
      setStatusMessage(
        result.zonecode
          ? `주소를 선택했습니다. 우편번호 ${result.zonecode} 기준으로 저장됩니다.`
          : '주소를 선택했습니다. 상세주소를 이어서 입력해 주세요.',
      );
    } catch (error) {
      if (error instanceof Error && error.message === '주소 검색이 취소되었습니다.') {
        setStatusMessage('주소 검색이 취소되었습니다.');
      } else {
        setErrorMessage(
          error instanceof Error ? error.message : '주소 검색 중 오류가 발생했습니다.',
        );
      }
    } finally {
      setIsSearchingAddress(false);
    }
  };

  const handleValidateAddress = async () => {
    if (!selectedAddress) {
      setErrorMessage('주소 검색으로 기본 주소를 먼저 선택해 주세요.');
      return;
    }

    setIsValidatingAddress(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const validation = await nestAddressAPI.validate({
        selectedAddress,
        addressDetail: form.addressDetail.trim(),
      });

      setValidatedAddress(validation);
      setIsAddressVerified(true);

      if (validation.property_type) {
        setPropertyTypeSelectionReason(null);
        setForm((current) => ({ ...current, propertyType: validation.property_type! }));
        setStatusMessage(
          `주소 확인 완료. 주택 유형이 ${PROPERTY_TYPE_LABELS[validation.property_type]}로 자동 선택되었어요.`
        );
      } else {
        setPropertyTypeSelectionReason(validation.property_type_reason);
        setStatusMessage(getManualSelectionMessage(validation.property_type_reason));
      }
    } catch (error) {
      setErrorMessage(formatValidationError(error));
    } finally {
      setIsValidatingAddress(false);
    }
  };

  const submitNest = async () => {
    if (!validatedAddress || !form.propertyType) {
      setErrorMessage('주소 확인과 주택 유형 선택을 먼저 해 주세요.');
      return;
    }

    const depositManwon = parseCurrencyInput(form.deposit);
    const rentManwon = parseCurrencyInput(form.rent);

    if (!form.contractType) {
      setErrorMessage('계약 형태를 선택해 주세요.');
      return;
    }

    if (depositManwon === null) {
      setErrorMessage('보증금을 입력해 주세요. (0 이상의 숫자, 만 원 단위)');
      return;
    }

    if (rentManwon === null) {
      setErrorMessage('월세를 입력해 주세요. (0 이상의 숫자, 만 원 단위)');
      return;
    }

    setIsSavingNest(true);
    setErrorMessage('');

    try {
      const serverNest = await nestsAPI.create({
        name: form.name.trim(),
        address_road: validatedAddress.road_address,
        address_detail: validatedAddress.address_detail ?? (form.addressDetail.trim() || null),
        property_type: form.propertyType,
        contract_type: form.contractType as ContractType,
        deposit: depositManwon * 10000,
        rent: rentManwon * 10000,
        exclusive_area: validatedAddress.exclusive_area,
        memo: form.memo.trim() || null,
      });

      selectNest(serverNest.id);
      navigate(isFromSignup ? routes.checklist : routes.profile, {
        replace: true,
        state: isFromSignup
          ? { firstNestCreated: true }
          : { justCreatedNestId: serverNest.id },
      });
    } catch (error) {
      setErrorMessage(formatValidationError(error));
    } finally {
      setIsSavingNest(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    if (!form.name.trim()) {
      setErrorMessage('둥지 이름을 입력해 주세요.');
      return;
    }

    if (!selectedAddress) {
      setErrorMessage('주소 검색으로 기본 주소를 먼저 선택해 주세요.');
      return;
    }

    if (!isAddressVerified) {
      setErrorMessage('상세주소 입력 후 주소 확인을 먼저 해 주세요.');
      return;
    }

    if (!form.propertyType) {
      setErrorMessage('주택 유형을 선택해 주세요.');
      return;
    }

    if (!form.contractType) {
      setErrorMessage('계약 형태를 선택해 주세요.');
      return;
    }

    const depositManwon = parseCurrencyInput(form.deposit);
    const rentManwon = parseCurrencyInput(form.rent);

    if (depositManwon === null) {
      setErrorMessage('보증금을 입력해 주세요. (0 이상의 숫자, 만 원 단위)');
      return;
    }
    if (depositManwon < 0) {
      setErrorMessage('보증금은 0 이상이어야 합니다.');
      return;
    }

    if (rentManwon === null) {
      setErrorMessage('월세를 입력해 주세요. (0 이상의 숫자, 만 원 단위)');
      return;
    }
    if (rentManwon < 0) {
      setErrorMessage('월세는 0 이상이어야 합니다.');
      return;
    }

    setShowAddressConfirm(true);
  };

  if (!isLoggedIn) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #f6eadb 0%, #f4e8d7 100%)' }}>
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
              <LockKeyhole size={36} />
            </div>
            <h1 style={{ margin: '0 0 12px', color: COLORS.textMain, fontSize: '34px', fontWeight: 800 }}>
              로그인 후 둥지를 등록할 수 있어요.
            </h1>
            <button
              onClick={() =>
                navigate(routes.login, {
                  state: { from: { pathname: routes.profileNestNew } },
                })
              }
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
              로그인하러 가기
            </button>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0f0f0f' }}>
      <Navigation />
      <main style={{ maxWidth: '1120px', margin: '0 auto', padding: '40px 24px 72px' }}>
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

          {isFromSignup ? (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '18px',
                padding: '10px 14px',
                borderRadius: '999px',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: '#ffe1b0',
                fontSize: '13px',
                fontWeight: 800,
              }}
            >
              <Sparkles size={16} />
              회원가입을 마쳤어요. 첫 둥지를 등록해 보세요.
              {signupEmail ? ` · ${signupEmail}` : ''}
            </div>
          ) : null}

          <h1
            style={{
              margin: '0 0 12px',
              color: '#ffffff',
              fontSize: 'clamp(2.7rem, 7vw, 3.75rem)',
              lineHeight: 1.04,
              letterSpacing: '-0.05em',
              fontWeight: 800,
            }}
          >
            새 둥지를 등록해 보세요
          </h1>
          <p
            style={{
              margin: '0 0 28px',
              color: 'rgba(255,255,255,0.7)',
              fontSize: '16px',
              lineHeight: 1.7,
            }}
          >
            주소를 검증한 뒤 서버에 저장합니다. 저장이 끝나면 체크리스트와 문서 발급에서 바로
            사용할 수 있어요.
          </p>
        </section>

        <form
          onSubmit={handleSubmit}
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
                둥지 기본 정보
              </div>
              <h2
                style={{
                  margin: '0 0 8px',
                  color: COLORS.textMain,
                  fontSize: 'clamp(2rem, 4vw, 2.125rem)',
                  lineHeight: 1.15,
                  fontWeight: 800,
                }}
              >
                주소와 기본 정보를 입력해 주세요
              </h2>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  color: COLORS.textMain,
                  fontWeight: 700,
                }}
              >
                둥지 이름
              </label>
              <input
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                placeholder="예: 성북구 반석드림빌"
                style={{
                  width: '100%',
                  minHeight: '52px',
                  borderRadius: RADII.md,
                  border: `1px solid ${COLORS.border}`,
                  backgroundColor: COLORS.card,
                  padding: '0 16px',
                  color: COLORS.textMain,
                  fontSize: '15px',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  color: COLORS.textMain,
                  fontWeight: 700,
                }}
              >
                기본 주소
              </label>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr) auto',
                  gap: '12px',
                }}
              >
                <input
                  value={form.addressRoad}
                  readOnly
                  placeholder="주소 검색으로 기본 주소를 선택해 주세요."
                  style={{
                    width: '100%',
                    minHeight: '52px',
                    borderRadius: RADII.md,
                    border: `1px solid ${COLORS.border}`,
                    backgroundColor: selectedAddress ? '#f5efe7' : COLORS.card,
                    padding: '0 16px',
                    color: COLORS.textMain,
                    fontSize: '15px',
                    boxSizing: 'border-box',
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddressSearch}
                  disabled={isSearchingAddress}
                  style={{
                    minHeight: '52px',
                    padding: '0 18px',
                    borderRadius: RADII.md,
                    border: 'none',
                    backgroundColor: COLORS.textMain,
                    color: COLORS.white,
                    fontSize: '14px',
                    fontWeight: 700,
                    cursor: isSearchingAddress ? 'not-allowed' : 'pointer',
                    opacity: isSearchingAddress ? 0.75 : 1,
                  }}
                >
                  {isSearchingAddress ? '검색 중...' : selectedAddress ? '주소 다시 선택' : '주소 검색'}
                </button>
              </div>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  color: COLORS.textMain,
                  fontWeight: 700,
                }}
              >
                상세 주소
              </label>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr) auto',
                  gap: '12px',
                }}
              >
                <input
                  value={form.addressDetail}
                  onChange={(event) => updateField('addressDetail', event.target.value)}
                  placeholder="예: 401호, 201동 1203호"
                  style={{
                    width: '100%',
                    minHeight: '52px',
                    borderRadius: RADII.md,
                    border: `1px solid ${COLORS.border}`,
                    backgroundColor: COLORS.card,
                    padding: '0 16px',
                    color: COLORS.textMain,
                    fontSize: '15px',
                    boxSizing: 'border-box',
                  }}
                />
                <button
                  type="button"
                  onClick={handleValidateAddress}
                  disabled={isValidatingAddress || !selectedAddress}
                  style={{
                    minHeight: '52px',
                    padding: '0 18px',
                    borderRadius: RADII.md,
                    border: 'none',
                    backgroundColor: isAddressVerified ? COLORS.successText : COLORS.textMain,
                    color: COLORS.white,
                    fontSize: '14px',
                    fontWeight: 700,
                    cursor: isValidatingAddress || !selectedAddress ? 'not-allowed' : 'pointer',
                    opacity: isValidatingAddress || !selectedAddress ? 0.75 : 1,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isValidatingAddress ? '확인 중...' : isAddressVerified ? '확인 완료' : '주소 확인'}
                </button>
              </div>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  color: COLORS.textMain,
                  fontWeight: 700,
                }}
              >
                주택 유형
              </label>
              <select
                value={form.propertyType}
                onChange={(event) => updateField('propertyType', event.target.value as PropertyType | '')}
                style={{
                  width: '100%',
                  minHeight: '52px',
                  borderRadius: RADII.md,
                  border: `1px solid ${COLORS.border}`,
                  backgroundColor: COLORS.card,
                  padding: '0 16px',
                  color: form.propertyType ? COLORS.textMain : COLORS.textSub,
                  fontSize: '15px',
                  boxSizing: 'border-box',
                  cursor: 'pointer',
                  appearance: 'auto',
                }}
              >
                <option value="">주택 유형을 선택해 주세요</option>
                {PROPERTY_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  color: COLORS.textMain,
                  fontWeight: 700,
                }}
              >
                계약 형태
              </label>
              <select
                value={form.contractType}
                onChange={(event) => updateField('contractType', event.target.value as ContractType | '')}
                style={{
                  width: '100%',
                  minHeight: '52px',
                  borderRadius: RADII.md,
                  border: `1px solid ${COLORS.border}`,
                  backgroundColor: COLORS.card,
                  padding: '0 16px',
                  color: form.contractType ? COLORS.textMain : COLORS.textSub,
                  fontSize: '15px',
                  boxSizing: 'border-box',
                  cursor: 'pointer',
                  appearance: 'auto',
                }}
              >
                <option value="">계약 형태를 선택해 주세요</option>
                {CONTRACT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '16px',
              }}
            >
              <div>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '8px',
                    color: COLORS.textMain,
                    fontWeight: 700,
                  }}
                >
                  보증금 (만 원)
                </label>
                <input
                  inputMode="numeric"
                  value={form.deposit}
                  onChange={(event) => updateField('deposit', formatNumberWithCommas(event.target.value))}
                  placeholder="예: 2,000"
                  style={{
                    width: '100%',
                    minHeight: '52px',
                    borderRadius: RADII.md,
                    border: `1px solid ${COLORS.border}`,
                    backgroundColor: COLORS.card,
                    padding: '0 16px',
                    color: COLORS.textMain,
                    fontSize: '15px',
                    boxSizing: 'border-box',
                  }}
                />
                {getKoreanCurrencyLabel(form.deposit) && (
                  <p style={{ margin: '6px 0 0', fontSize: '13px', color: COLORS.textSub }}>
                    {getKoreanCurrencyLabel(form.deposit)}
                  </p>
                )}
              </div>
              <div>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '8px',
                    color: COLORS.textMain,
                    fontWeight: 700,
                  }}
                >
                  월세 (만 원)
                </label>
                <input
                  inputMode="numeric"
                  value={form.rent}
                  onChange={(event) => updateField('rent', formatNumberWithCommas(event.target.value))}
                  placeholder="예: 65"
                  style={{
                    width: '100%',
                    minHeight: '52px',
                    borderRadius: RADII.md,
                    border: `1px solid ${COLORS.border}`,
                    backgroundColor: COLORS.card,
                    padding: '0 16px',
                    color: COLORS.textMain,
                    fontSize: '15px',
                    boxSizing: 'border-box',
                  }}
                />
                {getKoreanCurrencyLabel(form.rent) && (
                  <p style={{ margin: '6px 0 0', fontSize: '13px', color: COLORS.textSub }}>
                    {getKoreanCurrencyLabel(form.rent)}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  color: COLORS.textMain,
                  fontWeight: 700,
                }}
              >
                메모
              </label>
              <textarea
                value={form.memo}
                onChange={(event) => updateField('memo', event.target.value)}
                placeholder="관리 메모가 있다면 적어 주세요."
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
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: RADII.md,
                  backgroundColor: COLORS.errorBg,
                  color: COLORS.errorText,
                  fontSize: '13px',
                  lineHeight: 1.6,
                }}
              >
                {errorMessage}
              </div>
            ) : null}

            {statusMessage ? (
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: RADII.md,
                  backgroundColor: COLORS.successBg,
                  color: COLORS.successText,
                  fontSize: '13px',
                  lineHeight: 1.6,
                }}
              >
                {statusMessage}
              </div>
            ) : null}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <button
                type="button"
                onClick={() => navigate(routes.profile)}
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
                }}
              >
                취소
              </button>
              <button
                type="submit"
                disabled={isSavingNest}
                style={{
                  minHeight: '52px',
                  padding: '0 22px',
                  borderRadius: RADII.md,
                  border: 'none',
                  backgroundColor: COLORS.primary,
                  color: COLORS.white,
                  fontSize: '15px',
                  fontWeight: 700,
                  cursor: isSavingNest ? 'not-allowed' : 'pointer',
                  opacity: isSavingNest ? 0.75 : 1,
                }}
              >
                {isSavingNest ? '둥지 저장 중...' : '둥지 저장하기'}
              </button>
            </div>
          </section>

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
                <MapPinned size={14} />
                주소 검증 가이드
              </div>
              <div style={{ display: 'grid', gap: '12px' }}>
                {hints.map((line) => (
                  <div
                    key={line}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      color: COLORS.textSub,
                      fontSize: '14px',
                      lineHeight: 1.6,
                    }}
                  >
                    <CheckCircle2
                      size={16}
                      style={{ flexShrink: 0, marginTop: '3px', color: COLORS.primary }}
                    />
                    <span>{line}</span>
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
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  color: COLORS.textMain,
                  marginBottom: '10px',
                }}
              >
                <House size={18} />
                <strong style={{ fontSize: '18px', fontWeight: 800 }}>저장 방식 안내</strong>
              </div>
              <p style={{ margin: '0 0 12px', color: COLORS.textSub, lineHeight: 1.7 }}>
                둥지는 서버에 바로 저장됩니다. 저장이 완료되면 선택된 둥지로 설정되고, 체크리스트와
                문서 발급 흐름에서 바로 사용할 수 있어요.
              </p>
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: RADII.md,
                  backgroundColor: COLORS.cardSoft,
                  color: COLORS.textMain,
                  fontSize: '14px',
                  lineHeight: 1.6,
                }}
              >
                로컬 임시 저장 없이 서버 저장 기준으로만 관리됩니다.
              </div>
            </article>
          </aside>
        </form>
      </main>

      {showAddressConfirm && (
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
          onClick={() => {
            if (!isSavingNest) {
              setShowAddressConfirm(false);
            }
          }}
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
            onClick={(event) => event.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 8px', color: COLORS.textMain, fontSize: '20px', fontWeight: 800 }}>
              이 주소로 저장할까요?
            </h3>
            <p style={{ margin: '0 0 20px', color: COLORS.textSub, fontSize: '14px', lineHeight: 1.6 }}>
              저장한 주소는 등기부등본과 건축물대장 발급에 사용됩니다. 한 번 더 확인해 주세요.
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
                {form.addressRoad}
              </div>
              {form.addressDetail.trim() && (
                <div
                  style={{
                    color: COLORS.textSub,
                    fontSize: '14px',
                    marginTop: '4px',
                    lineHeight: 1.6,
                  }}
                >
                  {form.addressDetail.trim()}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowAddressConfirm(false)}
                disabled={isSavingNest}
                style={{
                  minHeight: '44px',
                  padding: '0 20px',
                  borderRadius: RADII.md,
                  border: `1px solid ${COLORS.border}`,
                  backgroundColor: COLORS.card,
                  color: COLORS.textMain,
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: isSavingNest ? 'not-allowed' : 'pointer',
                  opacity: isSavingNest ? 0.7 : 1,
                }}
              >
                다시 확인
              </button>
              <button
                type="button"
                onClick={async () => {
                  setShowAddressConfirm(false);
                  await submitNest();
                }}
                disabled={isSavingNest}
                style={{
                  minHeight: '44px',
                  padding: '0 20px',
                  borderRadius: RADII.md,
                  border: 'none',
                  backgroundColor: COLORS.primary,
                  color: COLORS.white,
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: isSavingNest ? 'not-allowed' : 'pointer',
                  opacity: isSavingNest ? 0.75 : 1,
                }}
              >
                {isSavingNest ? '둥지 저장 중...' : '확인하고 저장'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
