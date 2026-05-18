import axios from 'axios';
import { X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { nestAddressAPI } from '../../api/nestAddress';
import { nestsAPI } from '../../api/nests';
import { WARM_THEME_COLORS, WARM_THEME_RADII } from '../../styles/theme';
import { openAddressSearch } from '../../utils/addressSearch';
import type {
  PostcodeSelectedAddress,
  ValidateNestAddressData,
} from '../../types';
import { PROPERTY_TYPE_LABELS } from '../../types/profile';
import type { ContractType, NestSummary, PropertyType } from '../../types/profile';
import { formatNumberWithCommas, getKoreanCurrencyLabel } from '../../utils/currency';
import InlineFeedback from '../common/InlineFeedback';
import AreaPickerModal from './AreaPickerModal';

type Feedback = { kind: 'success' | 'error' | 'info'; message: string } | null;

const CONTRACT_TYPE_OPTIONS: Array<{ value: ContractType; label: string }> = [
  { value: 'JEONSE', label: '전세' },
  { value: 'WOLSE', label: '월세' },
];

const PROPERTY_TYPE_OPTIONS: Array<{
  value: PropertyType;
  label: string;
}> = [
  { value: 'APARTMENT', label: '아파트' },
  { value: 'OFFICETEL', label: '오피스텔' },
  { value: 'VILLA', label: '빌라' },
  { value: 'DETACHED', label: '단독주택' },
  { value: 'DAGAGU', label: '다가구' },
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

type FormState = {
  name: string;
  addressRoad: string;
  addressDetail: string;
  propertyType: PropertyType | '';
  contractType: ContractType | '';
  deposit: string;
  rent: string;
  exclusiveArea: string;
  memo: string;
};

type NestCreateModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (nest: NestSummary) => void;
};

const COLORS = WARM_THEME_COLORS;
const RADII = WARM_THEME_RADII;

const parseCurrencyInput = (value: string) => {
  if (!value.trim()) return null;
  const parsed = Number(value.replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
};

const parseExclusiveAreaInput = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const needsLedgerUnitResolution = (
  validation: ValidateNestAddressData | null,
  exclusiveArea: number | null
) => (
  validation?.property_type === 'APARTMENT'
  && validation.ho != null
  && validation.exclusive_area == null
  && exclusiveArea === null
);

const formatValidationError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return '둥지 정보를 저장하는 중 오류가 발생했습니다.';
};

const suggestNestName = (selectedAddress: PostcodeSelectedAddress) => {
  const roadAddress = selectedAddress.roadAddress.trim() || selectedAddress.address.trim();
  return roadAddress || '새 둥지';
};

const getManualSelectionMessage = (reason: string | null) => {
  if (!reason) return '건축물대장 기준 자동 판정이 어려워 주택 유형을 직접 선택해야 해요.';
  return PROPERTY_TYPE_REASON_MESSAGES[reason];
};

export default function NestCreateModal({ isOpen, onClose, onCreated }: NestCreateModalProps) {
  const [form, setForm] = useState<FormState>({
    name: '',
    addressRoad: '',
    addressDetail: '',
    propertyType: '',
    contractType: '',
    deposit: '',
    rent: '',
    exclusiveArea: '',
    memo: '',
  });
  const [selectedAddress, setSelectedAddress] = useState<PostcodeSelectedAddress | null>(null);
  const [validatedAddress, setValidatedAddress] = useState<ValidateNestAddressData | null>(null);
  const [_propertyTypeSelectionReason, setPropertyTypeSelectionReason] =
    useState<string | null>(null);
  const [searchFeedback, setSearchFeedback] = useState<Feedback>(null);
  const [validateFeedback, setValidateFeedback] = useState<Feedback>(null);
  const [formFeedback, setFormFeedback] = useState<Feedback>(null);
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [isValidatingAddress, setIsValidatingAddress] = useState(false);
  const [isSavingNest, setIsSavingNest] = useState(false);
  const [isAddressVerified, setIsAddressVerified] = useState(false);
  const [showAddressConfirm, setShowAddressConfirm] = useState(false);
  const [showAreaPicker, setShowAreaPicker] = useState(false);
  const isNameManuallyEdited = useRef(false);

  // 모달이 열릴 때마다 폼 초기화
  useEffect(() => {
    if (isOpen) {
      setForm({ name: '', addressRoad: '', addressDetail: '', propertyType: '', contractType: '', deposit: '', rent: '', exclusiveArea: '', memo: '' });
      setSelectedAddress(null);
      setValidatedAddress(null);
      setPropertyTypeSelectionReason(null);
      setSearchFeedback(null);
      setValidateFeedback(null);
      setFormFeedback(null);
      setIsAddressVerified(false);
      setShowAddressConfirm(false);
      setShowAreaPicker(false);
      isNameManuallyEdited.current = false;
    }
  }, [isOpen]);

  const resetAddressVerificationState = () => {
    setValidatedAddress(null);
    setPropertyTypeSelectionReason(null);
    setIsAddressVerified(false);
    setValidateFeedback(null);
    setShowAreaPicker(false);
    setForm((current) => ({ ...current, propertyType: '', exclusiveArea: '' }));
  };

  const updateField = <Key extends keyof FormState>(key: Key, value: FormState[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (key === 'name') isNameManuallyEdited.current = (value as string).trim().length > 0;
    if (key === 'addressDetail') resetAddressVerificationState();
  };

  const handleAddressSearch = async () => {
    setSearchFeedback(null);
    setIsSearchingAddress(true);
    try {
      const result = await openAddressSearch();
      setSelectedAddress(result);
      resetAddressVerificationState();
      setForm((current) => ({
        ...current,
        name: isNameManuallyEdited.current ? current.name : suggestNestName(result),
        addressRoad: result.roadAddress || result.address,
      }));
      setSearchFeedback({
        kind: 'success',
        message: '주소를 선택했습니다. 상세주소를 이어서 입력해 주세요.',
      });
    } catch (error) {
      if (error instanceof Error && error.message === '주소 검색이 취소되었습니다.') {
        setSearchFeedback({ kind: 'info', message: '주소 검색이 취소되었습니다.' });
      } else {
        setSearchFeedback({
          kind: 'error',
          message: error instanceof Error ? error.message : '주소 검색 중 오류가 발생했습니다.',
        });
      }
    } finally {
      setIsSearchingAddress(false);
    }
  };

  const applyValidation = (validation: ValidateNestAddressData) => {
    setValidatedAddress(validation);
    setIsAddressVerified(true);

    if (validation.property_type) {
      setPropertyTypeSelectionReason(null);
      setForm((current) => ({ ...current, propertyType: validation.property_type! }));
      setValidateFeedback({
        kind: 'success',
        message: `주소 확인 완료. 주택 유형이 ${PROPERTY_TYPE_LABELS[validation.property_type]}로 자동 선택되었어요.`,
      });
    } else {
      setPropertyTypeSelectionReason(validation.property_type_reason);
      setValidateFeedback({
        kind: 'info',
        message: getManualSelectionMessage(validation.property_type_reason),
      });
    }

    if (validation.exclusive_area != null) {
      // 사용자가 dong 없이 호만 입력했는데 ledger가 단일 매칭으로 동을 식별한 경우,
      // 후속 IROS 발급이 동일 동 정보를 사용하도록 address_detail 에 자동 반영한다.
      let nextDetail: string | null = null;
      if (validation.matched_dong && !validation.dong) {
        const parts: string[] = [validation.matched_dong];
        if (validation.floor) parts.push(`${validation.floor}층`);
        if (validation.ho) parts.push(`${validation.ho}호`);
        nextDetail = parts.join(' ');
      }
      setForm((current) => ({
        ...current,
        exclusiveArea: String(validation.exclusive_area),
        ...(nextDetail != null ? { addressDetail: nextDetail } : {}),
      }));
      setShowAreaPicker(false);
    } else {
      setForm((current) => ({ ...current, exclusiveArea: '' }));
      setShowAreaPicker(validation.dong_candidates.length > 0);
      if (
        validation.property_type === 'APARTMENT'
        && validation.ho != null
        && validation.dong_candidates.length === 0
      ) {
        setIsAddressVerified(false);
        setValidateFeedback({
          kind: 'error',
          message: '입력한 동호를 건축물대장에서 찾지 못했습니다. 상세주소를 다시 확인해 주세요.',
        });
      }
    }
  };

  const requestValidation = async (addressDetail: string) => {
    if (!selectedAddress) return null;
    setIsValidatingAddress(true);
    setValidateFeedback(null);
    try {
      const validation = await nestAddressAPI.validate({
        selectedAddress,
        addressDetail,
      });
      applyValidation(validation);
      return validation;
    } catch (error) {
      setValidateFeedback({ kind: 'error', message: formatValidationError(error) });
      return null;
    } finally {
      setIsValidatingAddress(false);
    }
  };

  const handleValidateAddress = async () => {
    if (!selectedAddress) {
      setValidateFeedback({
        kind: 'error',
        message: '주소 검색으로 기본 주소를 먼저 선택해 주세요.',
      });
      return;
    }
    await requestValidation(form.addressDetail.trim());
  };

  const handleAreaPickerSelect = async (dong: string) => {
    if (!validatedAddress) return;
    const parts: string[] = [dong];
    if (validatedAddress.floor) parts.push(`${validatedAddress.floor}층`);
    if (validatedAddress.ho) parts.push(`${validatedAddress.ho}호`);
    const newDetail = parts.join(' ');
    setShowAreaPicker(false);
    setForm((current) => ({ ...current, addressDetail: newDetail, exclusiveArea: '' }));
    await requestValidation(newDetail);
  };

  const handleAreaPickerCancel = () => {
    setShowAreaPicker(false);
    setValidateFeedback({
      kind: 'info',
      message: '동 선택을 취소했어요. 전용면적을 직접 입력하거나 주소 확인을 다시 해주세요.',
    });
  };

  const submitNest = async () => {
    if (!validatedAddress || !form.propertyType) {
      setFormFeedback({ kind: 'error', message: '주소 확인과 주택 유형 선택을 먼저 해 주세요.' });
      return;
    }
    const depositManwon = parseCurrencyInput(form.deposit);
    const rentManwon = parseCurrencyInput(form.rent);
    if (!form.contractType) { setFormFeedback({ kind: 'error', message: '계약 형태를 선택해 주세요.' }); return; }
    if (depositManwon === null) { setFormFeedback({ kind: 'error', message: '보증금을 입력해 주세요. (0 이상의 숫자, 만 원 단위)' }); return; }
    if (rentManwon === null) { setFormFeedback({ kind: 'error', message: '월세를 입력해 주세요. (0 이상의 숫자, 만 원 단위)' }); return; }
    const exclusiveArea = parseExclusiveAreaInput(form.exclusiveArea);
    if (
      needsLedgerUnitResolution(validatedAddress, exclusiveArea)
      && validatedAddress.dong_candidates.length === 0
    ) {
      setFormFeedback({ kind: 'error', message: '입력한 동호를 건축물대장에서 찾지 못했습니다. 상세주소를 다시 확인해 주세요.' });
      return;
    }
    if (
      validatedAddress.exclusive_area == null
      && validatedAddress.dong_candidates.length > 0
      && exclusiveArea === null
    ) {
      setShowAreaPicker(true);
      setFormFeedback({ kind: 'error', message: '같은 호수가 여러 동에 있어 동을 먼저 선택해 주세요.' });
      return;
    }

    setIsSavingNest(true);
    setFormFeedback(null);
    try {
      const serverNest = await nestsAPI.create({
        name: form.name.trim(),
        address_road: validatedAddress.road_address,
        address_detail: form.addressDetail.trim() || validatedAddress.address_detail || null,
        property_type: form.propertyType,
        contract_type: form.contractType as ContractType,
        deposit: depositManwon * 10000,
        rent: rentManwon * 10000,
        exclusive_area: exclusiveArea,
        memo: form.memo.trim() || null,
      });
      onCreated(serverNest);
    } catch (error) {
      setFormFeedback({ kind: 'error', message: formatValidationError(error) });
    } finally {
      setIsSavingNest(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormFeedback(null);
    if (!form.name.trim()) { setFormFeedback({ kind: 'error', message: '둥지 이름을 입력해 주세요.' }); return; }
    if (!selectedAddress) { setFormFeedback({ kind: 'error', message: '주소 검색으로 기본 주소를 먼저 선택해 주세요.' }); return; }
    if (!isAddressVerified) { setFormFeedback({ kind: 'error', message: '상세주소 입력 후 주소 확인을 먼저 해 주세요.' }); return; }
    if (!form.propertyType) { setFormFeedback({ kind: 'error', message: '주택 유형을 선택해 주세요.' }); return; }
    if (!form.contractType) { setFormFeedback({ kind: 'error', message: '계약 형태를 선택해 주세요.' }); return; }
    const exclusiveArea = parseExclusiveAreaInput(form.exclusiveArea);
    if (
      needsLedgerUnitResolution(validatedAddress, exclusiveArea)
      && validatedAddress?.dong_candidates.length === 0
    ) {
      setFormFeedback({ kind: 'error', message: '입력한 동호를 건축물대장에서 찾지 못했습니다. 상세주소를 다시 확인해 주세요.' });
      return;
    }
    if (
      validatedAddress
      && validatedAddress.exclusive_area == null
      && validatedAddress.dong_candidates.length > 0
      && exclusiveArea === null
    ) {
      setShowAreaPicker(true);
      setFormFeedback({ kind: 'error', message: '같은 호수가 여러 동에 있어 동을 먼저 선택해 주세요.' });
      return;
    }

    const depositManwon = parseCurrencyInput(form.deposit);
    const rentManwon = parseCurrencyInput(form.rent);
    if (depositManwon === null) { setFormFeedback({ kind: 'error', message: '보증금을 입력해 주세요. (0 이상의 숫자, 만 원 단위)' }); return; }
    if (depositManwon < 0) { setFormFeedback({ kind: 'error', message: '보증금은 0 이상이어야 합니다.' }); return; }
    if (rentManwon === null) { setFormFeedback({ kind: 'error', message: '월세를 입력해 주세요. (0 이상의 숫자, 만 원 단위)' }); return; }
    if (rentManwon < 0) { setFormFeedback({ kind: 'error', message: '월세는 0 이상이어야 합니다.' }); return; }

    setShowAddressConfirm(true);
  };

  if (!isOpen) return null;

  const inputStyle = {
    width: '100%',
    minHeight: '48px',
    borderRadius: RADII.md,
    border: `1px solid ${COLORS.border}`,
    backgroundColor: COLORS.card,
    padding: '0 16px',
    color: COLORS.textMain,
    fontSize: '15px',
    boxSizing: 'border-box' as const,
  };

  const labelStyle = {
    display: 'block' as const,
    marginBottom: '8px',
    color: COLORS.textMain,
    fontWeight: 700,
  };

  return (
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
        overflow: 'auto',
      }}
    >
      <div
        style={{
          backgroundColor: COLORS.card,
          borderRadius: '24px',
          maxWidth: '520px',
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          padding: '32px 28px',
          boxShadow: '0 24px 56px rgba(0,0,0,0.28)',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 닫기 버튼 */}
        <button
          type="button"
          onClick={onClose}
          disabled={isSavingNest}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            border: 'none',
            background: 'transparent',
            cursor: isSavingNest ? 'not-allowed' : 'pointer',
            color: COLORS.textSub,
            padding: '4px',
          }}
        >
          <X size={22} />
        </button>

        <h2
          style={{
            margin: '0 0 6px',
            color: COLORS.textMain,
            fontSize: '24px',
            fontWeight: 800,
          }}
        >
          새 둥지 등록
        </h2>
        <p style={{ margin: '0 0 24px', color: COLORS.textSub, fontSize: '14px', lineHeight: 1.6 }}>
          주소를 검증한 뒤 서버에 저장합니다. 저장이 끝나면 체크리스트와 문서 발급에서 바로 사용할 수 있어요.
        </p>

        <form
          onSubmit={handleSubmit}
          style={{
            display: 'grid',
            gap: '14px',
          }}
        >
            <div>
              <label style={labelStyle}>둥지 이름</label>
              <input
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="예: 성북구 반석드림빌"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>기본 주소</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '12px' }}>
                <input
                  value={form.addressRoad}
                  readOnly
                  placeholder="주소 검색으로 기본 주소를 선택해 주세요."
                  style={{ ...inputStyle, backgroundColor: selectedAddress ? '#f5efe7' : COLORS.card }}
                />
                <button
                  type="button"
                  onClick={handleAddressSearch}
                  disabled={isSearchingAddress}
                  style={{
                    minHeight: '48px',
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
              {searchFeedback && (
                <div style={{ marginTop: '8px' }}>
                  <InlineFeedback kind={searchFeedback.kind} message={searchFeedback.message} size="md" />
                </div>
              )}
            </div>

            <div>
              <label style={labelStyle}>상세 주소</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '12px' }}>
                <input
                  value={form.addressDetail}
                  onChange={(e) => updateField('addressDetail', e.target.value)}
                  placeholder="예: 401호, 201동 1203호"
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={handleValidateAddress}
                  disabled={isValidatingAddress || !selectedAddress}
                  style={{
                    minHeight: '48px',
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
              {validateFeedback && (
                <div style={{ marginTop: '8px' }}>
                  <InlineFeedback kind={validateFeedback.kind} message={validateFeedback.message} size="md" />
                </div>
              )}
            </div>

            <div>
              <label style={labelStyle}>주택 유형</label>
              <select
                value={form.propertyType}
                onChange={(e) => updateField('propertyType', e.target.value as PropertyType | '')}
                style={{
                  ...inputStyle,
                  color: form.propertyType ? COLORS.textMain : COLORS.textSub,
                  cursor: 'pointer',
                  appearance: 'auto' as const,
                }}
              >
                <option value="">주택 유형을 선택해 주세요</option>
                {PROPERTY_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>계약 형태</label>
              <select
                value={form.contractType}
                onChange={(e) => updateField('contractType', e.target.value as ContractType | '')}
                style={{
                  ...inputStyle,
                  color: form.contractType ? COLORS.textMain : COLORS.textSub,
                  cursor: 'pointer',
                  appearance: 'auto' as const,
                }}
              >
                <option value="">계약 형태를 선택해 주세요</option>
                {CONTRACT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={labelStyle}>보증금 (만 원)</label>
                <input
                  inputMode="numeric"
                  value={form.deposit}
                  onChange={(e) => updateField('deposit', formatNumberWithCommas(e.target.value))}
                  placeholder="예: 2,000"
                  style={inputStyle}
                />
                {getKoreanCurrencyLabel(form.deposit) && (
                  <p style={{ margin: '6px 0 0', fontSize: '13px', color: COLORS.textSub }}>
                    {getKoreanCurrencyLabel(form.deposit)}
                  </p>
                )}
              </div>
              <div>
                <label style={labelStyle}>월세 (만 원)</label>
                <input
                  inputMode="numeric"
                  value={form.rent}
                  onChange={(e) => updateField('rent', formatNumberWithCommas(e.target.value))}
                  placeholder="예: 65"
                  style={inputStyle}
                />
                {getKoreanCurrencyLabel(form.rent) && (
                  <p style={{ margin: '6px 0 0', fontSize: '13px', color: COLORS.textSub }}>
                    {getKoreanCurrencyLabel(form.rent)}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label style={labelStyle}>전용면적 (㎡)</label>
              <input
                inputMode="decimal"
                value={form.exclusiveArea}
                onChange={(e) => setForm((current) => ({ ...current, exclusiveArea: e.target.value }))}
                readOnly={validatedAddress?.exclusive_area != null}
                placeholder={
                  validatedAddress?.exclusive_area != null
                    ? ''
                    : '자동 조회 실패 시 직접 입력해 주세요 (예: 59.85)'
                }
                style={{
                  ...inputStyle,
                  backgroundColor:
                    validatedAddress?.exclusive_area != null ? '#f5efe7' : COLORS.card,
                }}
              />
              {validatedAddress && validatedAddress.exclusive_area == null
                && validatedAddress.dong_candidates.length > 0 && (
                <p style={{ margin: '6px 0 0', fontSize: '13px', color: COLORS.textSub }}>
                  같은 호수를 가진 동이 여러 개 있어요.{' '}
                  <button
                    type="button"
                    onClick={() => setShowAreaPicker(true)}
                    style={{
                      padding: 0,
                      border: 'none',
                      background: 'transparent',
                      color: COLORS.primary,
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textDecoration: 'underline',
                    }}
                  >
                    동을 다시 선택
                  </button>
                </p>
              )}
            </div>

            <div>
              <label style={labelStyle}>메모</label>
              <textarea
                value={form.memo}
                onChange={(e) => updateField('memo', e.target.value)}
                placeholder="관리 메모가 있다면 적어 주세요."
                rows={3}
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
                }}
              />
            </div>

            {formFeedback && (
              <InlineFeedback kind={formFeedback.kind} message={formFeedback.message} size="md" />
            )}

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={onClose}
                disabled={isSavingNest}
                style={{
                  minHeight: '48px',
                  padding: '0 20px',
                  borderRadius: RADII.md,
                  border: `1px solid ${COLORS.border}`,
                  backgroundColor: COLORS.card,
                  color: COLORS.textMain,
                  fontSize: '15px',
                  fontWeight: 700,
                  cursor: isSavingNest ? 'not-allowed' : 'pointer',
                }}
              >
                취소
              </button>
              <button
                type="submit"
                disabled={isSavingNest}
                style={{
                  minHeight: '48px',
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
        </form>

        <AreaPickerModal
          isOpen={showAreaPicker}
          candidates={validatedAddress?.dong_candidates ?? []}
          onSelect={handleAreaPickerSelect}
          onCancel={handleAreaPickerCancel}
          isSubmitting={isValidatingAddress}
        />

        {/* 주소 확인 팝업 */}
        {showAddressConfirm && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,0.5)',
              zIndex: 1100,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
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
              onClick={(e) => e.stopPropagation()}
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
                  <div style={{ color: COLORS.textSub, fontSize: '14px', marginTop: '4px', lineHeight: 1.6 }}>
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
    </div>
  );
}
