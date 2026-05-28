import { nestChecklistPath } from '../routes/paths';
import type { NotificationData } from '../types';

export const getNotificationTargetPath = (
  notification: NotificationData,
): string | null => {
  if (notification.reference_type !== 'ISSUANCE' || !notification.nest_id) {
    return null;
  }

  const checklistPath = nestChecklistPath(notification.nest_id);
  const issuance = notification.issuance;
  if (!issuance) {
    return checklistPath;
  }

  const params = new URLSearchParams();
  const taskId = issuance.task_id || notification.reference_id;

  if (issuance.document_type === 'LEDGER') {
    params.set('action', 'buildingIssue');
  } else if (issuance.document_type === 'REGISTRY') {
    params.set(
      'action',
      issuance.source_status_id ? 'registryChangeIssue' : 'registryIssue',
    );
  } else {
    return checklistPath;
  }

  if (taskId) {
    params.set('taskId', taskId);
  }

  if (issuance.source_status_id) {
    params.set('sourceStatusId', issuance.source_status_id);
  }

  if (issuance.source_item_key) {
    params.set('sourceItemKey', issuance.source_item_key);
  }

  const query = params.toString();
  return query ? `${checklistPath}?${query}` : checklistPath;
};
