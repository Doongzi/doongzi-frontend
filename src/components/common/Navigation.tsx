import { useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { authAPI } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { isProfileRoute, routes } from '../../routes/paths';

export default function Navigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const COLORS = {
    bgTranslucent: 'rgba(242, 229, 213, 0.3)',
    primary: '#A68263',
    primaryDark: '#8C6F5D',
    textMain: '#402211',
    textSub: '#857162',
    border: 'rgba(166, 130, 99, 0.2)',
    activeBg: 'rgba(166, 130, 99, 0.1)',
    white: '#FFFFFF',
  };

  const isActivePath = (path: string) => {
    if (path === routes.profile) {
      return isProfileRoute(location.pathname);
    }

    return location.pathname === path;
  };

  const getLinkStyle = (path: string) => ({
    background: 'none',
    border: 'none',
    color: isActivePath(path) ? COLORS.textMain : COLORS.textSub,
    fontSize: '15px',
    cursor: 'pointer',
    padding: '8px 12px',
    fontWeight: isActivePath(path) ? '700' : '500',
    borderRadius: '12px',
    transition: 'all 0.2s ease',
    backgroundColor: isActivePath(path) ? COLORS.activeBg : 'transparent',
  });

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);

    try {
      await authAPI.logout();
    } catch (error) {
      console.error('Failed to logout from backend:', error);
    } finally {
      logout();
      navigate(routes.home, { replace: true });
      setIsLoggingOut(false);
    }
  };

  return (
    <nav
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backgroundColor: COLORS.bgTranslucent,
        backdropFilter: 'blur(10px)',
        borderBottom: `1px solid ${COLORS.border}`,
        padding: '16px 40px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: '0 4px 20px rgba(64, 34, 17, 0.05)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button onClick={() => navigate(routes.checklist)} style={getLinkStyle(routes.checklist)}>
          체크리스트
        </button>
        <button onClick={() => navigate(routes.profile)} style={getLinkStyle(routes.profile)}>
          마이페이지
        </button>
      </div>

      <div
        onClick={() => navigate(routes.home)}
        style={{
          position: 'absolute',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          cursor: 'pointer',
        }}
      >
        <img
          src="/logo.png"
          alt="둥지 로고"
          style={{ width: '50px', height: '50px', objectFit: 'contain' }}
        />
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
          <span style={{ fontSize: '24px', fontWeight: '800', color: COLORS.textMain, letterSpacing: '-0.5px' }}>
            둥지
          </span>
          <span style={{ fontSize: '20px', fontWeight: '500', color: COLORS.textSub }}>
            집 찾는 아기새
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {!isLoggedIn ? (
          <>
            <button
              onClick={() => navigate(routes.login)}
              style={{
                background: 'none',
                border: 'none',
                color: COLORS.textSub,
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                padding: '8px 16px',
              }}
            >
              로그인
            </button>
            <button
              onClick={() => navigate(routes.signup)}
              style={{
                backgroundColor: COLORS.primary,
                border: 'none',
                color: COLORS.white,
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                padding: '10px 24px',
                borderRadius: '20px',
                boxShadow: '0 4px 12px rgba(166, 130, 99, 0.2)',
                transition: 'transform 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.backgroundColor = COLORS.primaryDark;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.backgroundColor = COLORS.primary;
              }}
            >
              회원가입
            </button>
          </>
        ) : (
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            style={{
              backgroundColor: COLORS.activeBg,
              border: `1px solid ${COLORS.border}`,
              color: COLORS.primary,
              fontSize: '14px',
              fontWeight: '600',
              cursor: isLoggingOut ? 'not-allowed' : 'pointer',
              padding: '8px 20px',
              borderRadius: '20px',
              opacity: isLoggingOut ? 0.7 : 1,
            }}
          >
            {isLoggingOut ? '로그아웃 중...' : '로그아웃'}
          </button>
        )}
      </div>
    </nav>
  );
}
