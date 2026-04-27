import { isAxiosError } from 'axios';
import { CalendarDays, Lock, Mail, Shuffle, User } from 'lucide-react';
import { type CSSProperties, type FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI, createAuthSession } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { routes } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_SHADOWS } from '../styles/theme';

const MINIMUM_SIGNUP_AGE = 14;
const COLORS = WARM_THEME_COLORS;

const getErrorMessage = (error: unknown, fallbackMessage: string) => {
  if (isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallbackMessage;
};

const hasValidPasswordFormat = (value: string) => {
  const hasAsciiLetter = /[A-Za-z]/.test(value);
  const hasDigit = /\d/.test(value);
  const hasSpecialCharacter = /[^A-Za-z0-9\s]/.test(value);
  const hasWhitespace = /\s/.test(value);

  return hasAsciiLetter && hasDigit && hasSpecialCharacter && !hasWhitespace;
};

const isOldEnoughToSignup = (birth: string, today = new Date()) => {
  const birthDate = new Date(`${birth}T00:00:00`);

  if (Number.isNaN(birthDate.getTime())) {
    return false;
  }

  let age = today.getFullYear() - birthDate.getFullYear();
  const hasHadBirthdayThisYear =
    today.getMonth() > birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());

  if (!hasHadBirthdayThisYear) {
    age -= 1;
  }

  return age >= MINIMUM_SIGNUP_AGE;
};

const formatDateInputValue = (value: Date) => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const getMaxBirthDate = () => {
  const today = new Date();

  return formatDateInputValue(
    new Date(today.getFullYear() - MINIMUM_SIGNUP_AGE, today.getMonth(), today.getDate()),
  );
};

const getInputStyle = (paddingLeft = '44px'): CSSProperties => ({
  width: '100%',
  padding: `12px 12px 12px ${paddingLeft}`,
  border: `1px solid ${COLORS.border}`,
  borderRadius: '8px',
  fontSize: '14px',
  outline: 'none',
  transition: 'border-color 0.2s',
  color: COLORS.textMain,
  boxSizing: 'border-box',
});

const getSecondaryButtonStyle = (disabled = false): CSSProperties => ({
  padding: '12px 14px',
  borderRadius: '8px',
  border: `1px solid ${COLORS.primary}`,
  backgroundColor: 'transparent',
  color: COLORS.primary,
  fontSize: '13px',
  fontWeight: '600',
  cursor: disabled ? 'not-allowed' : 'pointer',
  whiteSpace: 'nowrap',
  opacity: disabled ? 0.6 : 1,
});

const helperTextStyle: CSSProperties = {
  marginTop: '8px',
  marginBottom: 0,
  fontSize: '12px',
  color: COLORS.textSub,
  lineHeight: '1.5',
};

type TermsModalContent = 'terms' | 'privacy' | 'marketing' | null;
type FieldMsg = { type: 'error' | 'success'; text: string } | null;

const fieldMsgStyle = (type: 'error' | 'success'): CSSProperties => ({
  display: 'flex',
  alignItems: 'flex-start',
  gap: '6px',
  marginTop: '8px',
  padding: '10px 14px',
  border: '1px solid',
  borderColor: type === 'error' ? 'rgba(180,40,40,0.18)' : 'rgba(59,122,87,0.18)',
  borderRadius: '12px',
  backgroundColor: type === 'error' ? COLORS.errorBg : COLORS.successBg,
  color: type === 'error' ? COLORS.error : COLORS.success,
  fontSize: '13px',
  lineHeight: '1.6',
});

const FieldMessage = ({ msg }: { msg: FieldMsg }) =>
  msg ? <div style={fieldMsgStyle(msg.type)}>{msg.text}</div> : null;

export default function SignupPage() {
  const navigate = useNavigate();
  const { isLoggedIn, login } = useAuth();
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [birth, setBirth] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [isEmailCodeSent, setIsEmailCodeSent] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [isGeneratingNickname, setIsGeneratingNickname] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [marketingAgreed, setMarketingAgreed] = useState(false);
  const [termsModal, setTermsModal] = useState<TermsModalContent>(null);

  const [emailMsg, setEmailMsg] = useState<FieldMsg>(null);
  const [verifyMsg, setVerifyMsg] = useState<FieldMsg>(null);
  const [nicknameMsg, setNicknameMsg] = useState<FieldMsg>(null);
  const [birthMsg, setBirthMsg] = useState<FieldMsg>(null);
  const [passwordMsg, setPasswordMsg] = useState<FieldMsg>(null);
  const [termsMsg, setTermsMsg] = useState<FieldMsg>(null);
  const [submitMsg, setSubmitMsg] = useState<FieldMsg>(null);

  const maxBirthDate = getMaxBirthDate();

  const allRequiredAgreed = termsAgreed && privacyAgreed;
  const allAgreed = allRequiredAgreed && marketingAgreed;

  const handleAllAgree = () => {
    const next = !allAgreed;
    setTermsAgreed(next);
    setPrivacyAgreed(next);
    setMarketingAgreed(next);
    if (next) setTermsMsg(null);
  };

  useEffect(() => {
    if (isLoggedIn) {
      navigate(routes.home, { replace: true });
    }
  }, [isLoggedIn, navigate]);

  const resetEmailVerificationState = (nextEmail: string) => {
    setEmail(nextEmail);
    setIsEmailCodeSent(false);
    setIsEmailVerified(false);
    setVerificationCode('');
    setEmailMsg(null);
    setVerifyMsg(null);
  };

  const handleSendVerificationCode = async () => {
    if (!email.trim()) {
      setEmailMsg({ type: 'error', text: '이메일을 먼저 입력해 주세요.' });
      return;
    }

    setEmailMsg(null);
    setVerifyMsg(null);
    setIsSendingCode(true);

    try {
      const response = await authAPI.sendVerificationEmail({
        email: email.trim(),
        purpose: 'SIGNUP',
      });

      setIsEmailCodeSent(true);
      setIsEmailVerified(false);
      setEmailMsg({ type: 'success', text: `인증코드를 보냈습니다. ${response.expires_in_sec}초 안에 입력해 주세요.` });
    } catch (error) {
      setEmailMsg({ type: 'error', text: getErrorMessage(error, '인증코드 전송에 실패했습니다.') });
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode.trim()) {
      setVerifyMsg({ type: 'error', text: '인증코드를 입력해 주세요.' });
      return;
    }

    setVerifyMsg(null);
    setIsVerifyingCode(true);

    try {
      await authAPI.verifyEmailCode({
        email: email.trim(),
        code: verificationCode.trim(),
      });

      setIsEmailVerified(true);
      setEmailMsg(null);
      setVerifyMsg({ type: 'success', text: '이메일 인증이 완료됐습니다.' });
    } catch (error) {
      setIsEmailVerified(false);
      setVerifyMsg({ type: 'error', text: getErrorMessage(error, '인증코드 확인에 실패했습니다.') });
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const handleGenerateNickname = async () => {
    setNicknameMsg(null);
    setIsGeneratingNickname(true);

    try {
      const response = await authAPI.getRandomNickname();
      setNickname(response.nickname);
      setNicknameMsg({ type: 'success', text: '추천 닉네임을 불러왔습니다.' });
    } catch (error) {
      setNicknameMsg({ type: 'error', text: getErrorMessage(error, '닉네임 추천에 실패했습니다.') });
    } finally {
      setIsGeneratingNickname(false);
    }
  };

  const validateBeforeSubmit = (): boolean => {
    const trimmedNickname = nickname.trim();

    setEmailMsg(null);
    setVerifyMsg(null);
    setNicknameMsg(null);
    setBirthMsg(null);
    setPasswordMsg(null);
    setTermsMsg(null);
    setSubmitMsg(null);

    if (!isEmailVerified) {
      setEmailMsg({ type: 'error', text: '이메일 인증을 먼저 완료해 주세요.' });
      return false;
    }

    if (!trimmedNickname) {
      setNicknameMsg({ type: 'error', text: '닉네임을 입력해 주세요.' });
      return false;
    }
    if (trimmedNickname.length < 2 || trimmedNickname.length > 20) {
      setNicknameMsg({ type: 'error', text: '닉네임은 2자 이상 20자 이하로 입력해 주세요.' });
      return false;
    }

    if (!birth) {
      setBirthMsg({ type: 'error', text: '생년월일을 입력해 주세요.' });
      return false;
    }
    if (!isOldEnoughToSignup(birth)) {
      setBirthMsg({ type: 'error', text: '만 14세 이상만 가입할 수 있습니다.' });
      return false;
    }

    if (password.length < 10) {
      setPasswordMsg({ type: 'error', text: '비밀번호는 10자 이상이어야 합니다.' });
      return false;
    }
    if (!hasValidPasswordFormat(password)) {
      setPasswordMsg({ type: 'error', text: '비밀번호는 영문, 숫자, 특수문자를 모두 포함하고 공백이 없어야 합니다.' });
      return false;
    }
    if (password !== passwordConfirm) {
      setPasswordMsg({ type: 'error', text: '비밀번호와 비밀번호 확인이 일치하지 않습니다.' });
      return false;
    }

    if (!termsAgreed || !privacyAgreed) {
      setTermsMsg({ type: 'error', text: '필수 약관에 동의해 주세요.' });
      return false;
    }

    return true;
  };

  const handleSignup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validateBeforeSubmit()) return;

    setIsSubmitting(true);

    try {
      const signupData = await authAPI.signup({
        email: email.trim(),
        password,
        nickname: nickname.trim(),
        birth,
        terms_agreed: termsAgreed && privacyAgreed,
        marketing_agreed: marketingAgreed,
      });

      login(createAuthSession(signupData));
      navigate(routes.nests, {
        replace: true,
        state: { openCreateModal: true },
      });
    } catch (error) {
      setSubmitMsg({ type: 'error', text: getErrorMessage(error, '회원가입에 실패했습니다.') });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: COLORS.bg,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        onClick={() => navigate(routes.home)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '40px',
          cursor: 'pointer',
        }}
      >
        <img
          src="/logo.png"
          alt="둥지 로고"
          style={{
            width: '56px',
            height: '56px',
            objectFit: 'contain',
          }}
        />
        <span
          style={{
            fontSize: '28px',
            fontWeight: '700',
            color: COLORS.textMain,
          }}
        >
          둥지
        </span>
      </div>

      <div
        style={{
          backgroundColor: COLORS.card,
          borderRadius: '16px',
          padding: '40px',
          boxShadow: WARM_THEME_SHADOWS.card,
          width: '100%',
          maxWidth: '440px',
        }}
      >
        <h2
          style={{
            fontSize: '24px',
            fontWeight: '700',
            color: COLORS.textMain,
            marginBottom: '8px',
            textAlign: 'center',
          }}
        >
          회원가입
        </h2>
        <p
          style={{
            fontSize: '14px',
            color: COLORS.textSub,
            marginBottom: '32px',
            textAlign: 'center',
          }}
        >
          둥지 서비스 이용을 위해 기본 정보를 입력해 주세요.
        </p>

        <form onSubmit={handleSignup}>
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
              이메일
            </label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'stretch' }}>
              <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
                <Mail
                  size={18}
                  style={{
                    position: 'absolute',
                    left: '14px',
                    color: COLORS.placeholder,
                  }}
                />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => resetEmailVerificationState(event.target.value)}
                  placeholder="이메일을 입력해 주세요"
                  required
                  style={getInputStyle()}
                  onFocus={(event) => {
                    event.target.style.borderColor = COLORS.primary;
                  }}
                  onBlur={(event) => {
                    event.target.style.borderColor = COLORS.border;
                  }}
                />
              </div>
              <button
                type="button"
                onClick={handleSendVerificationCode}
                disabled={isSendingCode}
                style={getSecondaryButtonStyle(isSendingCode)}
              >
                {isSendingCode ? '전송 중...' : isEmailCodeSent ? '재전송' : '인증 요청'}
              </button>
            </div>
            <FieldMessage msg={emailMsg} />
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
              이메일 인증코드
            </label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'stretch' }}>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={verificationCode}
                onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, ''))}
                placeholder="6자리 인증코드"
                disabled={!isEmailCodeSent || isEmailVerified}
                style={getInputStyle('12px')}
              />
              <button
                type="button"
                onClick={handleVerifyCode}
                disabled={!isEmailCodeSent || isEmailVerified || isVerifyingCode}
                style={getSecondaryButtonStyle(!isEmailCodeSent || isEmailVerified || isVerifyingCode)}
              >
                {isEmailVerified ? '인증 완료' : isVerifyingCode ? '확인 중...' : '인증 확인'}
              </button>
            </div>
            <FieldMessage msg={verifyMsg} />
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
              닉네임
            </label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'stretch' }}>
              <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
                <User
                  size={18}
                  style={{
                    position: 'absolute',
                    left: '14px',
                    color: COLORS.placeholder,
                  }}
                />
                <input
                  type="text"
                  value={nickname}
                  onChange={(event) => setNickname(event.target.value)}
                  placeholder="닉네임을 입력해 주세요"
                  required
                  minLength={2}
                  maxLength={20}
                  style={getInputStyle()}
                  onFocus={(event) => {
                    event.target.style.borderColor = COLORS.primary;
                  }}
                  onBlur={(event) => {
                    event.target.style.borderColor = COLORS.border;
                  }}
                />
              </div>
              <button
                type="button"
                onClick={handleGenerateNickname}
                disabled={isGeneratingNickname}
                style={{
                  ...getSecondaryButtonStyle(isGeneratingNickname),
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Shuffle size={14} />
                {isGeneratingNickname ? '생성 중...' : '추천'}
              </button>
            </div>
            <FieldMessage msg={nicknameMsg} />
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
              생년월일
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <CalendarDays
                size={18}
                style={{
                  position: 'absolute',
                  left: '14px',
                  color: COLORS.placeholder,
                }}
              />
              <input
                type="date"
                value={birth}
                onChange={(event) => setBirth(event.target.value)}
                required
                max={maxBirthDate}
                style={getInputStyle()}
                onFocus={(event) => {
                  event.target.style.borderColor = COLORS.primary;
                }}
                onBlur={(event) => {
                  event.target.style.borderColor = COLORS.border;
                }}
              />
            </div>
            {birthMsg ? <FieldMessage msg={birthMsg} /> : <p style={helperTextStyle}>만 14세 이상만 가입할 수 있습니다.</p>}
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
              비밀번호
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Lock
                size={18}
                style={{
                  position: 'absolute',
                  left: '14px',
                  color: COLORS.placeholder,
                }}
              />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="비밀번호를 입력해 주세요"
                required
                minLength={10}
                style={getInputStyle()}
                onFocus={(event) => {
                  event.target.style.borderColor = COLORS.primary;
                }}
                onBlur={(event) => {
                  event.target.style.borderColor = COLORS.border;
                }}
              />
            </div>
            {passwordMsg ? null : (
              <p style={helperTextStyle}>
                영문, 숫자, 특수문자를 모두 포함하고 공백 없이 10자 이상 입력해 주세요.
              </p>
            )}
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
              비밀번호 확인
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Lock
                size={18}
                style={{
                  position: 'absolute',
                  left: '14px',
                  color: COLORS.placeholder,
                }}
              />
              <input
                type="password"
                value={passwordConfirm}
                onChange={(event) => setPasswordConfirm(event.target.value)}
                placeholder="비밀번호를 한 번 더 입력해 주세요"
                required
                minLength={10}
                style={getInputStyle()}
                onFocus={(event) => {
                  event.target.style.borderColor = COLORS.primary;
                }}
                onBlur={(event) => {
                  event.target.style.borderColor = COLORS.border;
                }}
              />
            </div>
            <FieldMessage msg={passwordMsg} />
          </div>

          {/* 약관 동의 */}
          <div
            style={{
              marginBottom: '20px',
            }}
          >
          <div
            style={{
              border: `1px solid ${COLORS.border}`,
              borderRadius: '8px',
              overflow: 'hidden',
            }}
          >
            {/* 전체 동의 */}
            <button
              type="button"
              onClick={handleAllAgree}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '14px 16px',
                backgroundColor: allAgreed ? COLORS.successBg : COLORS.mutedBg ?? '#f9f6f2',
                border: 'none',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '700',
                color: COLORS.textMain,
                textAlign: 'left',
              }}
            >
              <span
                style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '4px',
                  border: `2px solid ${allAgreed ? COLORS.primary : COLORS.border}`,
                  backgroundColor: allAgreed ? COLORS.primary : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'all 0.15s',
                }}
              >
                {allAgreed && <span style={{ color: COLORS.white, fontSize: '11px', fontWeight: 'bold' }}>✓</span>}
              </span>
              전체 동의
            </button>

            <div style={{ borderTop: `1px solid ${COLORS.border}` }}>
              {(
                [
                  { key: 'terms', label: '[필수] 서비스 이용약관 동의', checked: termsAgreed, onChange: setTermsAgreed },
                  { key: 'privacy', label: '[필수] 개인정보 처리방침 동의', checked: privacyAgreed, onChange: setPrivacyAgreed },
                  { key: 'marketing', label: '[선택] 마케팅 정보 수신 동의', checked: marketingAgreed, onChange: setMarketingAgreed },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '11px 16px',
                    borderBottom: item.key !== 'marketing' ? `1px solid ${COLORS.border}` : undefined,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => item.onChange(!item.checked)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      flex: 1,
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 0,
                      fontSize: '13px',
                      color: COLORS.textMain,
                      textAlign: 'left',
                    }}
                  >
                    <span
                      style={{
                        width: '16px',
                        height: '16px',
                        borderRadius: '4px',
                        border: `2px solid ${item.checked ? COLORS.primary : COLORS.border}`,
                        backgroundColor: item.checked ? COLORS.primary : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        transition: 'all 0.15s',
                      }}
                    >
                      {item.checked && <span style={{ color: COLORS.white, fontSize: '10px', fontWeight: 'bold' }}>✓</span>}
                    </span>
                    {item.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTermsModal(item.key)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '12px',
                      color: COLORS.textSub,
                      textDecoration: 'underline',
                      padding: '0 0 0 8px',
                      flexShrink: 0,
                    }}
                  >
                    보기
                  </button>
                </div>
              ))}
            </div>
          </div>
            <FieldMessage msg={termsMsg} />
          </div>

          {/* 약관 모달 */}
          {termsModal && (
            <div
              onClick={() => setTermsModal(null)}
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
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  backgroundColor: COLORS.card,
                  borderRadius: '16px',
                  padding: '28px',
                  maxWidth: '560px',
                  width: '100%',
                  maxHeight: '70vh',
                  overflow: 'auto',
                  boxShadow: '0 24px 56px rgba(0,0,0,0.2)',
                }}
              >
                <h3 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '700', color: COLORS.textMain }}>
                  {termsModal === 'terms' && '서비스 이용약관'}
                  {termsModal === 'privacy' && '개인정보 처리방침'}
                  {termsModal === 'marketing' && '마케팅 정보 수신 동의'}
                </h3>
                <div style={{ fontSize: '13px', color: COLORS.textSub, lineHeight: '1.8', whiteSpace: 'pre-wrap' }}>
                  {termsModal === 'terms' && `제1조(목적)
이 약관은 프로젝트 팀 둥지(이하 "회사"라 한다)가 운영하는 주택 임대차 계약 지원 플랫폼 '둥지'(이하 "서비스"라 한다)를 이용함에 있어 팀과 회원 간의 권리·의무 및 책임사항, 기타 필요한 사항을 규정함을 목적으로 합니다.

제2조(용어의 정리)
① "둥지"라 함은 주택 임대차 계약 단계별 체크리스트 등을 제공하는 플랫폼을 총칭합니다.
② "회원"이라 함은 둥지에 접속하여 본 약관에 동의하고 계정을 등록한 만 14세 이상의 자를 의미합니다.
③ "체크리스트"라 함은 주택 임대차 계약의 각 단계(가계약, 본계약, 잔금 등)에서 확인해야 할 필수 항목들을 안내하는 기능을 의미합니다.

제3조(약관의 효력 및 변경)
① 본 약관은 회원이 알 수 있도록 둥지 웹사이트 내에 게시함으로써 효력이 발생합니다.
② 운영팀은 관련 법령에 위배되지 않는 범위에서 본 약관을 개정할 수 있으며, 개정 시 최소 7일 이전부터 공지합니다. 회원에게 불리한 변경의 경우 30일 이전 통지합니다.

제4조(이용계약의 성립 및 제한)
① 이용계약은 가입신청자가 본 약관 및 개인정보 처리방침에 동의하고 가입 양식을 제출한 뒤, 이메일 인증을 완료함으로써 성립됩니다.
② 만 14세 미만의 아동은 서비스 가입 및 이용이 제한됩니다. 생년월일 확인 시 14세 미만으로 판별될 경우 가입이 거절됩니다.

제5조(서비스의 제공 및 한계)
① 둥지는 임대차 계약 체크리스트, 등기부등본 조회 및 분석 등의 서비스를 제공합니다.
② [중요] 둥지가 제공하는 체크리스트 및 기타 모든 정보는 회원의 의사결정을 돕기 위한 참고 자료일 뿐입니다. 변호사, 공인중개사 등 국가 공인 자격자의 법률/중개 상담을 대체하지 않습니다.

제6조(유료서비스 및 환불)
① 회원이 둥지 내에서 유료 서비스에 대한 결제를 완료하는 시점에 해당 서비스 이용 계약이 성립됩니다.
② 시스템을 통해 등기부등본 발급이 완료되어 회원이 내용을 열람할 수 있게 된 경우, 디지털 재화의 특성상 단순 변심에 의한 청약철회 및 환불은 불가합니다. 단, 시스템 오류로 발급에 실패한 경우 전액 환불 조치합니다.

제7조(회원의 의무 및 제3자 정보 관리)
① 회원은 본인의 계정 및 비밀번호를 관리할 책임이 있으며, 제3자에게 이용하게 해서는 안 됩니다.
② 회원은 서비스의 비정상적 이용 및 운영 방해 행위를 하여서는 안 되며, 제3자의 동의 없이 불필요한 개인정보를 수집·입력하거나 타인의 정보를 도용하여 발생하는 법적 책임은 회원이 부담합니다.
③ 회원은 임대차 계약서 등 사적 문서를 서비스에 업로드하거나 입력할 때, 타인(임대인 등)의 고유식별정보(주민등록번호 전체 등)가 포함되지 않도록 주의해야 할 의무가 있습니다.
④ 회원은 등기부등본 조회 및 분석 서비스를 이용함에 있어, 출력된 결과물을 본인의 개인적 의사결정 참고용으로만 사용해야 합니다. 회원은 결과물을 영리 목적으로 재판매하거나 제3자에게 유포하여서는 안 되며, 이를 위반하여 발생한 분쟁 및 손해에 대해 회사는 책임을 지지 않습니다.

제8조(서비스의 한계 및 면책)
① 운영팀은 천재지변, 서버 장애 및 공공기관(대법원 등) 시스템의 점검·장애로 인해 서비스를 제공할 수 없는 경우 책임이 면제됩니다.
② 서비스가 제공하는 등본 분석 결과는 '조회 시점'의 공공데이터를 기반으로 하며, 조회 이후 실시간으로 발생하는 권리 변동 사항(근저당 추가 설정 등)까지 반영하지 않습니다.
③ 둥지의 분석 결과는 법적 증빙 자료로 사용할 수 없으며, 실제 계약 시에는 반드시 공인중개사나 변호사의 확인을 거쳐야 합니다. 회원이 서비스의 정보를 맹신하여 체결한 계약의 결과(보증금 손실 등)에 대해 운영팀은 일체의 보상 책임을 지지 않습니다.

제9조(재판권 및 준거법)
서비스 이용과 관련하여 발생한 분쟁에 대해서는 대한민국 법률을 적용하며, 관할 법원은 민사소송법에 따릅니다.`}
                  {termsModal === 'privacy' && `둥지는 「개인정보 보호법」 제30조에 따라 정보주체의 개인정보를 보호하고 고충을 원활하게 처리할 수 있도록 다음과 같이 개인정보 처리방침을 수립·공개합니다.

제1조(개인정보의 처리 목적)
① 홈페이지 회원가입 및 관리: 회원 가입 의사 확인, 만 14세 이상 가입 자격 확인, 서비스 제공에 따른 본인 식별·인증, 회원자격 유지·관리, 부정이용 방지 목적으로 개인정보를 처리합니다.
② 서비스 제공: 맞춤형 체크리스트 제공, 유료 서비스 결제 처리 및 서비스 개선을 위한 통계 분석 목적으로 개인정보를 처리합니다.

제2조(처리하는 개인정보의 항목)
① 필수 항목: 이메일, 비밀번호, 닉네임, 생년월일(만 14세 이상 확인용), 서비스 이용 기록(체크리스트 달성도), 접속 로그, 접속 IP 정보, 결제 기록(유료 서비스 이용 시)
② 수집 방법: 회원가입, 서비스 이용 과정에서 이용자가 직접 입력하거나 시스템에 의해 자동 수집됩니다.

제3조(개인정보의 처리 및 보유 기간)
① 둥지는 법령에 따른 기간 또는 동의받은 기간 내에서 개인정보를 처리·보유합니다.
② 홈페이지 회원가입 및 관리: 수집 동의일로부터 회원 탈퇴 시까지 보유합니다.
③ 법령에 따른 예외 보관:
- 대금 결제 및 재화 공급 기록: 5년 (전자상거래법)
- 소비자 불만 또는 분쟁 처리 기록: 3년 (전자상거래법)
- 접속 로그 기록: 3개월 (통신비밀보호법)

제4조(공개된 정보 및 제3자 정보의 처리)
둥지는 회원의 안전한 임대차 계약 분석을 위해 합법적으로 공개된 정보(등기부등본, 건축물대장 등)를 수집 및 처리할 수 있습니다. 해당 정보 및 회원이 업로드한 계약서에 포함된 제3자(임대인 등)의 개인정보는 오직 회원의 개인적 계약 관리 목적으로만 기계적으로 수탁 보관되며, 마케팅 등 타 목적으로 절대 활용되지 않습니다.

제5조(개인정보의 제3자 제공 및 위탁)
① 둥지는 원칙적으로 이용자의 개인정보를 외부에 제공하지 않습니다.
② 수탁 업체: 클라우드 서비스 제공자(AWS 등), 결제 대행사(Toss 등)
③ 위탁 목적: 서버 및 데이터베이스(PostgreSQL, Redis) 운영, 데이터 안전 보관, 유료 서비스 결제 처리

제6조(정보주체의 권리·의무 및 행사방법)
이용자는 언제든지 등록되어 있는 자신의 개인정보를 조회하거나 수정할 수 있으며, 가입 해지(동의 철회)를 요청할 수 있습니다. 권리 행사는 서비스 내 '회원 탈퇴' 기능 또는 이메일 연락을 통해 가능합니다.

제7조(개인정보의 파기)
① 개인정보 보유기간의 경과, 처리목적 달성, 회원 탈퇴 시 지체 없이 파기합니다. 단, 제3조 3항에 명시된 법정 의무 보관 데이터는 안전하게 분리 보관 후 기간 경과 시 파기합니다.
② 전자적 파일 형태로 저장된 개인정보는 기록을 재생할 수 없는 기술적 방법을 사용하여 영구 삭제합니다.

제8조(개인정보의 안전성 확보 조치)
비밀번호 일방향 암호화(Bcrypt) 저장, 해킹 등에 대비한 네트워크 보안, 개인정보 데이터베이스에 대한 접근 통제 등 기술적/관리적 대책을 강구하고 있습니다.

제9조(개인정보 보호책임자)
담당자: 둥지 백엔드 리드 박준아
연락처: admin@doongzi.site

제10조(처리방침의 변경)
본 개인정보 처리방침은 프로젝트 배포일(2026. 05. 08)로부터 적용되며, 내용의 변경이 있을 경우 서비스 내 공지사항을 통해 고지할 것입니다.`}
                  {termsModal === 'marketing' && `수집 목적
둥지의 신규 기능(챗봇 업데이트 등) 안내, 맞춤형 이벤트 정보 제공

수집 항목
이메일

보유 기간
회원 탈퇴 또는 동의 철회 시까지

본 동의는 선택 사항이며, 동의하지 않아도 서비스 이용에는 제한이 없습니다.
동의 후에도 프로필 설정에서 언제든지 철회할 수 있습니다.`}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (termsModal === 'terms') setTermsAgreed(true);
                    else if (termsModal === 'privacy') setPrivacyAgreed(true);
                    else if (termsModal === 'marketing') setMarketingAgreed(true);
                    setTermsModal(null);
                  }}
                  style={{
                    marginTop: '20px',
                    width: '100%',
                    padding: '12px',
                    backgroundColor: COLORS.primary,
                    border: 'none',
                    borderRadius: '8px',
                    color: COLORS.white,
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  동의하기
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              width: '100%',
              padding: '14px',
              backgroundColor: COLORS.primary,
              border: 'none',
              borderRadius: '8px',
              color: COLORS.white,
              fontSize: '16px',
              fontWeight: '600',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.2s',
              opacity: isSubmitting ? 0.7 : 1,
            }}
            onMouseEnter={(event) => {
              if (!isSubmitting) {
                event.currentTarget.style.backgroundColor = COLORS.primaryDark;
              }
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.backgroundColor = COLORS.primary;
            }}
          >
            {isSubmitting ? '가입 중...' : '회원가입'}
          </button>
          <FieldMessage msg={submitMsg} />
        </form>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            margin: '24px 0',
            gap: '12px',
          }}
        >
          <div style={{ flex: 1, height: '1px', backgroundColor: COLORS.border }} />
          <span style={{ fontSize: '13px', color: COLORS.placeholder }}>또는</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: COLORS.border }} />
        </div>

        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '14px', color: COLORS.textSub }}>이미 계정이 있으신가요? </span>
          <button
            onClick={() => navigate(routes.login)}
            style={{
              background: 'none',
              border: 'none',
              color: COLORS.primary,
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            로그인
          </button>
        </div>
      </div>
    </div>
  );
}
