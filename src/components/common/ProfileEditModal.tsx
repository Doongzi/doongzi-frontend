import axios from 'axios';
import { Camera, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usersAPI } from '../../api/users';
import { useAuth } from '../../context/AuthContext';
import { WARM_THEME_COLORS, WARM_THEME_RADII } from '../../styles/theme';
import type { UserProfile } from '../../types/profile';

const COLORS = WARM_THEME_COLORS;
const RADII = WARM_THEME_RADII;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

type ProfileEditModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onProfileUpdated?: () => void;
};

const formatError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const msg = error.response?.data?.message;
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (!isOpen || !isLoggedIn) return;
    let cancelled = false;
    setErrorMessage('');
    setSuccessMessage('');
    setCurrentPassword('');
    setNewPassword('');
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
    if (!nickname.trim()) { setErrorMessage('닉네임을 입력해 주세요.'); return; }
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await usersAPI.updateNickname(nickname.trim());
      setSuccessMessage('닉네임을 변경했어요.');
      onProfileUpdated?.();
    } catch (err) {
      setErrorMessage(formatError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordUpdate = async () => {
    if (!currentPassword.trim() || !newPassword.trim()) {
      setErrorMessage('현재 비밀번호와 새 비밀번호를 모두 입력해 주세요.');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await usersAPI.updatePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setSuccessMessage('비밀번호를 변경했어요.');
    } catch (err) {
      setErrorMessage(formatError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageDelete = async () => {
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await usersAPI.deleteProfileImage();
      setUser((prev) => prev ? { ...prev, profile_url: null } : prev);
      setSuccessMessage('기본 프로필 사진으로 변경했어요.');
      onProfileUpdated?.();
    } catch (err) {
      setErrorMessage(formatError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageUpload = async (file: File) => {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setErrorMessage('JPG, PNG, WebP 형식의 이미지만 업로드할 수 있습니다.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setErrorMessage('이미지 크기는 5MB를 초과할 수 없습니다.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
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
      setSuccessMessage('프로필 사진을 변경했어요.');
      onProfileUpdated?.();
    } catch (err) {
      setErrorMessage(formatError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWithdraw = async () => {
    if (!window.confirm('정말 탈퇴하시겠어요? 모든 데이터가 삭제되며 복구할 수 없습니다.')) return;
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await usersAPI.withdraw();
      logout();
      onClose();
    } catch (err) {
      setErrorMessage(formatError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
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
        <div style={{ ...sectionStyle, display: 'flex', alignItems: 'center', gap: '16px' }}>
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
                onClick={() => void handleImageDelete()}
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

        {/* 닉네임 */}
        <div style={sectionStyle}>
          <label style={labelStyle}>닉네임</label>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              style={{ ...inputStyle, flex: 1 }}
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
        </div>

        {/* 비밀번호 (LOCAL만) */}
        {isLocal && (
          <div style={sectionStyle}>
            <label style={labelStyle}>비밀번호 변경</label>
            <div style={{ display: 'grid', gap: '10px' }}>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="현재 비밀번호"
                style={inputStyle}
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="새 비밀번호 (영문/숫자/특수문자 혼합 10자 이상)"
                style={inputStyle}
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
                  justifySelf: 'start',
                }}
              >
                비밀번호 변경
              </button>
            </div>
          </div>
        )}

        {/* 피드백 */}
        {errorMessage && (
          <div style={{ marginTop: '16px', padding: '12px 16px', borderRadius: RADII.md, backgroundColor: COLORS.errorBg, color: COLORS.errorText, fontSize: '13px' }}>{errorMessage}</div>
        )}
        {successMessage && (
          <div style={{ marginTop: '16px', padding: '12px 16px', borderRadius: RADII.md, backgroundColor: COLORS.successBg, color: COLORS.successText, fontSize: '13px' }}>{successMessage}</div>
        )}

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
          </div>
        )}
      </div>
    </div>
  );
}
