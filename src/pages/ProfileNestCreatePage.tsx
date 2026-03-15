import { Home, LockKeyhole, MapPinned, UserRound } from 'lucide-react';
import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Navigation from '../components/common/Navigation';
import { useAuth } from '../context/AuthContext';
import { useNest } from '../context/NestContext';
import { routes } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_SHADOWS } from '../styles/theme';
import { openAddressSearch } from '../utils/addressSearch';

type ProfileNestCreateLocationState = {
  fromSignup?: boolean;
  signupEmail?: string;
};

type NestCreateFormState = {
  name: string;
  addressRoad: string;
  addressDetail: string;
  deposit: string;
  rent: string;
  memo: string;
};

type SelectedAddressState = {
  roadAddress: string;
  zonecode: string;
} | null;

const COLORS = WARM_THEME_COLORS;

const cardStyle = {
  backgroundColor: COLORS.card,
  borderRadius: '20px',
  border: `1px solid ${COLORS.border}`,
  boxShadow: WARM_THEME_SHADOWS.floating,
} as const;

const inputStyle: CSSProperties = {
  width: '100%',
  padding: '14px 16px',
  borderRadius: '12px',
  border: `1px solid ${COLORS.border}`,
  backgroundColor: COLORS.card,
  color: COLORS.textMain,
  fontSize: '14px',
  lineHeight: '1.5',
  boxSizing: 'border-box',
};

const labelStyle: CSSProperties = {
  display: 'block',
  fontSize: '14px',
  fontWeight: '700',
  color: COLORS.textMain,
  marginBottom: '8px',
};

const helperTextStyle: CSSProperties = {
  marginTop: '8px',
  marginBottom: 0,
  fontSize: '12px',
  lineHeight: '1.5',
  color: COLORS.textSub,
};

const parseCurrencyInput = (value: string) => {
  if (!value.trim()) {
    return null;
  }

  const parsed = Number(value.replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
};

export default function ProfileNestCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isBootstrapped, isLoggedIn } = useAuth();
  const { draftNests, addDraftNest } = useNest();
  const locationState = location.state as ProfileNestCreateLocationState | null;
  const isFromSignup = locationState?.fromSignup === true;
  const signupEmail = typeof locationState?.signupEmail === 'string' ? locationState.signupEmail : '';
  const [form, setForm] = useState<NestCreateFormState>({
    name: '',
    addressRoad: '',
    addressDetail: '',
    deposit: '',
    rent: '',
    memo: '',
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<SelectedAddressState>(null);

  const draftNestCountLabel = useMemo(() => {
    if (draftNests.length === 0) {
      return '등록된 둥지가 아직 없습니다.';
    }

    return `현재 임시 둥지 ${draftNests.length}개가 저장되어 있습니다.`;
  }, [draftNests.length]);

  if (!isBootstrapped) {
    return null;
  }

  const handleChange = <Key extends keyof NestCreateFormState>(key: Key, value: NestCreateFormState[Key]) => {
    if (key === 'addressRoad') {
      setSelectedAddress((currentSelectedAddress) => {
        if (!currentSelectedAddress) {
          return null;
        }

        return currentSelectedAddress.roadAddress === value ? currentSelectedAddress : null;
      });
    }

    setForm((currentForm) => ({
      ...currentForm,
      [key]: value,
    }));
  };

  const handleCreateNest = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    if (!form.name.trim()) {
      setErrorMessage('둥지 이름을 입력해 주세요.');
      return;
    }

    if (!form.addressRoad.trim()) {
      setErrorMessage('도로명 주소를 입력해 주세요.');
      return;
    }

    if (!selectedAddress || selectedAddress.roadAddress !== form.addressRoad) {
      setErrorMessage('주소 검색을 통해 선택한 도로명 주소로만 등록할 수 있습니다.');
      return;
    }

    const deposit = parseCurrencyInput(form.deposit);
    const rent = parseCurrencyInput(form.rent);

    if (form.deposit.trim() && deposit === null) {
      setErrorMessage('보증금은 숫자로 입력해 주세요.');
      return;
    }

    if (form.rent.trim() && rent === null) {
      setErrorMessage('월세는 숫자로 입력해 주세요.');
      return;
    }

    addDraftNest({
      name: form.name,
      addressRoad: form.addressRoad,
      addressDetail: form.addressDetail,
      deposit,
      rent,
      memo: form.memo,
    });

    setStatusMessage('둥지를 등록했고 현재 작업 둥지로 선택했습니다.');

    navigate(isFromSignup ? routes.checklist : routes.profile, {
      replace: true,
      state: isFromSignup
        ? {
            firstNestCreated: true,
          }
        : undefined,
    });
  };

  const handleAddressSearch = async () => {
    setErrorMessage('');
    setStatusMessage('');
    setIsSearchingAddress(true);

    try {
      const result = await openAddressSearch();

      setForm((currentForm) => ({
        ...currentForm,
        addressRoad: result.roadAddress,
      }));
      setSelectedAddress({
        roadAddress: result.roadAddress,
        zonecode: result.zonecode,
      });

      setStatusMessage(
        result.zonecode
          ? `주소를 불러왔습니다. 우편번호 ${result.zonecode} 기준입니다.`
          : '주소를 불러왔습니다.',
      );
    } catch (error) {
      if (error instanceof Error && error.message === '주소 검색 창이 닫혔습니다.') {
        setStatusMessage('주소 검색이 취소되었습니다.');
      } else if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('주소 검색 중 알 수 없는 오류가 발생했습니다.');
      }
    } finally {
      setIsSearchingAddress(false);
    }
  };

  const handleRequireLogin = () => {
    navigate(routes.login, {
      state: {
        from: {
          pathname: routes.profileNestNew,
        },
      },
    });
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: COLORS.bg }}>
      <Navigation />

      <main
        style={{
          maxWidth: '1080px',
          margin: '0 auto',
          padding: '48px 24px 64px',
        }}
      >
        <section
          style={{
            ...cardStyle,
            padding: '40px 32px',
            marginBottom: '24px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '84px',
              height: '84px',
              margin: '0 auto 20px',
              borderRadius: '50%',
              backgroundColor: COLORS.mutedBg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: COLORS.primary,
            }}
          >
            <MapPinned size={36} />
          </div>

          {isFromSignup ? (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '16px',
                padding: '10px 14px',
                borderRadius: '999px',
                backgroundColor: COLORS.successBg,
                color: COLORS.successText,
                fontSize: '13px',
                fontWeight: '700',
              }}
            >
              회원가입 완료
              {signupEmail ? ` · ${signupEmail}` : ''}
            </div>
          ) : null}

          <h1
            style={{
              fontSize: '32px',
              fontWeight: '800',
              color: COLORS.textMain,
              marginBottom: '12px',
            }}
          >
            {isLoggedIn ? '새 둥지 등록' : '로그인 후 둥지를 등록할 수 있어요'}
          </h1>
          <p
            style={{
              fontSize: '16px',
              lineHeight: '1.6',
              color: COLORS.textSub,
              marginBottom: 0,
            }}
          >
            {isLoggedIn
              ? '둥지 이름과 주소를 먼저 저장해 두면 이후 체크리스트와 발급 흐름을 같은 둥지 기준으로 이어갈 수 있습니다.'
              : '둥지 등록은 로그인한 사용자만 진행할 수 있습니다. 로그인 후 이 페이지로 다시 돌아오도록 연결해 두었습니다.'}
          </p>
        </section>

        {!isLoggedIn ? (
          <section
            style={{
              ...cardStyle,
              padding: '32px',
              display: 'grid',
              gap: '20px',
            }}
          >
            <article
              style={{
                padding: '24px',
                borderRadius: '16px',
                backgroundColor: COLORS.cardSoft,
                border: `1px solid ${COLORS.border}`,
              }}
            >
              <LockKeyhole size={22} color={COLORS.primary} style={{ marginBottom: '12px' }} />
              <h2
                style={{
                  fontSize: '18px',
                  fontWeight: '700',
                  color: COLORS.textMain,
                  marginBottom: '8px',
                }}
              >
                로그인 후 계속하기
              </h2>
              <p style={{ fontSize: '14px', lineHeight: '1.6', color: COLORS.textSub, marginBottom: '16px' }}>
                로그인하면 다시 이 페이지로 돌아와서 둥지 등록을 이어갈 수 있습니다.
              </p>
              <button
                onClick={handleRequireLogin}
                style={{
                  padding: '14px 22px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: COLORS.primary,
                  color: COLORS.white,
                  fontSize: '15px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                로그인하러 가기
              </button>
            </article>
          </section>
        ) : (
          <section
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1.6fr) minmax(280px, 1fr)',
              gap: '24px',
              alignItems: 'start',
            }}
          >
            <form
              onSubmit={handleCreateNest}
              style={{
                ...cardStyle,
                padding: '32px',
                display: 'grid',
                gap: '20px',
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr)',
                  gap: '20px',
                }}
              >
                <div>
                  <label style={labelStyle}>둥지 이름</label>
                  <input
                    value={form.name}
                    onChange={(event) => handleChange('name', event.target.value)}
                    placeholder="예: 합정역 도보 8분 둥지"
                    style={inputStyle}
                  />
                  <p style={helperTextStyle}>목록에서 빠르게 구분할 수 있는 이름을 추천합니다.</p>
                </div>
              </div>

              <div>
                <label style={labelStyle}>도로명 주소</label>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr) auto',
                    gap: '12px',
                    alignItems: 'start',
                  }}
                >
                  <input
                    value={form.addressRoad}
                    onChange={(event) => handleChange('addressRoad', event.target.value)}
                    placeholder="예: 서울특별시 마포구 독막로 123"
                    style={inputStyle}
                  />
                  <button
                    type="button"
                    onClick={handleAddressSearch}
                    disabled={isSearchingAddress}
                    style={{
                      padding: '14px 18px',
                      borderRadius: '12px',
                      border: `1px solid ${COLORS.border}`,
                      backgroundColor: COLORS.card,
                      color: COLORS.textMain,
                      fontSize: '14px',
                      fontWeight: '700',
                      cursor: isSearchingAddress ? 'not-allowed' : 'pointer',
                      opacity: isSearchingAddress ? 0.7 : 1,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {isSearchingAddress ? '검색 중...' : '주소 검색'}
                  </button>
                </div>
                <p style={helperTextStyle}>주소 검색 버튼으로 불러오거나, 필요하면 직접 수정해서 입력할 수 있습니다.</p>
                {selectedAddress ? (
                  <p
                    style={{
                      ...helperTextStyle,
                      color: COLORS.successText,
                    }}
                  >
                    검색을 통해 선택한 주소입니다. {selectedAddress.zonecode ? `(우편번호 ${selectedAddress.zonecode})` : ''}
                  </p>
                ) : (
                  <p
                    style={{
                      ...helperTextStyle,
                      color: COLORS.errorText,
                    }}
                  >
                    등록 전에는 주소 검색으로 도로명 주소를 먼저 선택해 주세요.
                  </p>
                )}
              </div>

              <div>
                <label style={labelStyle}>상세 주소</label>
                <input
                  value={form.addressDetail}
                  onChange={(event) => handleChange('addressDetail', event.target.value)}
                  placeholder="예: 101동 1203호"
                  style={inputStyle}
                />
                <p style={helperTextStyle}>동, 호수, 층수처럼 같은 건물 안에서 세대를 구분할 정보를 입력해 주세요.</p>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '20px',
                }}
              >
                <div>
                  <label style={labelStyle}>보증금</label>
                  <input
                    inputMode="numeric"
                    value={form.deposit}
                    onChange={(event) => handleChange('deposit', event.target.value)}
                    placeholder="예: 400000000"
                    style={inputStyle}
                  />
                  <p style={helperTextStyle}>단위는 원 기준으로 저장합니다.</p>
                </div>

                <div>
                  <label style={labelStyle}>월세</label>
                  <input
                    inputMode="numeric"
                    value={form.rent}
                    onChange={(event) => handleChange('rent', event.target.value)}
                    placeholder="예: 700000"
                    style={inputStyle}
                  />
                  <p style={helperTextStyle}>전세라면 비워두셔도 됩니다.</p>
                </div>
              </div>

              <div>
                <label style={labelStyle}>메모</label>
                <textarea
                  value={form.memo}
                  onChange={(event) => handleChange('memo', event.target.value)}
                  placeholder="예: 등기부등본 먼저 확인할 둥지"
                  rows={4}
                  style={{
                    ...inputStyle,
                    resize: 'vertical',
                    minHeight: '112px',
                    fontFamily: 'inherit',
                  }}
                />
                <p style={helperTextStyle}>사용자 메모는 추후 둥지 목록과 작업 맥락을 구분하는 데 활용할 수 있습니다.</p>
              </div>

              {errorMessage ? (
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: '12px',
                    backgroundColor: COLORS.errorBg,
                    color: COLORS.errorText,
                    fontSize: '13px',
                    lineHeight: '1.5',
                  }}
                >
                  {errorMessage}
                </div>
              ) : null}

              {statusMessage ? (
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: '12px',
                    backgroundColor: COLORS.successBg,
                    color: COLORS.successText,
                    fontSize: '13px',
                    lineHeight: '1.5',
                  }}
                >
                  {statusMessage}
                </div>
              ) : null}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <button
                  type="button"
                  onClick={() => navigate(routes.profile)}
                  style={{
                    padding: '14px 20px',
                    borderRadius: '12px',
                    border: `1px solid ${COLORS.border}`,
                    backgroundColor: COLORS.card,
                    color: COLORS.textMain,
                    fontSize: '15px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  프로필로 돌아가기
                </button>
                <button
                  type="submit"
                  disabled={!selectedAddress || selectedAddress.roadAddress !== form.addressRoad}
                  style={{
                    padding: '14px 22px',
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: COLORS.primary,
                    color: COLORS.white,
                    fontSize: '15px',
                    fontWeight: '700',
                    cursor:
                      !selectedAddress || selectedAddress.roadAddress !== form.addressRoad
                        ? 'not-allowed'
                        : 'pointer',
                    opacity:
                      !selectedAddress || selectedAddress.roadAddress !== form.addressRoad ? 0.6 : 1,
                  }}
                >
                  둥지 등록하기
                </button>
              </div>
            </form>

            <div style={{ display: 'grid', gap: '16px' }}>
              <article style={{ ...cardStyle, padding: '24px' }}>
                <Home size={22} color={COLORS.primary} style={{ marginBottom: '12px' }} />
                <h2
                  style={{
                    fontSize: '18px',
                    fontWeight: '700',
                    color: COLORS.textMain,
                    marginBottom: '8px',
                  }}
                >
                  저장 방식
                </h2>
                <p style={{ fontSize: '14px', lineHeight: '1.6', color: COLORS.textSub, marginBottom: '8px' }}>
                  지금 등록하는 둥지는 프론트 임시 저장소에 먼저 보관됩니다.
                </p>
                <p style={{ fontSize: '14px', lineHeight: '1.6', color: COLORS.textSub, margin: 0 }}>
                  이후 `nests` API가 열리면 같은 구조로 서버 저장으로 바꿔 붙일 예정입니다.
                </p>
              </article>

              <article style={{ ...cardStyle, padding: '24px' }}>
                <UserRound size={22} color={COLORS.primary} style={{ marginBottom: '12px' }} />
                <h2
                  style={{
                    fontSize: '18px',
                    fontWeight: '700',
                    color: COLORS.textMain,
                    marginBottom: '8px',
                  }}
                >
                  현재 상태
                </h2>
                <p style={{ fontSize: '14px', lineHeight: '1.6', color: COLORS.textSub, marginBottom: '12px' }}>
                  {draftNestCountLabel}
                </p>
                <p style={{ fontSize: '14px', lineHeight: '1.6', color: COLORS.textSub, margin: 0 }}>
                  새 둥지를 저장하면 자동으로 현재 선택 둥지로 설정됩니다.
                </p>
              </article>

              <article style={{ ...cardStyle, padding: '24px' }}>
                <MapPinned size={22} color={COLORS.primary} style={{ marginBottom: '12px' }} />
                <h2
                  style={{
                    fontSize: '18px',
                    fontWeight: '700',
                    color: COLORS.textMain,
                    marginBottom: '8px',
                  }}
                >
                  등록 규칙
                </h2>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: '18px',
                    color: COLORS.textSub,
                    fontSize: '14px',
                    lineHeight: '1.7',
                  }}
                >
                  <li>도로명 주소는 반드시 주소 검색을 통해 선택해야 합니다.</li>
                  <li>검색 후 주소를 직접 수정하면 다시 검증이 풀리므로 재검색이 필요합니다.</li>
                  <li>상세 주소와 메모는 사용자가 세대 구분과 작업 맥락을 위해 직접 입력합니다.</li>
                </ul>
              </article>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
