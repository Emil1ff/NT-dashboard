import { posCollection } from '@services/api/pos/posCollection';
import { posRequest } from '@services/api/pos/posClient';
import { record, text, type PosRecord } from '@services/api/pos/posPayload';

export interface NotificationRecord {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  route: string;
  actionLabel: string;
}

function notification(value: PosRecord): NotificationRecord | null {
  const data = record(value.data);
  const id = text(value.id);
  const apiTitle = text(data.title);
  const apiBody = text(data.message ?? data.body);
  const type = text(value.type).split('\\').pop() ?? '';
  const title = apiTitle || apiBody || type;
  if (!id || !title) return null;

  return {
    id,
    title,
    body: apiTitle ? apiBody : '',
    read: Boolean(value.read_at),
    createdAt: text(value.created_at),
    route: text(data.url ?? data.route),
    actionLabel: text(data.action_label)
  };
}

function isNotification(value: NotificationRecord | null): value is NotificationRecord {
  return value !== null;
}

export async function getNotifications(): Promise<NotificationRecord[]> {
  return (await posCollection('api/v100/admin/notifications'))
    .map(notification)
    .filter(isNotification);
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  await posRequest('api/v100/admin/notifications/read', {
    method: 'POST',
    body: JSON.stringify({ notification_id: notificationId })
  });
}

export async function markNotificationsAsRead(notificationIds: string[]): Promise<void> {
  await Promise.all(notificationIds.map(markNotificationAsRead));
}
