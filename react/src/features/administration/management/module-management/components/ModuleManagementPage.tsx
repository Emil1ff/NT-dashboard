'use client';

import { useState } from 'react';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import type { TranslationKey } from '@core/i18n/i18n';
import PageContainer from '@core/layout/PageContainer';
import { useAccess } from '@core/access/AccessProvider';
import {
  getManagedModules,
  getModuleRequests,
  type ManagedModule,
  type ModulePurchase
} from '@services/api/management/module-management/moduleManagementApi';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { Badge } from '@shared/components/ui/Badge';
import { Icons } from '@shared/components/Icons';
import { DropdownMenuItem } from '@shared/components/ui/DropdownMenu';
import { Tabs, TabsContent, TabsTrigger } from '@shared/components/ui/Tabs';
import { useServerList } from '@shared/hooks/useServerList';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import {
  ManagementListToolbar,
  ManagementPageTabs,
  ManagementRowMenu
} from '../../components/ManagementListControls';
import {
  availableRequestActions,
  ModuleActivationDialog,
  ModulePriceDialog,
  ModuleRequestDialog
} from './ModuleManagementDialogs';

type Translate = (key: TranslationKey) => string;
const moduleTabs = ['catalog', 'requests'] as const;

type CatalogDialog = { kind: 'price' | 'activation'; entry: ManagedModule };

const catalogQuery = {
  page: 'catalogPage',
  perPage: 'catalogSize',
  sort: 'catalogSort',
  filterPrefix: 'catalog_',
  joinOperator: 'catalogJoin'
};
const requestQuery = {
  page: 'requestPage',
  perPage: 'requestSize',
  sort: 'requestSort',
  filterPrefix: 'request_',
  joinOperator: 'requestJoin'
};
const initialState = {
  pagination: { pageIndex: 0, pageSize: 20 },
  columnPinning: { start: [], end: ['actions'] }
};

export function ModuleManagementPage() {
  const { t } = useI18n();
  const [tab, setTab] = useQueryState(
    'tab',
    parseAsStringLiteral(moduleTabs).withDefault('catalog').withOptions({ history: 'push' })
  );
  return (
    <PageContainer pageTitle={t('moduleAdmin.title')} scrollMode='contained'>
      <Tabs
        value={tab}
        onValueChange={(value) => void setTab(value as (typeof moduleTabs)[number])}
        className='min-h-0 flex-1'
      >
        <ManagementPageTabs>
          <TabsTrigger value='catalog'>{t('moduleAdmin.catalog')}</TabsTrigger>
          <TabsTrigger value='requests'>{t('moduleAdmin.requests')}</TabsTrigger>
        </ManagementPageTabs>
        <TabsContent value='catalog' className='flex min-h-0 flex-col data-[hidden]:hidden'>
          <ModuleCatalogTable />
        </TabsContent>
        <TabsContent value='requests' className='flex min-h-0 flex-col data-[hidden]:hidden'>
          <ModuleRequestsTable />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}

function ModuleCatalogTable() {
  const { t, locale } = useI18n();
  const { reload: reloadAccess } = useAccess();
  const [dialog, setDialog] = useState<CatalogDialog>();
  const columns = catalogColumns(t, setDialog);
  const list = useServerList(
    ['module-management', 'catalog', locale],
    columns,
    getManagedModules,
    (data) => data.total,
    { queryKeys: catalogQuery }
  );
  const close = () => setDialog(undefined);
  function saved() {
    if (dialog?.kind === 'activation') void reloadAccess();
    close();
    toast.success(t('moduleAdmin.saved'));
    void list.refresh().catch(() => undefined);
  }

  return (
    <>
      <DataListTable
        fillRows
        ariaLabel={t('moduleAdmin.catalog')}
        loading={list.loading}
        error={list.error}
        onRetry={() => void list.refresh().catch(() => undefined)}
        actionComponent={ManagementListToolbar}
        actionProps={{ refreshing: list.refreshing, onRefresh: list.refresh }}
        options={{
          data: list.data?.data ?? [],
          columns,
          mode: 'server',
          pageCount: list.pageCount,
          getRowId: (entry) => entry.key,
          queryKeys: catalogQuery,
          initialState
        }}
      />
      {dialog?.kind === 'price' && (
        <ModulePriceDialog entry={dialog.entry} onClose={close} onSaved={saved} />
      )}
      {dialog?.kind === 'activation' && (
        <ModuleActivationDialog entry={dialog.entry} onClose={close} onSaved={saved} />
      )}
    </>
  );
}

function ModuleRequestsTable() {
  const { t, locale } = useI18n();
  const { reload: reloadAccess } = useAccess();
  const [entry, setEntry] = useState<ModulePurchase>();
  const columns = requestColumns(t, setEntry);
  const list = useServerList(
    ['module-management', 'requests', locale],
    columns,
    getModuleRequests,
    (data) => data.total,
    { queryKeys: requestQuery }
  );
  return (
    <>
      <DataListTable
        fillRows
        ariaLabel={t('moduleAdmin.requests')}
        loading={list.loading}
        error={list.error}
        onRetry={() => void list.refresh().catch(() => undefined)}
        actionComponent={ManagementListToolbar}
        actionProps={{ refreshing: list.refreshing, onRefresh: list.refresh }}
        options={{
          data: list.data?.data ?? [],
          columns,
          mode: 'server',
          pageCount: list.pageCount,
          queryKeys: requestQuery,
          initialState
        }}
      />
      {entry && (
        <ModuleRequestDialog
          entry={entry}
          onClose={() => setEntry(undefined)}
          onSaved={() => {
            setEntry(undefined);
            toast.success(t('moduleAdmin.saved'));
            void list.refresh().catch(() => undefined);
            void reloadAccess();
          }}
        />
      )}
    </>
  );
}

function catalogColumns(
  t: Translate,
  onSelect: (dialog: CatalogDialog) => void
): ColumnDef<DataTableFeatures, ManagedModule>[] {
  return [
    {
      accessorKey: 'key',
      header: t('management.table.id'),
      enableSorting: false,
      enableHiding: false
    },
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('management.table.name')} />
      ),
      enableColumnFilter: true,
      meta: { label: t('management.table.name'), variant: 'text', placeholder: t('common.search') }
    },
    {
      accessorKey: 'price_label',
      header: t('moduleStore.price'),
      enableSorting: false,
      cell: ({ row }) =>
        [row.original.price_label, row.original.period_label].filter(Boolean).join(' · ') || '—'
    },
    {
      accessorKey: 'is_active',
      header: t('moduleStore.status'),
      enableSorting: false,
      cell: ({ row }) => (
        <Badge variant={row.original.is_active ? 'default' : 'secondary'}>
          {t(row.original.is_active ? 'moduleAdmin.active' : 'moduleAdmin.inactive')}
        </Badge>
      )
    },
    {
      accessorKey: 'active_branch_count',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('moduleAdmin.branches')} />
      ),
      cell: ({ row }) => (
        <span title={row.original.active_branches.map(({ name }) => name).join(', ')}>
          {row.original.active_branch_count}
        </span>
      )
    },
    {
      id: 'actions',
      header: t('management.table.actions'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <ManagementRowMenu>
          <DropdownMenuItem onClick={() => onSelect({ kind: 'price', entry: row.original })}>
            <Icons.edit aria-hidden='true' />
            {t('moduleAdmin.price')}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onSelect({ kind: 'activation', entry: row.original })}>
            <Icons.adjustments aria-hidden='true' />
            {t(row.original.is_active ? 'moduleAdmin.disable' : 'moduleAdmin.enable')}
          </DropdownMenuItem>
        </ManagementRowMenu>
      )
    }
  ];
}

function requestColumns(
  t: Translate,
  onSelect: (entry: ModulePurchase) => void
): ColumnDef<DataTableFeatures, ModulePurchase>[] {
  const statuses = ['pending', 'contacted', 'payment_confirmed', 'approved', 'rejected'] as const;
  return [
    {
      accessorKey: 'id',
      header: t('management.table.id'),
      enableSorting: false,
      enableHiding: false
    },
    {
      id: 'module_key',
      accessorFn: (row) => row.module_name,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('moduleAdmin.catalog')} />
      ),
      enableColumnFilter: true,
      meta: { label: t('moduleAdmin.catalog'), variant: 'text', placeholder: t('common.search') }
    },
    {
      id: 'store_id',
      accessorFn: (row) => row.store_name ?? row.store_id ?? t('moduleAdmin.legacyBranch'),
      header: t('moduleAdmin.branch'),
      enableSorting: false
    },
    {
      id: 'requested_by',
      accessorFn: (row) => row.requester_name ?? row.requested_by,
      header: t('moduleAdmin.requester'),
      enableSorting: false
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('moduleStore.status')} />
      ),
      enableColumnFilter: true,
      meta: {
        label: t('moduleStore.status'),
        variant: 'select',
        options: statuses.map((value) => ({ value, label: t(`moduleStore.${value}`) }))
      },
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'approved' ? 'default' : 'secondary'}>
          {t(`moduleStore.${row.original.status}`)}
        </Badge>
      )
    },
    {
      accessorKey: 'created_at',
      header: ({ column }) => <DataTableColumnHeader column={column} label={t('sales.date')} />,
      cell: ({ row }) => row.original.created_at?.slice(0, 10)
    },
    {
      id: 'actions',
      header: t('management.table.actions'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <ManagementRowMenu>
          <DropdownMenuItem onClick={() => onSelect(row.original)}>
            <Icons.eye aria-hidden='true' />
            {t(
              availableRequestActions(row.original).length
                ? 'moduleAdmin.review'
                : 'customer.actions.view'
            )}
          </DropdownMenuItem>
        </ManagementRowMenu>
      )
    }
  ];
}
