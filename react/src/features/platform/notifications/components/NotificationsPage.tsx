'use client';

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { parseAsInteger, useQueryState } from 'nuqs';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { localeTags } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Button } from '@shared/components/ui/Button';
import { Tabs, TabsList, TabsTrigger } from '@shared/components/ui/Tabs';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { useServerList } from '@shared/hooks/useServerList';
import {
  getNotificationPage,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type NotificationRecord
} from '@services/api/notifications/notificationApi';
import { useNotificationStore } from '../utils/notificationStore';

const tabs = ['all', 'unread', 'read'] as const;
type Tab = (typeof tabs)[number];

function notificationColumns(
  t: ReturnType<typeof useI18n>['t'],
  locale: ReturnType<typeof useI18n>['locale'],
  saving: boolean,
  mark: (id: string) => Promise<void>,
  navigate: ReturnType<typeof useNavigate>
): ColumnDef<DataTableFeatures, NotificationRecord>[] {
  return [
    {
      accessorKey: 'title',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('notifications.title')} />
      ),
      enableColumnFilter: true,
      meta: { label: t('notifications.title'), variant: 'text' },
      cell: ({ row }) => (
        <div className='min-w-40 max-w-lg space-y-1 py-1.5'>
          <span className='font-medium'>{row.original.title}</span>
          {row.original.body && (
            <p className='whitespace-normal text-muted-foreground'>{row.original.body}</p>
          )}
        </div>
      )
    },
    {
      accessorKey: 'createdAt',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('reportSuite.column.date')} />
      ),
      enableColumnFilter: true,
      meta: { label: t('reportSuite.column.date'), variant: 'dateRange' },
      cell: ({ row }) =>
        row.original.createdAt
          ? new Date(row.original.createdAt).toLocaleString(localeTags[locale])
          : '?'
    },
    {
      accessorKey: 'read',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      cell: ({ row }) =>
        t(row.original.read ? 'notifications.tabs.read' : 'notifications.tabs.unread', {
          count: 0
        }).split(' (')[0]
    },
    {
      id: 'actions',
      header: t('customer.actions.title'),
      cell: ({ row }) => {
        const { id, route, actionLabel, read } = row.original;
        return (
          <div className='flex gap-2'>
            {!read && (
              <Button size='sm' variant='outline' disabled={saving} onClick={() => void mark(id)}>
                {t('notifications.markAsRead')}
              </Button>
            )}
            {route && (
              <Button
                size='sm'
                variant='outline'
                onClick={() => {
                  if (!read) void mark(id);
                  if (route.startsWith('/dashboard/')) navigate(route);
                  else if (/^https?:\/\//.test(route)) window.location.assign(route);
                }}
              >
                {actionLabel || t('customer.actions.view')}
              </Button>
            )}
          </div>
        );
      }
    }
  ];
}

export default function NotificationsPage() {
  const [tab, setTab] = useState<Tab>('all');
  const [, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const refreshCenter = useNotificationStore((state) => state.loadNotifications);
  const columns = notificationColumns(t, locale, saving, mark, navigate);
  const list = useServerList(
    ['notifications', tab],
    columns,
    (options) => getNotificationPage(options, tab === 'all' ? undefined : tab),
    (data) => data.total
  );

  async function mark(id?: string) {
    setSaving(true);
    try {
      if (id) await markNotificationAsRead(id);
      else await markAllNotificationsAsRead();
      refreshCenter();
      await list.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageContainer
      pageTitle={t('notifications.title')}
      pageDescription={t('notifications.description')}
      scrollMode='contained'
      pageHeaderAction={
        Boolean(list.data?.counts.unread) && (
          <Button variant='outline' size='sm' disabled={saving} onClick={() => void mark()}>
            {t('notifications.markAllAsRead')}
          </Button>
        )
      }
    >
      <Tabs
        value={tab}
        onValueChange={(value) => {
          if (!tabs.includes(value as Tab)) return;
          setTab(value as Tab);
          void setPage(1);
        }}
      >
        <TabsList>
          {tabs.map((value) => (
            <TabsTrigger key={value} value={value}>
              {t(`notifications.tabs.${value}`, { count: list.data?.counts[value] ?? 0 })}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <DataListTable<NotificationRecord>
        ariaLabel={t('notifications.title')}
        fillRows
        loading={list.loading}
        error={list.error}
        onRetry={() => void list.refresh().catch(() => undefined)}
        options={{
          columns,
          data: list.data?.items ?? [],
          mode: 'server',
          pageCount: list.pageCount,
          initialState: {
            pagination: { pageIndex: 0, pageSize: 20 },
            columnPinning: { start: [], end: ['actions'] }
          }
        }}
      />
    </PageContainer>
  );
}
