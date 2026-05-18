export type NotificationReferenceType = 'ISSUANCE';
export type NotificationIssuanceDocumentType = 'REGISTRY' | 'LEDGER' | 'CONTRACT';
export type NotificationIssuanceStatus = 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED';
export type NotificationRegistryChangeStatus = 'PENDING' | 'UNCHANGED' | 'CHANGED' | 'FAILED';

export interface NotificationIssuanceData {
  task_id: string;
  document_type: NotificationIssuanceDocumentType;
  status: NotificationIssuanceStatus;
  error_code: string | null;
  source_status_id: string | null;
  source_item_key: string | null;
  change_status: NotificationRegistryChangeStatus | null;
}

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
  issuance?: NotificationIssuanceData | null;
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
