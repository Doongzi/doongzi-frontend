import { isAxiosError } from 'axios';
import { Lock, Mail } from 'lucide-react';
import { type CSSProperties, type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../api/auth';
import InlineFeedback from '../components/common/InlineFeedback';
import { routes } from '../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_SHADOWS } from '../styles/theme';

const COLORS = WARM_THEME_COLORS;

const hasValidEmailFormat = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const hasValidPasswordFormat = (value: string) => {
  const hasAsciiLetter = /[A-Za-z]/.test(value);
  const hasDigit = /\d/.test(value);
  const hasSpecialCharacter = /[^A-Za-z0-9\s]/.test(value);
  const hasWhitespace = /\s/.test(value);
  return hasAsciiLetter && hasDigit && hasSpecialCharacter && !hasWhitespace;
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (isAxiosError(error)) {
    const msg = error.response?.data?.message;
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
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

const FieldMessage = ({ msg }: { msg: FieldMsg }) =>
  msg ? (
    <div style={{ marginTop: '8px' }}>
      <InlineFeedback kind={msg.type} message={msg.text} size="md" />
    </div>
  ) : null;

export default function PasswordResetPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');

  const [isEmailSent, setIsEmailSent] = useState(false);
  const [isTokenConfirmed, setIsTokenConfirmed] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isVerifyingToken, setIsVerifyingToken] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const [emailMsg, setEmailMsg] = useState<FieldMsg>(null);
  const [tokenMsg, setTokenMsg] = useState<FieldMsg>(null);
  const [passwordMsg, setPasswordMsg] = useState<FieldMsg>(null);
  const [passwordConfirmMsg, setPasswordConfirmMsg] = useState<FieldMsg>(null);
  const [submitMsg, setSubmitMsg] = useState<FieldMsg>(null);

  const resetStep2 = () => {
    setToken('');
    setNewPassword('');
    setPasswordConfirm('');
    setIsTokenConfirmed(false);
    setTokenMsg(null);
    setPasswordMsg(null);
    setPasswordConfirmMsg(null);
    setSubmitMsg(null);
  };

  const handleConfirmToken = async () => {
    if (!token.trim()) {
      setTokenMsg({ type: 'error', text: '이메일에서 받은 인증 토큰을 입력해 주세요.' });
      return;
    }

    setTokenMsg(null);
    setIsVerifyingToken(true);

    try {
      await authAPI.verifyPasswordResetToken({ email: email.trim(), token: token.trim() });
      setIsTokenConfirmed(true);
      setTokenMsg({ type: 'success', text: '토큰이 확인됐습니다. 새 비밀번호를 입력해 주세요.' });
    } catch (error) {
      setTokenMsg({ type: 'error', text: getErrorMessage(error, '토큰 확인에 실패했습니다.') });
    } finally {
      setIsVerifyingToken(false);
    }
  };

  const handleSendEmail = async () => {
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setEmailMsg({ type: 'error', text: '이메일 주소를 입력해 주세요.' });
      return;
    }
    if (!hasValidEmailFormat(trimmedEmail)) {
      setEmailMsg({ type: 'error', text: '이메일 주소 형식을 확인해 주세요.' });
      return;
    }

    setEmailMsg(null);
    setIsSending(true);

    try {
      const response = await authAPI.sendVerificationEmail({
        email: trimmedEmail,
        purpose: 'PASSWORD_RESET',
      });
      setIsEmailSent(true);
      resetStep2();
      setEmailMsg({
        type: 'success',
        text: `비밀번호 재설정 토큰을 이메일로 발송했습니다. ${Math.floor(response.expires_in_sec / 60)}분 내에 입력해 주세요.`,
      });
    } catch (error) {
      setIsEmailSent(false);
      setEmailMsg({ type: 'error', text: getErrorMessage(error, '이메일 발송에 실패했습니다.') });
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setTokenMsg(null);
    setPasswordMsg(null);
    setPasswordConfirmMsg(null);
    setSubmitMsg(null);

    const trimmedToken = token.trim();

    if (!trimmedToken) {
      setTokenMsg({ type: 'error', text: '이메일에서 받은 인증 토큰을 입력해 주세요.' });
      return;
    }
    if (newPassword.length < 10) {
      setPasswordMsg({ type: 'error', text: '비밀번호를 10자 이상 입력해 주세요.' });
      return;
    }
    if (!hasValidPasswordFormat(newPassword)) {
      setPasswordMsg({
        type: 'error',
        text: '비밀번호에 영문, 숫자, 특수문자를 모두 포함해 주세요. 공백은 사용할 수 없어요.',
      });
      return;
    }
    if (newPassword !== passwordConfirm) {
      setPasswordConfirmMsg({
        type: 'error',
        text: '입력한 비밀번호가 서로 달라요. 다시 확인해 주세요.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await authAPI.resetPassword({
        email: email.trim(),
        token: trimmedToken,
        new_password: newPassword,
      });
      setIsDone(true);
    } catch (error) {
      setSubmitMsg({
        type: 'error',
        text: getErrorMessage(error, '비밀번호 재설정에 실패했습니다.'),
      });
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
          style={{ width: '56px', height: '56px', objectFit: 'contain' }}
        />
        <span style={{ fontSize: '28px', fontWeight: '700', color: COLORS.textMain }}>둥지</span>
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
          비밀번호 찾기
        </h2>
        <p
          style={{
            fontSize: '14px',
            color: COLORS.textSub,
            marginBottom: '32px',
            textAlign: 'center',
          }}
        >
          가입한 이메일로 비밀번호 재설정 토큰을 보내드립니다.
        </p>

        {isDone ? (
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <div
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                backgroundColor: COLORS.successBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
              }}
            >
              <svg
                width="36"
                height="36"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#22c55e"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h3
              style={{
                fontSize: '20px',
                fontWeight: '700',
                color: COLORS.textMain,
                marginBottom: '8px',
              }}
            >
              비밀번호 변경 완료
            </h3>
            <p
              style={{
                fontSize: '14px',
                color: COLORS.textSub,
                marginBottom: '32px',
                lineHeight: '1.6',
              }}
            >
              비밀번호가 성공적으로 변경됐습니다.
              <br />
              새 비밀번호로 로그인해 주세요.
            </p>
            <button
              onClick={() => navigate(routes.login)}
              style={{
                width: '100%',
                padding: '14px',
                backgroundColor: COLORS.primary,
                border: 'none',
                borderRadius: '8px',
                color: COLORS.white,
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'background-color 0.2s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = COLORS.primaryDark; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = COLORS.primary; }}
            >
              로그인하러 가기
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            {/* Step 1: 이메일 입력 및 인증 요청 */}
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
                    style={{ position: 'absolute', left: '14px', color: COLORS.placeholder }}
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setEmailMsg(null);
                      setIsEmailSent(false);
                      resetStep2();
                    }}
                    placeholder="가입한 이메일을 입력해 주세요"
                    style={getInputStyle('44px', emailMsg?.type === 'error')}
                    onFocus={(e) => {
                      e.target.style.borderColor =
                        emailMsg?.type === 'error' ? COLORS.error : COLORS.primary;
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor =
                        emailMsg?.type === 'error' ? COLORS.error : COLORS.border;
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSendEmail}
                  disabled={isSending}
                  style={getSecondaryButtonStyle(isSending)}
                >
                  {isSending ? '전송 중...' : isEmailSent ? '재전송' : '인증 요청'}
                </button>
              </div>
              <FieldMessage msg={emailMsg} />
            </div>

            {/* Step 2: 토큰 확인 (이메일 발송 성공 후 활성화) */}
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
                인증 토큰
              </label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'stretch' }}>
                <input
                  type="text"
                  value={token}
                  onChange={(e) => {
                    setToken(e.target.value);
                    setTokenMsg(null);
                    setIsTokenConfirmed(false);
                    setPasswordMsg(null);
                    setPasswordConfirmMsg(null);
                    setSubmitMsg(null);
                  }}
                  placeholder="이메일에서 받은 토큰을 붙여넣어 주세요"
                  disabled={!isEmailSent || isTokenConfirmed}
                  style={{
                    ...getInputStyle('12px', tokenMsg?.type === 'error'),
                    opacity: isEmailSent ? 1 : 0.5,
                    flex: 1,
                  }}
                />
                <button
                  type="button"
                  onClick={handleConfirmToken}
                  disabled={!isEmailSent || isTokenConfirmed || isVerifyingToken}
                  style={getSecondaryButtonStyle(!isEmailSent || isTokenConfirmed || isVerifyingToken)}
                >
                  {isTokenConfirmed ? '확인 완료' : isVerifyingToken ? '확인 중...' : '확인'}
                </button>
              </div>
              <FieldMessage msg={tokenMsg} />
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
                새 비밀번호
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Lock
                  size={18}
                  style={{ position: 'absolute', left: '14px', color: COLORS.placeholder }}
                />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPasswordMsg(null);
                    setPasswordConfirmMsg(null);
                  }}
                  placeholder="새 비밀번호를 입력해 주세요"
                  disabled={!isTokenConfirmed}
                  style={{
                    ...getInputStyle('44px', passwordMsg?.type === 'error'),
                    opacity: isTokenConfirmed ? 1 : 0.5,
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor =
                      passwordMsg?.type === 'error' ? COLORS.error : COLORS.primary;
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor =
                      passwordMsg?.type === 'error' ? COLORS.error : COLORS.border;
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

            <div style={{ marginBottom: '28px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: COLORS.textMain,
                  marginBottom: '8px',
                }}
              >
                새 비밀번호 확인
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Lock
                  size={18}
                  style={{ position: 'absolute', left: '14px', color: COLORS.placeholder }}
                />
                <input
                  type="password"
                  value={passwordConfirm}
                  onChange={(e) => {
                    setPasswordConfirm(e.target.value);
                    setPasswordConfirmMsg(null);
                  }}
                  placeholder="새 비밀번호를 한 번 더 입력해 주세요"
                  disabled={!isTokenConfirmed}
                  style={{
                    ...getInputStyle('44px', passwordConfirmMsg?.type === 'error'),
                    opacity: isTokenConfirmed ? 1 : 0.5,
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor =
                      passwordConfirmMsg?.type === 'error' ? COLORS.error : COLORS.primary;
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor =
                      passwordConfirmMsg?.type === 'error' ? COLORS.error : COLORS.border;
                  }}
                />
              </div>
              <FieldMessage msg={passwordConfirmMsg} />
            </div>

            {submitMsg ? (
              <div style={{ marginBottom: '16px' }}>
                <InlineFeedback kind={submitMsg.type} message={submitMsg.text} size="md" />
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting || !isTokenConfirmed}
              style={{
                width: '100%',
                padding: '14px',
                backgroundColor: COLORS.primary,
                border: 'none',
                borderRadius: '8px',
                color: COLORS.white,
                fontSize: '16px',
                fontWeight: '600',
                cursor: isSubmitting || !isTokenConfirmed ? 'not-allowed' : 'pointer',
                transition: 'background-color 0.2s',
                opacity: isSubmitting || !isTokenConfirmed ? 0.7 : 1,
              }}
              onMouseEnter={(e) => {
                if (!isSubmitting && isTokenConfirmed) {
                  e.currentTarget.style.backgroundColor = COLORS.primaryDark;
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = COLORS.primary;
              }}
            >
              {isSubmitting ? '재설정 중...' : '비밀번호 재설정'}
            </button>
          </form>
        )}

        {!isDone && (
          <div style={{ textAlign: 'center', marginTop: '24px' }}>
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
              로그인으로 돌아가기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
