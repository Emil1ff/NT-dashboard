import { create } from 'zustand';
import type {
  NotificationAction,
  NotificationStatus
} from '@shared/components/ui/NotificationCard';
import {
  getNotifications,
  markNotificationAsRead,
  markNotificationsAsRead,
  type NotificationRecord
} from '@services/api/notifications/notificationApi';

export interface ApiNotificationAction extends NotificationAction {
  route?: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  status: NotificationStatus;
  createdAt: string;
  actions?: ApiNotificationAction[];
}

type NotificationState = {
  notifications: Notification[];
  loading: boolean;
  error: string;
  loadNotifications: () => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  unreadCount: () => number;
};

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function apiNotification(value: NotificationRecord): Notification {
  return {
    id: value.id,
    title: value.title,
    body: value.body,
    status: value.read ? 'read' : 'unread',
    createdAt: value.createdAt,
    actions: value.route
      ? [
          {
            id: 'open',
            label: value.actionLabel,
            type: 'redirect',
            style: 'primary',
            route: value.route
          }
        ]
      : undefined
  };
}

export const useNotificationStore = create<NotificationState>()((set, get) => ({
  notifications: [],
  loading: false,
  error: '',

  loadNotifications: () => {
    if (get().loading) return;
    set({ loading: true, error: '' });
    void getNotifications()
      .then((items) =>
        set({
          notifications: items.map(apiNotification),
          loading: false
        })
      )
      .catch((error: unknown) => set({ notifications: [], loading: false, error: message(error) }));
  },

  markAsRead: (id) => {
    void markNotificationAsRead(id)
      .then(() =>
        set((state) => ({
          error: '',
          notifications: state.notifications.map((notification) =>
            notification.id === id ? { ...notification, status: 'read' as const } : notification
          )
        }))
      )
      .catch((error: unknown) => set({ error: message(error) }));
  },

  markAllAsRead: () => {
    const ids = get()
      .notifications.filter((notification) => notification.status === 'unread')
      .map((notification) => notification.id);
    if (ids.length === 0) return;
    void markNotificationsAsRead(ids)
      .then(() =>
        set((state) => ({
          error: '',
          notifications: state.notifications.map((notification) => ({
            ...notification,
            status: 'read' as const
          }))
        }))
      )
      .catch((error: unknown) => set({ error: message(error) }));
  },

  unreadCount: () =>
    get().notifications.filter((notification) => notification.status === 'unread').length
}));
