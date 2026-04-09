import { ChevronDown, Home, LogOut, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../../api/auth';
import { usersAPI } from '../../api/users';
import { useAuth } from '../../context/AuthContext';
import { routes } from '../../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_SHADOWS } from '../../styles/theme';
import type { UserProfile } from '../../types/profile';

const COLORS = WARM_THEME_COLORS;

type ProfileDropdownProps = {
  onOpenProfileEdit: () => void;
  refetchKey?: number;
};

export default function ProfileDropdown({ onOpenProfileEdit, refetchKey = 0 }: ProfileDropdownProps) {
  const navigate = useNavigate();
  const { isLoggedIn, logout } = useAuth();
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (!isLoggedIn) return;
    let cancelled = false;
    usersAPI.getMe().then((data) => { if (!cancelled) setUser(data); }).catch(() => {});
    return () => { cancelled = true; };
  }, [isLoggedIn, refetchKey]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await authAPI.logout();
    } catch {
      // 실패해도 로그아웃 처리
    } finally {
      logout();
      navigate(routes.home, { replace: true });
      setIsLoggingOut(false);
    }
  };

  const menuItemStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    width: '100%',
    padding: '10px 16px',
    border: 'none',
    background: 'transparent',
    color: COLORS.textMain,
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
    textAlign: 'left',
  };

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        onClick={() => setIsOpen((p) => !p)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          border: `1px solid ${COLORS.borderTranslucent}`,
          backgroundColor: isOpen ? COLORS.activeBg : 'transparent',
          borderRadius: '20px',
          padding: '6px 14px 6px 8px',
          cursor: 'pointer',
          transition: 'background-color 0.2s',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = COLORS.activeBg; }}
        onMouseLeave={(e) => { if (!isOpen) e.currentTarget.style.backgroundColor = 'transparent'; }}
      >
        {/* 아바타 */}
        <div
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            backgroundColor: COLORS.mutedBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {user?.profile_url ? (
            <img src={user.profile_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <User size={14} color={COLORS.primary} />
          )}
        </div>
        <span style={{ fontSize: '14px', fontWeight: 600, color: COLORS.textMain, maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {user?.nickname || '사용자'}
        </span>
        <ChevronDown size={14} color={COLORS.textSub} style={{ transition: 'transform 0.2s', transform: isOpen ? 'rotate(180deg)' : 'none' }} />
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            right: 0,
            marginTop: '8px',
            width: '220px',
            backgroundColor: COLORS.card,
            border: `1px solid ${COLORS.borderTranslucent}`,
            borderRadius: '12px',
            boxShadow: WARM_THEME_SHADOWS.floating,
            zIndex: 200,
            overflow: 'hidden',
          }}
        >
          {/* 상단: 닉네임 + 이메일 */}
          <div style={{ padding: '14px 16px', borderBottom: `1px solid ${COLORS.borderTranslucent}` }}>
            <div style={{ fontSize: '14px', fontWeight: 700, color: COLORS.textMain }}>{user?.nickname || '사용자'}</div>
            {user?.email && (
              <div style={{ fontSize: '12px', color: COLORS.textSub, marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</div>
            )}
          </div>

          <button
            onClick={() => { setIsOpen(false); navigate(routes.nests); }}
            style={menuItemStyle}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = COLORS.activeBg; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
          >
            <Home size={16} color={COLORS.textSub} />
            내 둥지
          </button>

          <button
            onClick={() => { setIsOpen(false); onOpenProfileEdit(); }}
            style={menuItemStyle}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = COLORS.activeBg; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
          >
            <User size={16} color={COLORS.textSub} />
            프로필 수정
          </button>

          <div style={{ borderTop: `1px solid ${COLORS.borderTranslucent}` }} />

          <button
            onClick={() => { setIsOpen(false); void handleLogout(); }}
            disabled={isLoggingOut}
            style={{ ...menuItemStyle, color: COLORS.error, opacity: isLoggingOut ? 0.7 : 1 }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = COLORS.activeBg; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
          >
            <LogOut size={16} color={COLORS.error} />
            {isLoggingOut ? '로그아웃 중...' : '로그아웃'}
          </button>
        </div>
      )}
    </div>
  );
}
