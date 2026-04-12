import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import { notificationAPI } from '../api/notification';
import { connectSSE, disconnectSSE } from '../api/sse';
import type { NotificationData } from '../types';

interface NotificationContextType {
  unreadCount: number;
  notifications: NotificationData[];
  isLoading: boolean;
  fetchNotifications: (page?: number) => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  total: number;
  page: number;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { isLoggedIn } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const mountedRef = useRef(true);

  // 알림 목록 조회
  const fetchNotifications = useCallback(async (requestPage = 1) => {
    setIsLoading(true);
    try {
      const data = await notificationAPI.getNotifications(requestPage);
      if (mountedRef.current) {
        setNotifications(data.notifications);
        setTotal(data.total);
        setPage(data.page);
      }
    } catch {
      // 조회 실패 무시
    } finally {
      if (mountedRef.current) setIsLoading(false);
    }
  }, []);

  // 미확인 수 조회
  const fetchUnreadCount = useCallback(async () => {
    try {
      const count = await notificationAPI.getUnreadCount();
      if (mountedRef.current) setUnreadCount(count);
    } catch {
      // 조회 실패 무시
    }
  }, []);

  // 읽음 처리
  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      await notificationAPI.markAsRead(notificationId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // 실패 무시
    }
  }, []);

  // 삭제
  const deleteNotification = useCallback(async (notificationId: string) => {
    try {
      await notificationAPI.deleteNotification(notificationId);
      setNotifications((prev) => {
        const target = prev.find((n) => n.id === notificationId);
        if (target && !target.is_read) {
          setUnreadCount((c) => Math.max(0, c - 1));
        }
        return prev.filter((n) => n.id !== notificationId);
      });
      setTotal((prev) => Math.max(0, prev - 1));
    } catch {
      // 실패 무시
    }
  }, []);

  // SSE 메시지 수신 핸들러
  const handleSSEMessage = useCallback((notification: NotificationData) => {
    setNotifications((prev) => {
      if (prev.some((n) => n.id === notification.id)) {
        return prev;
      }
      if (!notification.is_read) {
        setUnreadCount((c) => c + 1);
      }
      setTotal((t) => t + 1);
      return [notification, ...prev];
    });
  }, []);

  // 로그인 상태에 따라 SSE 연결/해제 + 초기 데이터 로드
  useEffect(() => {
    mountedRef.current = true;

    if (isLoggedIn) {
      fetchUnreadCount();
      connectSSE(handleSSEMessage, fetchUnreadCount);
    } else {
      disconnectSSE();
      setUnreadCount(0);
      setNotifications([]);
      setTotal(0);
      setPage(1);
    }

    return () => {
      mountedRef.current = false;
      disconnectSSE();
    };
  }, [isLoggedIn, fetchUnreadCount, handleSSEMessage]);

  return (
    <NotificationContext.Provider
      value={{
        unreadCount,
        notifications,
        isLoading,
        fetchNotifications,
        markAsRead,
        deleteNotification,
        total,
        page,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
}
