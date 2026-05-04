import { isAxiosError } from 'axios';
import { CalendarDays, Lock, Mail, Shuffle, User } from 'lucide-react';
import { type CSSProperties, type FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI, createAuthSession } from '../api/auth';
import InlineFeedback from '../components/common/InlineFeedback';
import { useAuth } from '../context/AuthContext';
import { routes } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_SHADOWS } from '../styles/theme';
import { clearTermsConsent, readTermsConsent } from '../utils/termsConsent';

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

const hasValidEmailFormat = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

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

const getInputStyle = (paddingLeft = '44px', hasError = false): CSSProperties => ({
  width: '100%',
  padding: `12px 12px 12px ${paddingLeft}`,
  border: `1px solid ${hasError ? COLORS.error : COLORS.border}`,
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

type FieldMsg = { type: 'error' | 'success'; text: string } | null;

const fieldMessageWrapStyle: CSSProperties = {
  marginTop: '8px',
};

const submitMessageWrapStyle: CSSProperties = {
  marginTop: 0,
  marginBottom: '16px',
};

const FieldMessage = ({ msg, style }: { msg: FieldMsg; style?: CSSProperties }) =>
  msg ? (
    <div style={{ ...fieldMessageWrapStyle, ...style }}>
      <InlineFeedback kind={msg.type} message={msg.text} size="md" />
    </div>
  ) : null;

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

  const [emailMsg, setEmailMsg] = useState<FieldMsg>(null);
  const [verifyMsg, setVerifyMsg] = useState<FieldMsg>(null);
  const [nicknameMsg, setNicknameMsg] = useState<FieldMsg>(null);
  const [birthMsg, setBirthMsg] = useState<FieldMsg>(null);
  const [passwordMsg, setPasswordMsg] = useState<FieldMsg>(null);
  const [passwordConfirmMsg, setPasswordConfirmMsg] = useState<FieldMsg>(null);
  const [submitMsg, setSubmitMsg] = useState<FieldMsg>(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const maxBirthDate = getMaxBirthDate();
  const hasValidPassword = password.length >= 10 && hasValidPasswordFormat(password);
  const hasEmailError = emailMsg?.type === 'error';
  const hasVerifyError = verifyMsg?.type === 'error';
  const hasNicknameError = nicknameMsg?.type === 'error';
  const hasBirthError = birthMsg?.type === 'error';
  const hasPasswordError = submitAttempted && !hasValidPassword;
  const hasPasswordConfirmError = submitAttempted && hasValidPassword && password !== passwordConfirm;

  useEffect(() => {
    if (isLoggedIn) {
      navigate(routes.home, { replace: true });
      return;
    }
    // 약관 동의 없이 직접 접근한 경우 약관 페이지로 리다이렉트
    if (!readTermsConsent()) {
      navigate(routes.signupTerms, { replace: true });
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
      setEmailMsg({ type: 'error', text: '이메일 주소를 입력해 주세요.' });
      return;
    }
    if (!hasValidEmailFormat(email.trim())) {
      setEmailMsg({ type: 'error', text: '이메일 주소 형식을 확인해 주세요.' });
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

    setSubmitAttempted(true);
    setEmailMsg(null);
    setVerifyMsg(null);
    setNicknameMsg(null);
    setBirthMsg(null);
    setPasswordMsg(null);
    setPasswordConfirmMsg(null);
    setSubmitMsg(null);

    if (!email.trim()) {
      setEmailMsg({ type: 'error', text: '이메일 주소를 입력해 주세요.' });
      return false;
    }
    if (!hasValidEmailFormat(email.trim())) {
      setEmailMsg({ type: 'error', text: '이메일 주소 형식을 확인해 주세요.' });
      return false;
    }
    if (!isEmailVerified) {
      setEmailMsg({ type: 'error', text: '이메일 인증을 먼저 완료해 주세요.' });
      return false;
    }

    if (!trimmedNickname) {
      setNicknameMsg({ type: 'error', text: '사용할 닉네임을 입력해 주세요.' });
      return false;
    }
    if (trimmedNickname.length < 2 || trimmedNickname.length > 20) {
      setNicknameMsg({ type: 'error', text: '닉네임은 2자 이상 20자 이하로 입력해 주세요.' });
      return false;
    }

    if (!birth) {
      setBirthMsg({ type: 'error', text: '생년월일을 선택해 주세요.' });
      return false;
    }
    if (!isOldEnoughToSignup(birth)) {
      setBirthMsg({ type: 'error', text: '만 14세 이상만 가입할 수 있습니다.' });
      return false;
    }

    if (password.length < 10) {
      setPasswordMsg({ type: 'error', text: '비밀번호를 10자 이상 입력해 주세요.' });
      return false;
    }
    if (!hasValidPasswordFormat(password)) {
      setPasswordMsg({ type: 'error', text: '비밀번호에 영문, 숫자, 특수문자를 모두 포함해 주세요. 공백은 사용할 수 없어요.' });
      return false;
    }
    if (password !== passwordConfirm) {
      setPasswordConfirmMsg({ type: 'error', text: '입력한 비밀번호가 서로 달라요. 다시 확인해 주세요.' });
      return false;
    }

    return true;
  };

  const handleSignup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validateBeforeSubmit()) return;

    setIsSubmitting(true);

    try {
      const consent = readTermsConsent();
      const signupData = await authAPI.signup({
        email: email.trim(),
        password,
        nickname: nickname.trim(),
        birth,
        terms_agreed: consent?.terms_agreed ?? false,
        privacy_agreed: consent?.privacy_agreed ?? false,
        marketing_agreed: consent?.marketing_agreed ?? false,
      });

      clearTermsConsent();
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

        <form onSubmit={handleSignup} noValidate>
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
                  style={getInputStyle('44px', hasEmailError)}
                  onFocus={(event) => {
                    event.target.style.borderColor = hasEmailError ? COLORS.error : COLORS.primary;
                  }}
                  onBlur={(event) => {
                    event.target.style.borderColor = hasEmailError ? COLORS.error : COLORS.border;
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
                style={getInputStyle('12px', hasVerifyError)}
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
                  style={getInputStyle('44px', hasNicknameError)}
                  onFocus={(event) => {
                    event.target.style.borderColor = hasNicknameError ? COLORS.error : COLORS.primary;
                  }}
                  onBlur={(event) => {
                    event.target.style.borderColor = hasNicknameError ? COLORS.error : COLORS.border;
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
                style={getInputStyle('44px', hasBirthError)}
                onFocus={(event) => {
                  event.target.style.borderColor = hasBirthError ? COLORS.error : COLORS.primary;
                }}
                onBlur={(event) => {
                  event.target.style.borderColor = hasBirthError ? COLORS.error : COLORS.border;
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
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setPasswordMsg(null);
                    setPasswordConfirmMsg(null);
                  }}
                  placeholder="비밀번호를 입력해 주세요"
                  required
                  minLength={10}
                style={getInputStyle('44px', hasPasswordError)}
                onFocus={(event) => {
                  event.target.style.borderColor = hasPasswordError ? COLORS.error : COLORS.primary;
                }}
                onBlur={(event) => {
                  event.target.style.borderColor = hasPasswordError ? COLORS.error : COLORS.border;
                }}
              />
            </div>
            {passwordMsg ? (
              <FieldMessage msg={passwordMsg} />
            ) : (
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
                  onChange={(event) => {
                    setPasswordConfirm(event.target.value);
                    setPasswordConfirmMsg(null);
                  }}
                  placeholder="비밀번호를 한 번 더 입력해 주세요"
                  required
                  minLength={10}
                style={getInputStyle('44px', hasPasswordConfirmError)}
                onFocus={(event) => {
                  event.target.style.borderColor = hasPasswordConfirmError ? COLORS.error : COLORS.primary;
                }}
                onBlur={(event) => {
                  event.target.style.borderColor = hasPasswordConfirmError ? COLORS.error : COLORS.border;
                }}
              />
            </div>
            <FieldMessage msg={passwordConfirmMsg} />
          </div>

          <FieldMessage msg={submitMsg} style={submitMessageWrapStyle} />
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
        </form>

        <div style={{ textAlign: 'center', marginTop: '24px' }}>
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
