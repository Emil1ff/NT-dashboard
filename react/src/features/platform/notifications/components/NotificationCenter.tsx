'use client';

import { useEffect } from 'react';
import { Icons } from '@shared/components/Icons';
import { localeTags } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import Link from 'next/link';
import { Button } from '@shared/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@shared/components/ui/Popover';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import { Separator } from '@shared/components/ui/Separator';
import { NotificationCard } from '@shared/components/ui/NotificationCard';
import { useNotificationStore } from '../utils/notificationStore';
import { useRouter } from 'next/navigation';

const MAX_VISIBLE = 5;

export function NotificationCenter() {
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
  const { locale, t, tp } = useI18n();
  const count = unreadCount();
  const visibleNotifications = notifications.slice(0, MAX_VISIBLE);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant='ghost'
            size='icon'
            className='relative size-8 rounded-lg transition-[background-color,color] duration-200 motion-reduce:transition-none'
            aria-label={
              count > 0 ? `${t('account.notifications')} (${count})` : t('account.notifications')
            }
          />
        }
      >
        <Icons.notification aria-hidden='true' />
        {count > 0 && (
          <span
            aria-hidden='true'
            className='bg-destructive text-destructive-foreground absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-medium'
          >
            {count > 9 ? '9+' : count}
          </span>
        )}
        <span className='sr-only'>{t('notifications.title')}</span>
      </PopoverTrigger>
      <PopoverContent align='end' className='w-[calc(100vw-2rem)] p-0 sm:w-[380px]' sideOffset={8}>
        <div className='flex items-center justify-between px-4 pt-3'>
          <Link href='/dashboard/notifications' className='group flex items-center gap-1'>
            <h4 className='text-sm font-semibold group-hover:underline'>
              {t('notifications.title')}
            </h4>
            <Icons.chevronRight
              aria-hidden='true'
              className='text-muted-foreground h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none'
            />
          </Link>
          <div className='flex items-center gap-2'>
            {count > 0 && (
              <span className='bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs'>
                {tp('notifications.newCount', count)}
              </span>
            )}
            {count > 0 && (
              <Button
                variant='ghost'
                size='sm'
                className='text-muted-foreground h-auto px-2 py-1 text-xs'
                onClick={markAllAsRead}
              >
                {t('notifications.markAllAsRead')}
              </Button>
            )}
          </div>
        </div>
        <Separator />
        <ScrollArea className='h-[400px]'>
          {error ? (
            <p role='alert' className='p-4 text-sm text-destructive'>
              {error}
            </p>
          ) : loading ? (
            <p className='p-4 text-sm text-muted-foreground'>{t('branch.loading')}</p>
          ) : notifications.length === 0 ? (
            <div className='flex flex-col items-center justify-center py-12'>
              <Icons.notification className='text-muted-foreground/40 mb-2 h-8 w-8' />
              <p className='text-muted-foreground text-sm'>{t('notifications.emptyYet')}</p>
            </div>
          ) : (
            <div className='flex flex-col gap-1 p-2'>
              {visibleNotifications.map((notification) => (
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
                    const route = notification.actions?.find(
                      (action) => action.id === actionId
                    )?.route;
                    if (route) {
                      markAsRead(notifId);
                      if (route.startsWith('/dashboard')) router.push(route);
                      else if (/^https?:\/\//.test(route)) window.location.assign(route);
                    }
                  }}
                />
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
