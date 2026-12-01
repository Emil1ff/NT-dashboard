'use client';

import { useEffect } from 'react';
import { Icons } from '@shared/components/Icons';
import { localeTags } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Button } from '@shared/components/ui/Button';
import { NotificationCard } from '@shared/components/ui/NotificationCard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@shared/components/ui/Tabs';
import { useRouter } from 'next/navigation';
import { useNotificationStore } from '../utils/notificationStore';

export default function NotificationsPage() {
  const {
    notifications,
    loading,
    error,
    loadNotifications,
    markAsRead,
    markAllAsRead,
    unreadCount
  } = useNotificationStore();
  const router = useRouter();
  const { locale, t } = useI18n();
  const count = unreadCount();

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadNotifications = notifications.filter((n) => n.status === 'unread');
  const readNotifications = notifications.filter((n) => n.status === 'read');

  const renderList = (items: typeof notifications) => {
    if (items.length === 0) {
      return (
        <div className='flex flex-col items-center justify-center py-16'>
          <Icons.notification className='text-muted-foreground/40 mb-3 h-10 w-10' />
          <p className='text-muted-foreground text-sm'>{t('notifications.empty')}</p>
        </div>
      );
    }

    return (
      <div className='flex flex-col gap-2'>
        {items.map((notification) => (
          <NotificationCard
            key={notification.id}
            id={notification.id}
            title={notification.title}
            body={notification.body}
            status={notification.status}
            createdAt={notification.createdAt}
            actions={notification.actions?.map((action) => ({
              ...action,
              label: action.label || t('customer.actions.view')
            }))}
            locale={localeTags[locale]}
            markAsReadLabel={t('notifications.markAsRead')}
            onMarkAsRead={markAsRead}
            onAction={(notifId, actionId) => {
              const route = notification.actions?.find((action) => action.id === actionId)?.route;
              if (route) {
                markAsRead(notifId);
                if (route.startsWith('/dashboard')) router.push(route);
                else if (/^https?:\/\//.test(route)) window.location.assign(route);
              }
            }}
          />
        ))}
      </div>
    );
  };

  return (
    <PageContainer
      pageTitle={t('notifications.title')}
      pageDescription={t('notifications.description')}
      pageHeaderAction={
        count > 0 ? (
          <Button variant='outline' size='sm' onClick={markAllAsRead}>
            {t('notifications.markAllAsRead')}
          </Button>
        ) : undefined
      }
    >
      {error ? (
        <p role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      ) : loading ? (
        <p className='text-sm text-muted-foreground'>{t('branch.loading')}</p>
      ) : (
        <Tabs defaultValue='all'>
          <TabsList>
            <TabsTrigger value='all'>
              {t('notifications.tabs.all', { count: notifications.length })}
            </TabsTrigger>
            <TabsTrigger value='unread'>
              {t('notifications.tabs.unread', { count: unreadNotifications.length })}
            </TabsTrigger>
            <TabsTrigger value='read'>
              {t('notifications.tabs.read', { count: readNotifications.length })}
            </TabsTrigger>
          </TabsList>
          <TabsContent value='all' className='mt-4'>
            {renderList(notifications)}
          </TabsContent>
          <TabsContent value='unread' className='mt-4'>
            {renderList(unreadNotifications)}
          </TabsContent>
          <TabsContent value='read' className='mt-4'>
            {renderList(readNotifications)}
          </TabsContent>
        </Tabs>
      )}
    </PageContainer>
  );
}
