import { isAxiosError } from 'axios';
import { type CSSProperties, type FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Lock, Mail, Shuffle, User } from 'lucide-react';
import { authAPI } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { routes } from '../routes/paths';

const MINIMUM_SIGNUP_AGE = 14;

const COLORS = {
  bg: '#F2E5D5',
  card: '#FFFFFF',
  textMain: '#402211',
  textSub: '#A68263',
  primary: '#A68263',
  primaryDark: '#8C6F5D',
  border: '#E6D8CC',
  placeholder: '#999999',
  success: '#3B7A57',
  successBg: 'rgba(59, 122, 87, 0.08)',
  error: '#8C0707',
  errorBg: 'rgba(140, 7, 7, 0.08)',
} as const;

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

export default function SignupPage() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [birth, setBirth] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [isEmailCodeSent, setIsEmailCodeSent] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [isGeneratingNickname, setIsGeneratingNickname] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const maxBirthDate = getMaxBirthDate();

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
    setErrorMessage('');
    setStatusMessage('');
  };

  const handleSendVerificationCode = async () => {
    if (!email.trim()) {
      setErrorMessage('이메일을 먼저 입력해주세요.');
      setStatusMessage('');
      return;
    }

    setErrorMessage('');
    setStatusMessage('');
    setIsSendingCode(true);

    try {
      const response = await authAPI.sendVerificationEmail({
        email: email.trim(),
        purpose: 'SIGNUP',
      });

      setIsEmailCodeSent(true);
      setIsEmailVerified(false);
      setStatusMessage(`인증번호를 전송했습니다. ${response.expires_in_sec}초 안에 입력해주세요.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, '인증번호 전송에 실패했습니다.'));
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode.trim()) {
      setErrorMessage('인증번호를 입력해주세요.');
      setStatusMessage('');
      return;
    }

    setErrorMessage('');
    setStatusMessage('');
    setIsVerifyingCode(true);

    try {
      await authAPI.verifyEmailCode({
        email: email.trim(),
        code: verificationCode.trim(),
      });

      setIsEmailVerified(true);
      setStatusMessage('이메일 인증이 완료되었습니다.');
    } catch (error) {
      setIsEmailVerified(false);
      setErrorMessage(getErrorMessage(error, '인증번호 확인에 실패했습니다.'));
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const handleGenerateNickname = async () => {
    setErrorMessage('');
    setStatusMessage('');
    setIsGeneratingNickname(true);

    try {
      const response = await authAPI.getRandomNickname();
      setNickname(response.nickname);
      setStatusMessage('추천 닉네임을 불러왔습니다.');
    } catch (error) {
      setErrorMessage(getErrorMessage(error, '닉네임 추천을 불러오지 못했습니다.'));
    } finally {
      setIsGeneratingNickname(false);
    }
  };

  const validateBeforeSubmit = () => {
    const trimmedNickname = nickname.trim();

    if (!isEmailVerified) {
      return '이메일 인증을 완료해주세요.';
    }

    if (!trimmedNickname) {
      return '닉네임을 입력해주세요.';
    }

    if (trimmedNickname.length < 2 || trimmedNickname.length > 20) {
      return '닉네임은 2자 이상 20자 이하로 입력해주세요.';
    }

    if (!birth) {
      return '생년월일을 입력해주세요.';
    }

    if (!isOldEnoughToSignup(birth)) {
      return '만 14세 이상만 가입할 수 있습니다.';
    }

    if (password.length < 10) {
      return '비밀번호는 10자 이상이어야 합니다.';
    }

    if (!hasValidPasswordFormat(password)) {
      return '비밀번호는 영문, 숫자, 특수문자를 모두 포함하고 공백 없이 입력해주세요.';
    }

    if (password !== passwordConfirm) {
      return '비밀번호가 일치하지 않습니다.';
    }

    return '';
  };

  const handleSignup = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validationMessage = validateBeforeSubmit();

    if (validationMessage) {
      setErrorMessage(validationMessage);
      setStatusMessage('');
      return;
    }

    setErrorMessage('');
    setStatusMessage('');
    setIsSubmitting(true);

    try {
      const signupData = await authAPI.signup({
        email: email.trim(),
        password,
        nickname: nickname.trim(),
        birth,
      });

      navigate(signupData.url || routes.profileNestNew, {
        replace: true,
        state: {
          fromSignup: true,
          signupEmail: email.trim(),
        },
      });
    } catch (error) {
      setErrorMessage(getErrorMessage(error, '회원가입에 실패했습니다.'));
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
          boxShadow: '0 8px 32px rgba(166, 130, 99, 0.1)',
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
          둥지 서비스 이용을 위해 필요한 정보를 입력해주세요.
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
                  onChange={(e) => resetEmailVerificationState(e.target.value)}
                  placeholder="이메일을 입력하세요"
                  required
                  style={getInputStyle()}
                  onFocus={(e) => {
                    e.target.style.borderColor = COLORS.primary;
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = COLORS.border;
                  }}
                />
              </div>
              <button
                type="button"
                onClick={handleSendVerificationCode}
                disabled={isSendingCode}
                style={getSecondaryButtonStyle(isSendingCode)}
              >
                {isSendingCode ? '전송 중...' : isEmailCodeSent ? '재전송' : '인증요청'}
              </button>
            </div>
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
              인증번호
            </label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'stretch' }}>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                placeholder="6자리 인증번호"
                disabled={!isEmailCodeSent || isEmailVerified}
                style={getInputStyle('12px')}
              />
              <button
                type="button"
                onClick={handleVerifyCode}
                disabled={!isEmailCodeSent || isEmailVerified || isVerifyingCode}
                style={getSecondaryButtonStyle(!isEmailCodeSent || isEmailVerified || isVerifyingCode)}
              >
                {isEmailVerified ? '인증완료' : isVerifyingCode ? '확인 중...' : '인증확인'}
              </button>
            </div>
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
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="닉네임을 입력하세요"
                  required
                  minLength={2}
                  maxLength={20}
                  style={getInputStyle()}
                  onFocus={(e) => {
                    e.target.style.borderColor = COLORS.primary;
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = COLORS.border;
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
                onChange={(e) => setBirth(e.target.value)}
                required
                max={maxBirthDate}
                style={getInputStyle()}
                onFocus={(e) => {
                  e.target.style.borderColor = COLORS.primary;
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = COLORS.border;
                }}
              />
            </div>
            <p style={helperTextStyle}>만 14세 이상만 가입할 수 있습니다.</p>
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
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호를 입력하세요"
                required
                minLength={10}
                style={getInputStyle()}
                onFocus={(e) => {
                  e.target.style.borderColor = COLORS.primary;
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = COLORS.border;
                }}
              />
            </div>
            <p style={helperTextStyle}>
              영문, 숫자, 특수문자를 모두 포함하고 공백 없이 10자 이상으로 입력해주세요.
            </p>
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
                onChange={(e) => setPasswordConfirm(e.target.value)}
                placeholder="비밀번호를 다시 입력하세요"
                required
                minLength={10}
                style={getInputStyle()}
                onFocus={(e) => {
                  e.target.style.borderColor = COLORS.primary;
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = COLORS.border;
                }}
              />
            </div>
          </div>

          {errorMessage ? (
            <div
              style={{
                marginBottom: '16px',
                padding: '12px 14px',
                borderRadius: '8px',
                backgroundColor: COLORS.errorBg,
                color: COLORS.error,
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
                marginBottom: '16px',
                padding: '12px 14px',
                borderRadius: '8px',
                backgroundColor: COLORS.successBg,
                color: COLORS.success,
                fontSize: '13px',
                lineHeight: '1.5',
              }}
            >
              {statusMessage}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              width: '100%',
              padding: '14px',
              backgroundColor: COLORS.primary,
              border: 'none',
              borderRadius: '8px',
              color: '#FFFFFF',
              fontSize: '16px',
              fontWeight: '600',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.2s',
              opacity: isSubmitting ? 0.7 : 1,
            }}
            onMouseEnter={(e) => {
              if (!isSubmitting) {
                e.currentTarget.style.backgroundColor = COLORS.primaryDark;
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = COLORS.primary;
            }}
          >
            {isSubmitting ? '가입 중...' : '회원가입'}
          </button>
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
          <span style={{ fontSize: '14px', color: '#666666' }}>이미 계정이 있으신가요? </span>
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
