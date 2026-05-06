import { env } from '../config/env';
import { notificationAPI } from './notification';
import type { NotificationData } from '../types';

type SSEMessageHandler = (notification: NotificationData) => void;

let eventSource: EventSource | null = null;
let ticketRefreshTimer: ReturnType<typeof setTimeout> | null = null;
let connectionVersion = 0;

const TICKET_REFRESH_INTERVAL_MS = 25_000;

const isCurrentConnection = (version: number) => version === connectionVersion;

const clearTicketRefreshTimer = () => {
  if (ticketRefreshTimer !== null) {
    clearTimeout(ticketRefreshTimer);
    ticketRefreshTimer = null;
  }
};

const closeEventSource = () => {
  if (eventSource !== null) {
    eventSource.close();
    eventSource = null;
  }
};

export function connectSSE(onMessage: SSEMessageHandler, onReconnect?: () => void): void {
  disconnectSSE();
  const version = ++connectionVersion;
  void _connect(version, onMessage, onReconnect, false);
}

export function disconnectSSE(): void {
  connectionVersion += 1;
  clearTicketRefreshTimer();
  closeEventSource();
}

async function _connect(
  version: number,
  onMessage: SSEMessageHandler,
  onReconnect?: () => void,
  isReconnect = false,
): Promise<void> {
  let ticket: string;
  try {
    ticket = await notificationAPI.issueStreamTicket();
  } catch {
    if (isCurrentConnection(version)) {
      ticketRefreshTimer = setTimeout(() => {
        if (isCurrentConnection(version)) {
          void _connect(version, onMessage, onReconnect, true);
        }
      }, 5000);
    }
    return;
  }

  if (!isCurrentConnection(version)) {
    return;
  }

  const url = `${env.apiBaseUrl}/notifications/stream?ticket=${encodeURIComponent(ticket)}`;
  const es = new EventSource(url);
  eventSource = es;

  if (isReconnect) {
    es.onopen = () => {
      if (isCurrentConnection(version)) {
        onReconnect?.();
      }
      es.onopen = null;
    };
  }

  es.onmessage = (event) => {
    if (!isCurrentConnection(version)) {
      return;
    }

    try {
      const data: NotificationData = JSON.parse(event.data);
      onMessage(data);
    } catch {
      // Ignore ping and malformed events.
    }
  };

  es.onerror = () => {
    if (!isCurrentConnection(version)) {
      es.close();
      return;
    }

    clearTicketRefreshTimer();
    es.close();
    if (eventSource === es) {
      eventSource = null;
    }

    ticketRefreshTimer = setTimeout(() => {
      if (isCurrentConnection(version)) {
        void _connect(version, onMessage, onReconnect, true);
      }
    }, 3000);
  };

  ticketRefreshTimer = setTimeout(() => {
    if (!isCurrentConnection(version)) {
      es.close();
      return;
    }

    es.close();
    if (eventSource === es) {
      eventSource = null;
    }
    void _connect(version, onMessage, onReconnect, false);
  }, TICKET_REFRESH_INTERVAL_MS);
}
