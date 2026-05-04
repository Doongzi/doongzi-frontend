import axios from 'axios';
import { Camera, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usersAPI } from '../../api/users';
import { useAuth } from '../../context/AuthContext';
import { WARM_THEME_COLORS, WARM_THEME_RADII } from '../../styles/theme';
import type { UserProfile } from '../../types/profile';
import ConfirmModal from './ConfirmModal';
import InlineFeedback from './InlineFeedback';

const COLORS = WARM_THEME_COLORS;
const RADII = WARM_THEME_RADII;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const hasValidPasswordFormat = (value: string) => {
  const hasAsciiLetter = /[A-Za-z]/.test(value);
  const hasDigit = /\d/.test(value);
  const hasSpecial = /[^A-Za-z0-9\s]/.test(value);
  const hasNoWhitespace = !/\s/.test(value);

  return hasAsciiLetter && hasDigit && hasSpecial && hasNoWhitespace;
};

type ProfileEditModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onProfileUpdated?: () => void;
};

const formatError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const responseData = error.response?.data;
    if (error.response?.status === 422) {
      const reason = responseData?.data?.[0]?.reason;
      if (typeof reason === 'string' && reason.trim()) {
        return reason.replace(/^Value error,\s*/i, '');
      }
    }
    const msg = responseData?.message;
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return '오류가 발생했습니다.';
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  minHeight: '48px',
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
  fontSize: '14px',
};

const sectionStyle: React.CSSProperties = {
  padding: '20px 0',
  borderBottom: `1px solid ${COLORS.border}`,
};

export default function ProfileEditModal({ isOpen, onClose, onProfileUpdated }: ProfileEditModalProps) {
  const { isLoggedIn, logout } = useAuth();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [nickname, setNickname] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [passwordAttempted, setPasswordAttempted] = useState(false);
  const [wrongCurrentPassword, setWrongCurrentPassword] = useState(false);

  type SectionMsg = { type: 'error' | 'success'; text: string } | null;
  const [imageMsg, setImageMsg] = useState<SectionMsg>(null);
  const [nicknameMsg, setNicknameMsg] = useState<SectionMsg>(null);
  const [passwordMsg, setPasswordMsg] = useState<SectionMsg>(null);
  const [marketingMsg, setMarketingMsg] = useState<SectionMsg>(null);
  const [withdrawMsg, setWithdrawMsg] = useState<SectionMsg>(null);

  useEffect(() => {
    if (!isOpen || !isLoggedIn) return;
    let cancelled = false;
    setImageMsg(null);
    setNicknameMsg(null);
    setPasswordMsg(null);
    setMarketingMsg(null);
    setWithdrawMsg(null);
    setPasswordAttempted(false);
    setWrongCurrentPassword(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    usersAPI.getMe().then((data) => {
      if (cancelled) return;
      setUser(data);
      setNickname(data.nickname);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [isOpen, isLoggedIn]);

  if (!isOpen) return null;

  const isLocal = user?.provider === 'LOCAL';

  const handleNicknameUpdate = async () => {
    const trimmed = nickname.trim();
    if (!trimmed) { setNicknameMsg({ type: 'error', text: '사용할 닉네임을 입력해 주세요.' }); return; }
    if (trimmed.length < 2) { setNicknameMsg({ type: 'error', text: '닉네임은 2자 이상 입력해 주세요.' }); return; }
    if (trimmed.length > 20) { setNicknameMsg({ type: 'error', text: '닉네임은 20자 이하로 입력해 주세요.' }); return; }
    setIsSubmitting(true);
    setNicknameMsg(null);
    try {
      await usersAPI.updateNickname(nickname.trim());
      setNicknameMsg({ type: 'success', text: '닉네임을 변경했어요.' });
      onProfileUpdated?.();
    } catch (err) {
      setNicknameMsg({ type: 'error', text: formatError(err) });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordUpdate = async () => {
    setPasswordAttempted(true);
    if (!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      setPasswordMsg({ type: 'error', text: '현재 비밀번호와 변경할 비밀번호를 모두 입력해 주세요.' });
      return;
    }
    if (newPassword.length < 10) {
      setPasswordMsg({ type: 'error', text: '비밀번호를 10자 이상 입력해 주세요.' });
      return;
    }
    if (!hasValidPasswordFormat(newPassword)) {
      setPasswordMsg({ type: 'error', text: '비밀번호에 영문, 숫자, 특수문자를 모두 포함해 주세요. 공백은 사용할 수 없어요.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: '입력한 비밀번호가 서로 달라요. 다시 확인해 주세요.' });
      return;
    }
    setIsSubmitting(true);
    setPasswordMsg(null);
    try {
      await usersAPI.updatePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordAttempted(false);
      setWrongCurrentPassword(false);
      setPasswordMsg({ type: 'success', text: '비밀번호를 변경했어요.' });
    } catch (err) {
      const isWrongCurrent = axios.isAxiosError(err) && err.response?.status === 401;
      setWrongCurrentPassword(isWrongCurrent);
      setPasswordMsg({ type: 'error', text: formatError(err) });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPasswordBorderColor = (field: 'current' | 'new' | 'confirm') => {
    if (field === 'current' && wrongCurrentPassword) return COLORS.error;
    if (!passwordAttempted) return COLORS.border;
    if (field === 'current' && !currentPassword.trim()) return COLORS.error;
    if (field === 'new' && !newPassword.trim()) return COLORS.error;
    if (field === 'new' && (newPassword.length < 10 || !hasValidPasswordFormat(newPassword))) return COLORS.error;
    if (field === 'confirm' && !confirmPassword.trim()) return COLORS.error;
    if ((field === 'new' || field === 'confirm') && newPassword !== confirmPassword) return COLORS.error;
    return COLORS.border;
  };

  const handleImageDelete = async () => {
    setIsSubmitting(true);
    setImageMsg(null);
    try {
      await usersAPI.deleteProfileImage();
      setUser((prev) => prev ? { ...prev, profile_url: null } : prev);
      setImageMsg({ type: 'success', text: '기본 프로필 사진으로 변경했어요.' });
      onProfileUpdated?.();
    } catch (err) {
      setImageMsg({ type: 'error', text: formatError(err) });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageUpload = async (file: File) => {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setImageMsg({ type: 'error', text: 'JPG, PNG, WebP 형식의 이미지만 업로드할 수 있습니다.' });
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setImageMsg({ type: 'error', text: '이미지 크기는 5MB를 초과할 수 없습니다.' });
      return;
    }
    setIsSubmitting(true);
    setImageMsg(null);
    try {
      const presigned = await usersAPI.getProfileImagePresignedUrl(file.type);
      const uploadResponse = await fetch(presigned.upload_url, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      if (!uploadResponse.ok) {
        throw new Error(`프로필 이미지 업로드에 실패했습니다. (HTTP ${uploadResponse.status})`);
      }
      await usersAPI.updateProfileImage(presigned.profile_url, presigned.s3_key);
      setUser((prev) => prev ? { ...prev, profile_url: presigned.profile_url } : prev);
      setImageMsg({ type: 'success', text: '프로필 사진을 변경했어요.' });
      onProfileUpdated?.();
    } catch (err) {
      setImageMsg({ type: 'error', text: formatError(err) });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarketingConsentUpdate = async (agreed: boolean) => {
    setIsSubmitting(true);
    setMarketingMsg(null);
    try {
      await usersAPI.updateMarketingConsent(agreed);
      setUser((prev) => prev ? { ...prev, marketing_agreed: agreed } : prev);
      setMarketingMsg({
        type: 'success',
        text: agreed ? '마케팅 정보 수신에 동의했어요.' : '마케팅 정보 수신 동의를 철회했어요.',
      });
    } catch (err) {
      setMarketingMsg({ type: 'error', text: formatError(err) });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWithdraw = async () => {
    if (!window.confirm('정말 탈퇴하시겠어요? 모든 데이터가 삭제되며 복구할 수 없습니다.')) return;
    setIsSubmitting(true);
    setWithdrawMsg(null);
    try {
      await usersAPI.withdraw();
      logout();
      onClose();
    } catch (err) {
      setWithdrawMsg({ type: 'error', text: formatError(err) });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderMsg = (msg: SectionMsg) => msg && (
    <div style={{ marginTop: '10px' }}>
      <InlineFeedback kind={msg.type} message={msg.text} size="md" />
    </div>
  );

  return (
    <>
    <div
      style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}
      onClick={() => { if (!isSubmitting) onClose(); }}
    >
      <div
        style={{ backgroundColor: COLORS.card, borderRadius: '24px', maxWidth: '480px', width: '100%', maxHeight: '85vh', overflow: 'auto', padding: '32px 28px', boxShadow: '0 24px 56px rgba(0,0,0,0.28)', position: 'relative' }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          disabled={isSubmitting}
          style={{ position: 'absolute', top: '16px', right: '16px', border: 'none', background: 'transparent', cursor: 'pointer', color: COLORS.textSub, padding: '4px' }}
        >
          <X size={22} />
        </button>

        <h2 style={{ margin: '0 0 24px', color: COLORS.textMain, fontSize: '22px', fontWeight: 800 }}>프로필 수정</h2>

        {/* 프로필 이미지 */}
        <div style={sectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ position: 'relative', width: '64px', height: '64px', borderRadius: '50%', backgroundColor: COLORS.mutedBg, overflow: 'hidden', flexShrink: 0 }}>
            <img
              src={user?.profile_url || '/baby.png'}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: RADII.md,
                border: `1px solid ${COLORS.border}`,
                backgroundColor: COLORS.card,
                color: COLORS.textMain,
                fontSize: '13px',
                fontWeight: 700,
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
              }}
            >
              <Camera size={14} />
              사진 변경
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                disabled={isSubmitting}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImageUpload(file);
                  e.target.value = '';
                }}
              />
            </label>
            {user?.profile_url && (
              <button
                onClick={() => setIsDeleteConfirmOpen(true)}
                disabled={isSubmitting}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: RADII.md,
                  border: `1px solid ${COLORS.border}`,
                  backgroundColor: COLORS.card,
                  color: COLORS.error,
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                }}
              >
                <Trash2 size={14} />
                사진 삭제
              </button>
            )}
          </div>
          </div>
          {renderMsg(imageMsg)}
        </div>

        {/* 닉네임 */}
        <div style={sectionStyle}>
          <label style={labelStyle}>닉네임</label>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              style={{
                ...inputStyle,
                flex: 1,
                borderColor: nicknameMsg?.type === 'error' ? COLORS.error : COLORS.border,
              }}
            />
            <button
              onClick={() => void handleNicknameUpdate()}
              disabled={isSubmitting}
              style={{
                minHeight: '48px',
                padding: '0 18px',
                borderRadius: RADII.md,
                border: 'none',
                backgroundColor: COLORS.primary,
                color: COLORS.white,
                fontSize: '14px',
                fontWeight: 700,
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              변경
            </button>
          </div>
          {renderMsg(nicknameMsg)}
        </div>

        {/* 비밀번호 (LOCAL만) */}
        {isLocal && (
          <div style={sectionStyle}>
            <label style={labelStyle}>비밀번호 변경</label>
            <div style={{ display: 'grid', gap: '10px' }}>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  setWrongCurrentPassword(false);
                  setPasswordMsg(null);
                }}
                placeholder="현재 비밀번호"
                style={{ ...inputStyle, borderColor: getPasswordBorderColor('current') }}
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setPasswordMsg(null);
                }}
                placeholder="새 비밀번호 (영문/숫자/특수문자 혼합 10자 이상)"
                style={{ ...inputStyle, borderColor: getPasswordBorderColor('new') }}
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setPasswordMsg(null);
                  }}
                  placeholder="새 비밀번호 확인"
                  style={{ ...inputStyle, flex: 1, borderColor: getPasswordBorderColor('confirm') }}
                />
                <button
                  onClick={() => void handlePasswordUpdate()}
                  disabled={isSubmitting}
                  style={{
                    minHeight: '48px',
                    padding: '0 18px',
                    borderRadius: RADII.md,
                    border: 'none',
                    backgroundColor: COLORS.primary,
                    color: COLORS.white,
                    fontSize: '14px',
                    fontWeight: 700,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  변경
                </button>
              </div>
            </div>
            {renderMsg(passwordMsg)}
          </div>
        )}

        {/* 마케팅 동의 */}
        <div style={sectionStyle}>
          <label style={labelStyle}>마케팅 정보 수신 동의 <span style={{ fontWeight: 400, color: COLORS.textSub }}>(선택)</span></label>
          <p style={{ margin: '0 0 12px', fontSize: '13px', color: COLORS.textSub, lineHeight: '1.5' }}>
            신규 기능 안내, 맞춤형 이벤트 정보를 이메일로 받아보실 수 있어요.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', color: COLORS.textMain }}>
              현재: <strong>{user?.marketing_agreed ? '동의함' : '동의 안 함'}</strong>
            </span>
            <button
              onClick={() => void handleMarketingConsentUpdate(!user?.marketing_agreed)}
              disabled={isSubmitting}
              style={{
                padding: '8px 16px',
                borderRadius: RADII.md,
                border: `1px solid ${user?.marketing_agreed ? COLORS.border : COLORS.primary}`,
                backgroundColor: user?.marketing_agreed ? 'transparent' : COLORS.primary,
                color: user?.marketing_agreed ? COLORS.textSub : COLORS.white,
                fontSize: '13px',
                fontWeight: 600,
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
              }}
            >
              {user?.marketing_agreed ? '동의 철회' : '동의하기'}
            </button>
          </div>
          {renderMsg(marketingMsg)}
        </div>

        {/* 회원탈퇴 (LOCAL만) */}
        {isLocal && (
          <div style={{ marginTop: '24px' }}>
            <button
              onClick={() => void handleWithdraw()}
              disabled={isSubmitting}
              style={{
                border: 'none',
                background: 'transparent',
                color: COLORS.error,
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                padding: 0,
                textDecoration: 'underline',
              }}
            >
              회원 탈퇴
            </button>
            {renderMsg(withdrawMsg)}
          </div>
        )}
      </div>
    </div>

    <ConfirmModal
      isOpen={isDeleteConfirmOpen}
      title="프로필 사진 삭제"
      message="프로필 사진을 삭제할까요? 기본 이미지로 변경됩니다."
      confirmLabel="삭제"
      confirmVariant="danger"
      isConfirming={isSubmitting}
      onConfirm={() => { setIsDeleteConfirmOpen(false); void handleImageDelete(); }}
      onCancel={() => setIsDeleteConfirmOpen(false)}
    />
    </>
  );
}
