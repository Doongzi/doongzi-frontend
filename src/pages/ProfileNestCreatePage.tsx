import axios from 'axios';
import { ArrowLeft, CheckCircle2, CirclePlus, House, LockKeyhole, MapPinned, Sparkles } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { nestAddressAPI } from '../api/nestAddress';
import Navigation from '../components/common/Navigation';
import { useAuth } from '../context/AuthContext';
import { useNest } from '../context/NestContext';
import { routes } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_RADII, WARM_THEME_SHADOWS } from '../styles/theme';
import { openAddressSearch } from '../utils/addressSearch';
import type { PostcodeSelectedAddress, ValidateNestAddressData } from '../types';

type LocationState = {
  fromSignup?: boolean;
  signupEmail?: string;
};

type FormState = {
  name: string;
  addressRoad: string;
  addressDetail: string;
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

  return '주소를 검증하는 중 문제가 생겼어요.';
};

const suggestNestName = (selectedAddress: PostcodeSelectedAddress) => {
  const roadAddress = selectedAddress.roadAddress.trim() || selectedAddress.address.trim();
  return roadAddress || '새 둥지';
};

const palettes = [
  ['#76d19a', '#d2f6df'],
  ['#3d7692', '#93d2ef'],
  ['#d7665f', '#f7c4bd'],
  ['#dbb242', '#ffe7a5'],
  ['#845fd1', '#d8caf8'],
];

const pickPalette = (seed: string) => {
  const sum = Array.from(seed).reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return palettes[sum % palettes.length];
};

const validationLines = (validatedAddress: ValidateNestAddressData | null) => {
  if (!validatedAddress) {
    return [
      '선택한 도로명주소와 입력한 상세주소를 함께 백엔드에서 재검증합니다.',
      '검증 결과는 이후 둥지 생성과 수정에서 같은 기준으로 사용할 수 있어요.',
    ];
  }

  return [
    `표준 주소: ${validatedAddress.road_address}`,
    validatedAddress.detail_validated
      ? `상세주소 확인: ${[validatedAddress.dong, validatedAddress.floor, validatedAddress.ho]
          .filter(Boolean)
          .join(' ') || '구조화 완료'}`
      : '상세주소는 입력 원문 기준으로 저장됩니다.',
  ];
};

export default function ProfileNestCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isBootstrapped, isLoggedIn } = useAuth();
  const { draftNests, addDraftNest, selectNest } = useNest();
  const locationState = (location.state as LocationState | null) ?? null;
  const isFromSignup = locationState?.fromSignup === true;
  const signupEmail = locationState?.signupEmail ?? '';

  const [form, setForm] = useState<FormState>({
    name: '',
    addressRoad: '',
    addressDetail: '',
    deposit: '',
    rent: '',
    memo: '',
  });
  const [selectedAddress, setSelectedAddress] = useState<PostcodeSelectedAddress | null>(null);
  const [validatedAddress, setValidatedAddress] = useState<ValidateNestAddressData | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddressConfirm, setShowAddressConfirm] = useState(false);

  const hints = useMemo(() => validationLines(validatedAddress), [validatedAddress]);

  if (!isBootstrapped) {
    return null;
  }

  const updateField = <Key extends keyof FormState>(key: Key, value: FormState[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));

    if (key === 'addressDetail') {
      setValidatedAddress(null);
      setStatusMessage('');
    }
  };

  const handleAddressSearch = async () => {
    setErrorMessage('');
    setStatusMessage('');
    setIsSearchingAddress(true);

    try {
      const result = await openAddressSearch();
      setSelectedAddress(result);
      setValidatedAddress(null);
      setForm((current) => ({
        ...current,
        name: current.name.trim() ? current.name : suggestNestName(result),
        addressRoad: result.roadAddress,
      }));
      setStatusMessage(
        result.zonecode
          ? `주소를 선택했어요. 우편번호 ${result.zonecode} 기준으로 다시 검증합니다.`
          : '주소를 선택했어요. 저장 전에 다시 검증합니다.'
      );
    } catch (error) {
      if (error instanceof Error && error.message === '주소 검색이 취소되었습니다.') {
        setStatusMessage('주소 검색을 취소했어요.');
      } else {
        setErrorMessage(error instanceof Error ? error.message : '주소 검색을 여는 중 문제가 생겼어요.');
      }
    } finally {
      setIsSearchingAddress(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    if (!form.name.trim()) {
      setErrorMessage('둥지 이름을 먼저 입력해 주세요.');
      return;
    }

    if (!selectedAddress) {
      setErrorMessage('다음 주소검색으로 도로명주소를 선택해 주세요.');
      return;
    }

    const deposit = parseCurrencyInput(form.deposit);
    const rent = parseCurrencyInput(form.rent);

    if (form.deposit.trim() && deposit === null) {
      setErrorMessage('보증금은 숫자만 입력해 주세요.');
      return;
    }

    if (form.rent.trim() && rent === null) {
      setErrorMessage('월세는 숫자만 입력해 주세요.');
      return;
    }

    setShowAddressConfirm(true);
  };

  const handleConfirmSave = async () => {
    if (!selectedAddress) return;

    setShowAddressConfirm(false);
    setIsSubmitting(true);

    try {
      const validation = await nestAddressAPI.validate({
        selectedAddress,
        addressDetail: form.addressDetail.trim(),
      });

      setValidatedAddress(validation);

      const deposit = parseCurrencyInput(form.deposit);
      const rent = parseCurrencyInput(form.rent);

      const createdNest = addDraftNest({
        name: form.name,
        addressRoad: validation.road_address,
        addressDetail: validation.address_detail ?? (form.addressDetail.trim() || null),
        fullAddress: validation.full_address,
        zonecode: validation.zonecode,
        jibunAddress: validation.jibun_address,
        buildingName: validation.building_name,
        detailValidated: validation.detail_validated,
        postcodeSelection: selectedAddress,
        validatedAddress: {
          fullAddress: validation.full_address,
          jibunAddress: validation.jibun_address,
          zonecode: validation.zonecode,
          buildingName: validation.building_name,
          detailValidated: validation.detail_validated,
          dong: validation.dong,
          floor: validation.floor,
          ho: validation.ho,
          admCd: validation.adm_cd,
          rnMgtSn: validation.rn_mgt_sn,
          udrtYn: validation.udrt_yn,
          buldMnnm: validation.buld_mnnm,
          buldSlno: validation.buld_slno,
          bdMgtSn: validation.bd_mgt_sn,
        },
        deposit,
        rent,
        memo: form.memo,
      });

      selectNest(createdNest.id);
      navigate(isFromSignup ? routes.checklist : routes.profile, {
        replace: true,
        state: isFromSignup
          ? { firstNestCreated: true }
          : { justCreatedNestId: createdNest.id, savedMode: 'local' },
      });
    } catch (error) {
      setErrorMessage(formatValidationError(error));
    } finally {
      setIsSubmitting(false);
    }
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
              로그인 후 둥지를 만들 수 있어요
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
              가입 직후 첫 둥지를 만드는 중이에요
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
            어느 둥지를 등록할까요?
          </h1>
          <p style={{ margin: '0 0 28px', color: 'rgba(255,255,255,0.7)', fontSize: '16px', lineHeight: 1.7 }}>
            다음 주소검색 결과와 사용자가 입력한 상세주소를 합쳐 백엔드에서 다시 확인합니다.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '22px' }}>
            {draftNests.map((nest) => {
              const [fromColor, toColor] = pickPalette(nest.id);

              return (
                <button
                  key={nest.id}
                  onClick={() => {
                    selectNest(nest.id);
                    navigate(routes.profile);
                  }}
                  style={{ border: 'none', background: 'transparent', color: '#ffffff', textAlign: 'left', cursor: 'pointer', padding: 0 }}
                >
                  <div
                    style={{
                      aspectRatio: '1 / 1',
                      borderRadius: '22px',
                      overflow: 'hidden',
                      background: `linear-gradient(160deg, ${fromColor} 0%, ${toColor} 100%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '34px',
                      fontWeight: 800,
                    }}
                  >
                    {nest.name.trim().slice(0, 2) || '둥지'}
                  </div>
                  <div style={{ paddingTop: '14px', display: 'grid', gap: '6px' }}>
                    <strong style={{ fontSize: '28px', lineHeight: 1.15, letterSpacing: '-0.04em' }}>{nest.name}</strong>
                    <span style={{ color: 'rgba(255,255,255,0.68)', fontSize: '14px', lineHeight: 1.5 }}>
                      {nest.fullAddress || [nest.addressRoad, nest.addressDetail].filter(Boolean).join(' ')}
                    </span>
                  </div>
                </button>
              );
            })}

            <div style={{ color: '#ffffff' }}>
              <div
                style={{
                  aspectRatio: '1 / 1',
                  borderRadius: '22px',
                  border: '2px solid rgba(255,255,255,0.22)',
                  background: 'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CirclePlus size={50} />
              </div>
              <div style={{ paddingTop: '14px', display: 'grid', gap: '6px' }}>
                <strong style={{ fontSize: '28px', lineHeight: 1.15, letterSpacing: '-0.04em' }}>새 둥지</strong>
                <span style={{ color: 'rgba(255,255,255,0.68)', fontSize: '14px', lineHeight: 1.5 }}>
                  지금 입력 중인 둥지를 주소 검증과 함께 추가합니다.
                </span>
              </div>
            </div>
          </div>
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
              <h2 style={{ margin: '0 0 8px', color: COLORS.textMain, fontSize: 'clamp(2rem, 4vw, 2.125rem)', lineHeight: 1.15, fontWeight: 800 }}>
                실제로 저장할 정보를 입력해 주세요
              </h2>
            </div>

            {[
              { key: 'name', label: '둥지 이름', value: form.name, placeholder: '예: 방학동 첫 둥지' },
            ].map((field) => (
              <div key={field.key}>
                <label style={{ display: 'block', marginBottom: '8px', color: COLORS.textMain, fontWeight: 700 }}>{field.label}</label>
                <input
                  value={field.value}
                  onChange={(event) => updateField('name', event.target.value)}
                  placeholder={field.placeholder}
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
            ))}

            <div>
              <label style={{ display: 'block', marginBottom: '8px', color: COLORS.textMain, fontWeight: 700 }}>도로명주소</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '12px' }}>
                <input
                  value={form.addressRoad}
                  readOnly
                  placeholder="다음 주소검색으로 선택해 주세요"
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
                  {isSearchingAddress ? '검색 중...' : selectedAddress ? '다시 검색' : '주소 검색'}
                </button>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '8px', color: COLORS.textMain, fontWeight: 700 }}>상세주소</label>
              <input
                value={form.addressDetail}
                onChange={(event) => updateField('addressDetail', event.target.value)}
                placeholder="예: 101동 1203호, 3층 안내데스크 옆"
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

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: COLORS.textMain, fontWeight: 700 }}>보증금</label>
                <input
                  inputMode="numeric"
                  value={form.deposit}
                  onChange={(event) => updateField('deposit', event.target.value)}
                  placeholder="예: 20000000"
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
                <label style={{ display: 'block', marginBottom: '8px', color: COLORS.textMain, fontWeight: 700 }}>월세</label>
                <input
                  inputMode="numeric"
                  value={form.rent}
                  onChange={(event) => updateField('rent', event.target.value)}
                  placeholder="예: 650000"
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
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '8px', color: COLORS.textMain, fontWeight: 700 }}>메모</label>
              <textarea
                value={form.memo}
                onChange={(event) => updateField('memo', event.target.value)}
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

            {statusMessage ? (
              <div style={{ padding: '14px 16px', borderRadius: RADII.md, backgroundColor: COLORS.successBg, color: COLORS.successText, fontSize: '13px', lineHeight: 1.6 }}>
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
                나중에 할게요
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
                }}
              >
                {isSubmitting ? '주소 검증 후 저장 중...' : '둥지 저장하기'}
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
                주소 검증 요약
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
                    <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: '3px', color: COLORS.primary }} />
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: COLORS.textMain, marginBottom: '10px' }}>
                <House size={18} />
                <strong style={{ fontSize: '18px', fontWeight: 800 }}>현재 저장 상태</strong>
              </div>
              <p style={{ margin: '0 0 12px', color: COLORS.textSub, lineHeight: 1.7 }}>
                지금은 검증된 둥지를 이 브라우저에 임시 저장합니다. 정식 `nests` API가 연결되면 같은 필드를 그대로 넘길 수 있게 구조를 맞춰뒀어요.
              </p>
              <div style={{ padding: '14px 16px', borderRadius: RADII.md, backgroundColor: COLORS.cardSoft, color: COLORS.textMain, fontSize: '14px', lineHeight: 1.6 }}>
                현재 임시 둥지 수: {draftNests.length}개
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
          onClick={() => setShowAddressConfirm(false)}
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
              이 주소가 맞나요?
            </h3>
            <p style={{ margin: '0 0 20px', color: COLORS.textSub, fontSize: '14px', lineHeight: 1.6 }}>
              입력한 주소로 등기부등본·건축물대장을 발급합니다. 정확한지 한 번 더 확인해 주세요.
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
                아니오, 수정할게요
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                style={{
                  minHeight: '44px',
                  padding: '0 20px',
                  borderRadius: RADII.md,
                  border: 'none',
                  backgroundColor: COLORS.primary,
                  color: COLORS.white,
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                네, 맞아요
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
