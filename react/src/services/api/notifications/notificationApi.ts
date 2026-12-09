import type { PosPageOptions } from '@services/api/pos/posCollection';
import { posRequest } from '@services/api/pos/posClient';
import { number, record, rows, text, type PosRecord } from '@services/api/pos/posPayload';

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
    route: text(Object.hasOwn(data, 'dashboard_route') ? data.dashboard_route : data.url ?? data.route),
    actionLabel: text(data.action_label)
  };
}

function isNotification(value: NotificationRecord | null): value is NotificationRecord {
  return value !== null;
}

export async function getNotificationPage(
  options: PosPageOptions = {},
  status?: 'read' | 'unread'
) {
  const data = record(
    await posRequest('api/v100/admin/notifications', {
      signal: options.signal,
      query: { ...options.query, page: options.page ?? 1, per_page: options.perPage ?? 20, status },
      preserveEnvelope: true
    })
  );
  const counts = record(data.counts);
  const items = rows(data).map(notification).filter(isNotification);
  return {
    items,
    total: number(data.total, items.length),
    counts: { all: number(counts.all), read: number(counts.read), unread: number(counts.unread) }
  };
}

export async function markAllNotificationsAsRead(): Promise<void> {
  await posRequest('api/v100/admin/notifications/read', {
    method: 'POST',
    body: JSON.stringify({ all: true })
  });
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  await posRequest('api/v100/admin/notifications/read', {
    method: 'POST',
    body: JSON.stringify({ notification_id: notificationId })
  });
}
