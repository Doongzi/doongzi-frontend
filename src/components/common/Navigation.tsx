import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Home, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { routes } from '../../routes/paths';
import { WARM_THEME_COLORS, WARM_THEME_SHADOWS } from '../../styles/theme';
import type { NotificationData } from '../../types';
import { getNotificationTargetPath } from '../../utils/notificationNavigation';
import { getNotificationChips, type NotificationChipTone } from '../../utils/notificationPresentation';
import ProfileDropdown from './ProfileDropdown';
import ProfileEditModal from './ProfileEditModal';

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

const NOTIFICATION_CHIP_STYLES: Record<NotificationChipTone, {
  color: string;
  backgroundColor: string;
  borderColor: string;
}> = {
  neutral: {
    color: COLORS.textSub,
    backgroundColor: COLORS.cardSoft,
    borderColor: COLORS.borderTranslucent,
  },
  info: {
    color: COLORS.info,
    backgroundColor: COLORS.infoBg,
    borderColor: COLORS.info,
  },
  success: {
    color: COLORS.successText,
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.success,
  },
  error: {
    color: COLORS.errorText,
    backgroundColor: COLORS.errorBg,
    borderColor: COLORS.error,
  },
};

function NotificationChips({ notification }: { notification: NotificationData }) {
  const chips = getNotificationChips(notification);
  if (chips.length === 0) return null;

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '6px',
        marginTop: '8px',
      }}
    >
      {chips.map((chip) => {
        const toneStyle = NOTIFICATION_CHIP_STYLES[chip.tone];
        return (
          <span
            key={`${chip.tone}-${chip.label}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              minHeight: '22px',
              padding: '3px 8px',
              borderRadius: '999px',
              border: `1px solid ${toneStyle.borderColor}`,
              backgroundColor: toneStyle.backgroundColor,
              color: toneStyle.color,
              fontSize: '12px',
              fontWeight: 700,
              lineHeight: 1.2,
            }}
          >
            {chip.label}
          </span>
        );
      })}
    </div>
  );
}

type NavigationProps = {
  nestName?: string;
  onNestNameClick?: () => void;
};

export default function Navigation({ nestName, onNestNameClick }: NavigationProps = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedNotificationId, setHighlightedNotificationId] = useState<string | null>(null);
  const [previewNotification, setPreviewNotification] = useState<NotificationData | null>(null);
  const [isProfileEditOpen, setIsProfileEditOpen] = useState(false);
  const [profileRefetchKey, setProfileRefetchKey] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    unreadCount,
    notifications,
    recentNotification,
    fetchNotifications,
    markAsRead,
    deleteNotification,
    clearRecentNotification,
  } = useNotification();

  const handleBellClick = () => {
    if (!isDropdownOpen) {
      fetchNotifications();
      setPreviewNotification(null);
    }
    setIsDropdownOpen((prev) => !prev);
  };

  const handleNotificationClick = (n: NotificationData) => {
    if (!n.is_read) {
      markAsRead(n.id);
    }
    setIsDropdownOpen(false);
    const targetPath = getNotificationTargetPath(n);
    if (targetPath) {
      navigate(targetPath);
    }
  };

  useEffect(() => {
    if (!recentNotification) return;

    setHighlightedNotificationId(recentNotification.id);
    if (!isDropdownOpen) {
      setPreviewNotification(recentNotification);
    }
    clearRecentNotification();

    const highlightTimer = window.setTimeout(() => setHighlightedNotificationId(null), 2200);

    return () => {
      window.clearTimeout(highlightTimer);
    };
  }, [clearRecentNotification, isDropdownOpen, recentNotification]);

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

  return (
    <>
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
        {/* 좌측: 체크리스트 페이지일 때 둥지 이름 표시 */}
        <div style={{ minWidth: '120px' }}>
          {isLoggedIn && nestName && onNestNameClick && (
            <button
              onClick={onNestNameClick}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'none',
                border: 'none',
                padding: '4px 10px',
                borderRadius: '8px',
                cursor: 'pointer',
                color: COLORS.primary,
                fontSize: '15px',
                fontWeight: 700,
                transition: 'background-color 0.15s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = COLORS.activeBg; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
            >
              <Home size={16} color={COLORS.primary} />
              <span
                style={{
                  maxWidth: '160px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {nestName}
              </span>
            </button>
          )}
        </div>

        {/* 중앙: 로고 */}
        <div
          onClick={() => {
            const target = isLoggedIn ? routes.nests : routes.home;
            if (location.pathname === target) {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
              navigate(target);
            }
          }}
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

        {/* 우측 */}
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

                {previewNotification && !isDropdownOpen && (
                  <button
                    className="notification-toast"
                    onClick={() => {
                      handleNotificationClick(previewNotification);
                      setPreviewNotification(null);
                    }}
                    style={{
                      position: 'absolute',
                      top: '100%',
                      right: 0,
                      width: '360px',
                      maxWidth: 'calc(100vw - 32px)',
                      marginTop: '10px',
                      padding: '16px 18px',
                      border: `1px solid ${COLORS.borderTranslucent}`,
                      borderRadius: '12px',
                      backgroundColor: COLORS.white,
                      boxShadow: WARM_THEME_SHADOWS.floating,
                      textAlign: 'left',
                      zIndex: 210,
                    }}
                  >
                    <span
                      style={{
                        display: 'block',
                        color: COLORS.textMain,
                        fontSize: '16px',
                        fontWeight: 800,
                        lineHeight: 1.35,
                        marginBottom: '6px',
                      }}
                    >
                      {previewNotification.title}
                    </span>
                    <span
                      style={{
                        display: 'block',
                        color: COLORS.textSub,
                        fontSize: '15px',
                        lineHeight: 1.45,
                      }}
                    >
                      {previewNotification.message}
                    </span>
                    <NotificationChips notification={previewNotification} />
                  </button>
                )}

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
                          className={
                            highlightedNotificationId === n.id
                              ? 'notification-list-item is-new'
                              : 'notification-list-item'
                          }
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
                                  fontSize: '15px',
                                  fontWeight: n.is_read ? '500' : '700',
                                  color: COLORS.textMain,
                                  marginBottom: '4px',
                                }}
                              >
                                {n.title}
                              </div>
                              <div
                                style={{
                                  fontSize: '14px',
                                  color: COLORS.textSub,
                                  lineHeight: '1.4',
                                }}
                              >
                                {n.message}
                              </div>
                              <NotificationChips notification={n} />
                              <div
                                style={{
                                  fontSize: '13px',
                                  color: COLORS.textSub,
                                  marginTop: '4px',
                                  opacity: 0.7,
                                }}
                              >
                                {formatTimeAgo(n.created_at)}
                              </div>
                            </div>
                            <button
                              type="button"
                              aria-label="알림 삭제"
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
                              <X size={16} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* ProfileDropdown */}
              <ProfileDropdown
                onOpenProfileEdit={() => setIsProfileEditOpen(true)}
                refetchKey={profileRefetchKey}
              />
            </>
          )}
        </div>
      </nav>

      <ProfileEditModal
        isOpen={isProfileEditOpen}
        onClose={() => setIsProfileEditOpen(false)}
        onProfileUpdated={() => setProfileRefetchKey((k) => k + 1)}
      />
    </>
  );
}
