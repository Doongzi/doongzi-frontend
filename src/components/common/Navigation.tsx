import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { authAPI } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { isProfileRoute, routes } from '../../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_SHADOWS } from '../../styles/theme';
import type { NotificationData } from '../../types';

const COLORS = WARM_THEME_COLORS;

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}일 전`;
  return new Date(dateStr).toLocaleDateString('ko-KR');
}

export default function Navigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { unreadCount, notifications, fetchNotifications, markAsRead, deleteNotification } =
    useNotification();

  const handleBellClick = () => {
    if (!isDropdownOpen) {
      fetchNotifications();
    }
    setIsDropdownOpen((prev) => !prev);
  };

  const handleNotificationClick = (n: NotificationData) => {
    if (!n.is_read) {
      markAsRead(n.id);
    }
    setIsDropdownOpen(false);
    if (n.reference_type === 'ISSUANCE' && n.nest_id) {
      navigate(`/checklist/${n.nest_id}`);
    }
  };

  // 드롭다운 외부 클릭 감지
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDropdownOpen]);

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
        borderBottom: `1px solid ${COLORS.borderTranslucent}`,
        padding: '16px 40px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: WARM_THEME_SHADOWS.subtle,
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
          <span
            style={{
              fontSize: '24px',
              fontWeight: '800',
              color: COLORS.textMain,
              letterSpacing: '-0.5px',
            }}
          >
            둥지
          </span>
          <span style={{ fontSize: '20px', fontWeight: '500', color: COLORS.textSub }}>
            전세 사기 예방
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
                boxShadow: WARM_THEME_SHADOWS.subtle,
                transition: 'transform 0.2s',
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.transform = 'translateY(-1px)';
                event.currentTarget.style.backgroundColor = COLORS.primaryDark;
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.transform = 'translateY(0)';
                event.currentTarget.style.backgroundColor = COLORS.primary;
              }}
            >
              회원가입
            </button>
          </>
        ) : (
          <>
            {/* 알림 벨 */}
            <div ref={dropdownRef} style={{ position: 'relative' }}>
              <button
                onClick={handleBellClick}
                style={{
                  position: 'relative',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '6px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background-color 0.2s',
                  backgroundColor: isDropdownOpen ? COLORS.activeBg : 'transparent',
                }}
                onMouseEnter={(e) => {
                  if (!isDropdownOpen) e.currentTarget.style.backgroundColor = COLORS.activeBg;
                }}
                onMouseLeave={(e) => {
                  if (!isDropdownOpen) e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <Bell size={20} color={COLORS.textSub} />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '2px',
                      right: '2px',
                      minWidth: '16px',
                      height: '16px',
                      borderRadius: '8px',
                      backgroundColor: COLORS.error,
                      color: COLORS.white,
                      fontSize: '10px',
                      fontWeight: '700',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 4px',
                    }}
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {/* 알림 드롭다운 */}
              {isDropdownOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: '8px',
                    width: '360px',
                    maxHeight: '420px',
                    overflowY: 'auto',
                    backgroundColor: COLORS.white,
                    border: `1px solid ${COLORS.borderTranslucent}`,
                    borderRadius: '12px',
                    boxShadow: WARM_THEME_SHADOWS.subtle,
                    zIndex: 200,
                  }}
                >
                  <div
                    style={{
                      padding: '14px 16px',
                      borderBottom: `1px solid ${COLORS.borderTranslucent}`,
                      fontWeight: '700',
                      fontSize: '15px',
                      color: COLORS.textMain,
                    }}
                  >
                    알림
                  </div>

                  {notifications.length === 0 ? (
                    <div
                      style={{
                        padding: '32px 16px',
                        textAlign: 'center',
                        color: COLORS.textSub,
                        fontSize: '14px',
                      }}
                    >
                      알림이 없습니다.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => handleNotificationClick(n)}
                        style={{
                          padding: '12px 16px',
                          borderBottom: `1px solid ${COLORS.borderTranslucent}`,
                          cursor: 'pointer',
                          backgroundColor: n.is_read ? 'transparent' : COLORS.activeBg,
                          transition: 'background-color 0.15s',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = COLORS.activeBg;
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = n.is_read
                            ? 'transparent'
                            : COLORS.activeBg;
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <div
                              style={{
                                fontSize: '13px',
                                fontWeight: n.is_read ? '500' : '700',
                                color: COLORS.textMain,
                                marginBottom: '4px',
                              }}
                            >
                              {n.title}
                            </div>
                            <div
                              style={{
                                fontSize: '12px',
                                color: COLORS.textSub,
                                lineHeight: '1.4',
                              }}
                            >
                              {n.message}
                            </div>
                            <div
                              style={{
                                fontSize: '11px',
                                color: COLORS.textSub,
                                marginTop: '4px',
                                opacity: 0.7,
                              }}
                            >
                              {formatTimeAgo(n.created_at)}
                            </div>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteNotification(n.id);
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: COLORS.textSub,
                              cursor: 'pointer',
                              fontSize: '16px',
                              padding: '0 0 0 8px',
                              opacity: 0.5,
                            }}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              style={{
                backgroundColor: COLORS.activeBg,
                border: `1px solid ${COLORS.borderTranslucent}`,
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
          </>
        )}
      </div>
    </nav>
  );
}
