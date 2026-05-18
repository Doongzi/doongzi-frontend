import type {
  NotificationData,
  NotificationIssuanceDocumentType,
  NotificationIssuanceStatus,
  NotificationRegistryChangeStatus,
} from '../types';

export type NotificationChipTone = 'neutral' | 'info' | 'success' | 'error';

export type NotificationChip = {
  label: string;
  tone: NotificationChipTone;
};

const DOCUMENT_LABELS: Record<NotificationIssuanceDocumentType, string> = {
  REGISTRY: '등기부등본',
  LEDGER: '건축물대장',
  CONTRACT: '계약서',
};

const ISSUANCE_STATUS_LABELS: Record<NotificationIssuanceStatus, string> = {
  PENDING: '발급 대기',
  PROCESSING: '발급 중',
  SUCCESS: '발급 완료',
  FAILED: '발급 실패',
};

const CHANGE_STATUS_LABELS: Record<NotificationRegistryChangeStatus, string> = {
  PENDING: '변동 확인 대기',
  UNCHANGED: '변동 없음',
  CHANGED: '변동 있음',
  FAILED: '변동 확인 실패',
};

const STATUS_TONE: Record<NotificationIssuanceStatus, NotificationChipTone> = {
  PENDING: 'info',
  PROCESSING: 'info',
  SUCCESS: 'success',
  FAILED: 'error',
};

const CHANGE_TONE: Record<NotificationRegistryChangeStatus, NotificationChipTone> = {
  PENDING: 'info',
  UNCHANGED: 'success',
  CHANGED: 'info',
  FAILED: 'error',
};

function getDocumentFlowLabel(notification: NotificationData): string | null {
  const issuance = notification.issuance;
  if (!issuance) return null;

  if (issuance.document_type !== 'REGISTRY') {
    return DOCUMENT_LABELS[issuance.document_type];
  }

  if (issuance.source_item_key === 'REGISTRY_FINAL_ISSUE') {
    return '최종 등본 확인';
  }

  if (issuance.source_status_id) {
    return '등본 재발급';
  }

  return DOCUMENT_LABELS.REGISTRY;
}

export function getNotificationChips(notification: NotificationData): NotificationChip[] {
  const issuance = notification.issuance;
  if (!issuance) return [];

  const chips: NotificationChip[] = [];
  const documentLabel = getDocumentFlowLabel(notification);
  if (documentLabel) {
    chips.push({ label: documentLabel, tone: 'neutral' });
  }

  if (issuance.status === 'SUCCESS' && issuance.change_status) {
    chips.push({
      label: CHANGE_STATUS_LABELS[issuance.change_status],
      tone: CHANGE_TONE[issuance.change_status],
    });
    return chips;
  }

  chips.push({
    label: ISSUANCE_STATUS_LABELS[issuance.status],
    tone: STATUS_TONE[issuance.status],
  });
  return chips;
}
