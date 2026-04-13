import { env } from '../config/env';
import { notificationAPI } from './notification';
import type { NotificationData } from '../types';

type SSEMessageHandler = (notification: NotificationData) => void;

let eventSource: EventSource | null = null;
let ticketRefreshTimer: ReturnType<typeof setTimeout> | null = null;

const TICKET_REFRESH_INTERVAL_MS = 25_000; // 30초 TTL - 5초 여유

/**
 * SSE 스트림에 연결합니다.
 * stream-ticket을 발급받고 EventSource로 연결한 뒤,
 * TTL 만료 전에 새 ticket을 발급받아 재연결합니다.
 */
export function connectSSE(onMessage: SSEMessageHandler, onReconnect?: () => void): void {
  disconnectSSE();
  _connect(onMessage, onReconnect, false);
}

export function disconnectSSE(): void {
  if (ticketRefreshTimer !== null) {
    clearTimeout(ticketRefreshTimer);
    ticketRefreshTimer = null;
  }
  if (eventSource !== null) {
    eventSource.close();
    eventSource = null;
  }
}

async function _connect(onMessage: SSEMessageHandler, onReconnect?: () => void, isReconnect = false): Promise<void> {
  let ticket: string;
  try {
    ticket = await notificationAPI.issueStreamTicket();
  } catch {
    // ticket 발급 실패 시 재시도
    ticketRefreshTimer = setTimeout(() => _connect(onMessage, onReconnect, true), 5000);
    return;
  }

  const url = `${env.apiBaseUrl}/notifications/stream?ticket=${encodeURIComponent(ticket)}`;
  const es = new EventSource(url);
  eventSource = es;

  if (isReconnect) {
    es.onopen = () => {
      onReconnect?.();
      es.onopen = null;
    };
  }

  es.onmessage = (event) => {
    try {
      const data: NotificationData = JSON.parse(event.data);
      onMessage(data);
    } catch {
      // 파싱 실패 (ping 등) 무시
    }
  };

  es.onerror = () => {
    // EventSource는 자동 재연결하지만, ticket 만료 시 401로 끊김
    // 이 경우 새 ticket으로 재연결
    if (ticketRefreshTimer !== null) {
      clearTimeout(ticketRefreshTimer);
      ticketRefreshTimer = null;
    }
    es.close();
    eventSource = null;
    ticketRefreshTimer = setTimeout(() => _connect(onMessage, onReconnect, true), 3000);
  };

  // TTL 만료 전에 새 ticket으로 재연결 (정상 갱신이므로 isReconnect=false)
  ticketRefreshTimer = setTimeout(() => {
    es.close();
    eventSource = null;
    _connect(onMessage, onReconnect, false);
  }, TICKET_REFRESH_INTERVAL_MS);
}