'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import { useAccess } from '@core/access/AccessProvider';
import { ProductionActionConfirmation } from '../../components/ProductionActionItem';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { ProductionOrderBatchDetailDialog } from '../../components/ProductionOrderBatchDetailDialog';
import { Icons } from '@shared/components/Icons';
import { DataTableActionGroup } from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { useServerList } from '@shared/hooks/useServerList';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { ProductionStatusBadge } from '../../components/ProductionStatusBadge';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import {
  createProductionOrder,
  getProductionOrders,
  updateProductionOrder
} from '@services/api/production/productionApi';
import type {
  ProductionOrder,
  ProductionOrderInput
} from '@services/api/production/productionTypes';
import { ProductionOrderFormDialog } from './ProductionOrderFormDialog';

export function ProductionOrdersPage() {
  const { t } = useI18n();
  const { can } = useAccess();
  const [form, setForm] = useState<{ order?: ProductionOrder } | null>(null);

  async function save(values: Partial<ProductionOrderInput>) {
    if (form?.order && Object.keys(values).length === 0) {
      setForm(null);
      return;
    }
    const response = form?.order
      ? await updateProductionOrder(form.order.id, values)
      : await createProductionOrder(values);
    void list.refresh().catch(() => undefined);
    setForm(null);
    if (response.syncStatus === 'outbound_failed') {
      toast.error(t('production.order.syncFailed'));
    } else {
      toast.success(t(form?.order ? 'production.order.updated' : 'production.order.created'));
    }
  }

  async function refresh() {
    await list.refresh();
    toast.success(t('production.refreshed'));
  }

  const columns = getColumns(
    t,
    can,
    (order) => setForm({ order }),
    () => void list.refresh().catch(() => undefined)
  );
  const list = useServerList(
    ['production', 'orders'],
    columns,
    getProductionOrders,
    (data) => data.total
  );

  return (
    <PageContainer pageTitle={t('production.order.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<ProductionOrder, Omit<OrderActionsProps, 'table'>>
          ariaLabel={t('production.order.title')}
          fillRows
          loading={list.loading}
          error={list.error}
          onRetry={() => void list.refresh().catch(() => undefined)}
          options={{
            data: list.data?.items ?? [],
            columns,
            mode: 'server',
            pageCount: list.pageCount,
            shallow: true,
            debounceMs: 300,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={OrderActions}
          actionProps={{
            onCreate: can('production_integration.orders.create') ? () => setForm({}) : undefined,
            onRefresh: refresh
          }}
        />
      </div>
      {form && (
        <ProductionOrderFormDialog
          key={form.order?.id ?? 'create'}
          open
          onOpenChange={(open) => {
            if (!open) setForm(null);
          }}
          order={form.order}
          onSave={save}
        />
      )}
    </PageContainer>
  );
}

type Translate = ReturnType<typeof useI18n>['t'];

function getColumns(
  t: Translate,
  can: ReturnType<typeof useAccess>['can'],
  onEdit: (order: ProductionOrder) => void,
  onUpdated: () => void
): ColumnDef<DataTableFeatures, ProductionOrder>[] {
  const column = (
    key: keyof ProductionOrder,
    label: Parameters<Translate>[0],
    filter = false
  ): ColumnDef<DataTableFeatures, ProductionOrder> => ({
    accessorKey: key,
    header: ({ column }) => <DataTableColumnHeader column={column} label={t(label)} />,
    enableColumnFilter: filter,
    meta: {
      label: t(label),
      ...(filter
        ? {
            placeholder: t('production.order.search'),
            variant: 'text' as const,
            icon: Icons.search
          }
        : {})
    }
  });
  const permissions = {
    code: 'production_integration.fields.remote_code.view',
    productName: 'production_integration.fields.product.view',
    templateCode: 'production_integration.fields.template.view',
    warehouse: 'production_integration.fields.warehouse.view',
    status: 'production_integration.fields.order_status.view',
    planQuantity: 'production_integration.fields.plan_quantity.view',
    priority: 'production_integration.fields.priority.view',
    responsible: 'production_integration.fields.responsible.view'
  } as const;
  const columns: ColumnDef<DataTableFeatures, ProductionOrder>[] = [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' }
    },
    column('code', 'production.field.code'),
    column('productName', 'production.field.product', true),
    column('templateCode', 'production.field.template'),
    column('warehouse', 'production.field.warehouse'),
    {
      ...column('status', 'production.field.status'),
      cell: ({ row }) => <ProductionStatusBadge status={row.original.status} />
    },
    column('planQuantity', 'production.field.planQuantity'),
    column('priority', 'production.field.priority'),
    column('responsible', 'production.field.responsible'),
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <OrderRowActions item={row.original} onEdit={onEdit} onUpdated={onUpdated} />
      )
    }
  ];
  return columns.filter((definition) => {
    if (!('accessorKey' in definition)) return true;
    const permission = permissions[definition.accessorKey as keyof typeof permissions];
    return permission === undefined || can(permission);
  });
}

function OrderRowActions({
  item,
  onEdit,
  onUpdated
}: {
  item: ProductionOrder;
  onEdit: (order: ProductionOrder) => void;
  onUpdated: () => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const { can } = useAccess();
  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
          <span className='sr-only'>{t('customer.actions.openMenu')}</span>
          <Icons.ellipsis className='size-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuItem onClick={() => setOpen(true)}>
            <Icons.eye className='mr-2 size-4' />
            {t('customer.actions.view')}
          </DropdownMenuItem>
          {can('production_integration.production_orders.update') && (
            <DropdownMenuItem onClick={() => onEdit(item)}>
              {t('production.order.edit')}
            </DropdownMenuItem>
          )}
          {can('production_integration.production_orders.cancel') && (
            <DropdownMenuItem onClick={() => setCancelling(true)}>
              {t('production.action.cancel')}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {cancelling && (
        <ProductionActionConfirmation
          kind='orders'
          id={item.id}
          label={item.code}
          action='cancel'
          onClose={() => setCancelling(false)}
          onUpdated={onUpdated}
        />
      )}
      {open && (
        <ProductionOrderBatchDetailDialog
          kind='orders'
          id={item.id}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

interface OrderActionsProps {
  table: ReactTable<DataTableFeatures, ProductionOrder, unknown>;
  onCreate?: () => void;
  onRefresh: () => void;
}
function OrderActions({ onCreate, onRefresh }: OrderActionsProps) {
  const { t } = useI18n();
  return (
    <DataTableActionGroup>
      {onCreate && (
        <Button onClick={onCreate}>
          <Icons.add data-icon='inline-start' />
          {t('warehouse.add')}
        </Button>
      )}
      <Button variant='outline' onClick={onRefresh}>
        <Icons.refresh data-icon='inline-start' />
        {t('customer.toolbar.refresh')}
      </Button>
    </DataTableActionGroup>
  );
}
