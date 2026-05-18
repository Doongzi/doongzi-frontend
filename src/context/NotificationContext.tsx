import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import { notificationAPI } from '../api/notification';
import { connectSSE, disconnectSSE } from '../api/sse';
import type { NotificationData } from '../types';

interface NotificationContextType {
  unreadCount: number;
  notifications: NotificationData[];
  recentNotification: NotificationData | null;
  isLoading: boolean;
  fetchNotifications: (page?: number) => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  clearRecentNotification: () => void;
  total: number;
  page: number;
}

interface NotificationState {
  notifications: NotificationData[];
  recentNotification: NotificationData | null;
  unreadCount: number;
  total: number;
  page: number;
  isLoading: boolean;
}

type NotificationAction =
  | { type: 'FETCH_START' }
  | { type: 'FETCH_SUCCESS'; notifications: NotificationData[]; total: number; page: number }
  | { type: 'SET_UNREAD_COUNT'; count: number }
  | { type: 'MARK_READ'; id: string }
  | { type: 'DELETE'; id: string }
  | { type: 'SSE_MESSAGE'; notification: NotificationData }
  | { type: 'CLEAR_RECENT_NOTIFICATION' }
  | { type: 'RESET' }
  | { type: 'FETCH_ERROR' };

const initialState: NotificationState = {
  notifications: [],
  recentNotification: null,
  unreadCount: 0,
  total: 0,
  page: 1,
  isLoading: false,
};

function notificationReducer(state: NotificationState, action: NotificationAction): NotificationState {
  switch (action.type) {
    case 'FETCH_START':
      return { ...state, isLoading: true };

    case 'FETCH_SUCCESS':
      return {
        ...state,
        notifications: action.notifications,
        total: action.total,
        page: action.page,
        isLoading: false,
      };

    case 'SET_UNREAD_COUNT':
      return { ...state, unreadCount: action.count };

    case 'MARK_READ': {
      const target = state.notifications.find((n) => n.id === action.id);
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.id === action.id ? { ...n, is_read: true } : n,
        ),
        unreadCount: target && !target.is_read
          ? Math.max(0, state.unreadCount - 1)
          : state.unreadCount,
      };
    }

    case 'DELETE': {
      const target = state.notifications.find((n) => n.id === action.id);
      return {
        ...state,
        notifications: state.notifications.filter((n) => n.id !== action.id),
        unreadCount: target && !target.is_read
          ? Math.max(0, state.unreadCount - 1)
          : state.unreadCount,
        total: Math.max(0, state.total - 1),
      };
    }

    case 'SSE_MESSAGE': {
      if (state.notifications.some((n) => n.id === action.notification.id)) {
        return state;
      }
      return {
        ...state,
        notifications: [action.notification, ...state.notifications],
        recentNotification: action.notification,
        unreadCount: action.notification.is_read
          ? state.unreadCount
          : state.unreadCount + 1,
        total: state.total + 1,
      };
    }

    case 'CLEAR_RECENT_NOTIFICATION':
      return { ...state, recentNotification: null };

    case 'FETCH_ERROR':
      return { ...state, isLoading: false };

    case 'RESET':
      return initialState;
  }
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { isLoggedIn } = useAuth();
  const [state, dispatch] = useReducer(notificationReducer, initialState);
  const mountedRef = useRef(true);

  // 알림 목록 조회
  const fetchNotifications = useCallback(async (requestPage = 1) => {
    dispatch({ type: 'FETCH_START' });
    try {
      const data = await notificationAPI.getNotifications(requestPage);
      if (mountedRef.current) {
        dispatch({
          type: 'FETCH_SUCCESS',
          notifications: data.notifications,
          total: data.total,
          page: data.page,
        });
      }
    } catch {
      // 조회 실패 시 로딩만 해제
      if (mountedRef.current) {
        dispatch({ type: 'FETCH_ERROR' });
      }
    }
  }, []);

  // 미확인 수 조회
  const fetchUnreadCount = useCallback(async () => {
    try {
      const count = await notificationAPI.getUnreadCount();
      if (mountedRef.current) dispatch({ type: 'SET_UNREAD_COUNT', count });
    } catch {
      // 조회 실패 무시
    }
  }, []);

  // 읽음 처리
  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      await notificationAPI.markAsRead(notificationId);
      dispatch({ type: 'MARK_READ', id: notificationId });
    } catch {
      // 실패 무시
    }
  }, []);

  // 삭제
  const deleteNotification = useCallback(async (notificationId: string) => {
    try {
      await notificationAPI.deleteNotification(notificationId);
      dispatch({ type: 'DELETE', id: notificationId });
    } catch {
      // 실패 무시
    }
  }, []);

  // SSE 메시지 수신 핸들러
  const handleSSEMessage = useCallback((notification: NotificationData) => {
    dispatch({ type: 'SSE_MESSAGE', notification });
  }, []);

  const clearRecentNotification = useCallback(() => {
    dispatch({ type: 'CLEAR_RECENT_NOTIFICATION' });
  }, []);

  // 로그인 상태에 따라 SSE 연결/해제 + 초기 데이터 로드
  useEffect(() => {
    mountedRef.current = true;

    if (isLoggedIn) {
      fetchUnreadCount();
      connectSSE(handleSSEMessage, fetchUnreadCount);
    } else {
      disconnectSSE();
      dispatch({ type: 'RESET' });
    }

    return () => {
      mountedRef.current = false;
      disconnectSSE();
    };
  }, [isLoggedIn, fetchUnreadCount, handleSSEMessage]);

  return (
    <NotificationContext.Provider
      value={{
        unreadCount: state.unreadCount,
        notifications: state.notifications,
        recentNotification: state.recentNotification,
        isLoading: state.isLoading,
        fetchNotifications,
        markAsRead,
        deleteNotification,
        clearRecentNotification,
        total: state.total,
        page: state.page,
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
