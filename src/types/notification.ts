export type NotificationReferenceType = 'ISSUANCE';

export interface NotificationData {
  id: string;
  user_id: string;
  nest_id: string | null;
  reference_type: NotificationReferenceType | null;
  reference_id: string | null;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationListData {
  notifications: NotificationData[];
  total: number;
  page: number;
  size: number;
}

export interface UnreadCountData {
  count: number;
}

export interface StreamTicketData {
  ticket: string;
}
