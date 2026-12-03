'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { ApiRecordDetailDialog } from '@shared/components/ApiRecordDetailDialog';
import { Icons } from '@shared/components/Icons';
import { DataTableActionGroup } from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Badge } from '@shared/components/ui/Badge';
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
  getProductionOrderOptions,
  getProductionOrders
} from '@services/api/production/productionApi';
import type {
  ProductionOrder,
  ProductionOrderInput,
  ProductionOrderOptions,
  ProductionResponse
} from '@services/api/production/productionTypes';
import { ProductionOrderFormDialog } from './ProductionOrderFormDialog';

export function ProductionOrdersPage({ data }: { data: ProductionResponse<ProductionOrder> }) {
  const { t } = useI18n();
  const [items, setItems] = useState(data.items);
  const [formOpen, setFormOpen] = useState(false);
  const [formOptions, setFormOptions] = useState<ProductionOrderOptions | null>(null);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState('');

  async function loadFormOptions() {
    setOptionsLoading(true);
    setOptionsError('');
    setFormOptions(null);
    try {
      setFormOptions(await getProductionOrderOptions());
    } catch (reason) {
      setOptionsError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setOptionsLoading(false);
    }
  }

  function openForm() {
    setFormOpen(true);
    void loadFormOptions();
  }

  async function save(values: ProductionOrderInput) {
    const response = await createProductionOrder(values);
    setItems(response.items);
    setFormOpen(false);
    if (response.syncStatus === 'outbound_failed') {
      toast.error(t('production.order.syncFailed'));
    } else {
      toast.success(t('production.order.created'));
    }
  }

  async function refresh() {
    setItems((await getProductionOrders()).items);
    toast.success(t('production.refreshed'));
  }

  return (
    <PageContainer pageTitle={t('production.order.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<ProductionOrder, Omit<OrderActionsProps, 'table'>>
          ariaLabel={t('production.order.title')}
          fillRows
          options={{
            data: items,
            columns: getColumns(t),
            mode: 'client',
            shallow: true,
            debounceMs: 300,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={OrderActions}
          actionProps={{ onCreate: openForm, onRefresh: refresh }}
        />
      </div>
      {formOpen ? (
        <ProductionOrderFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          onSave={save}
          options={formOptions}
          optionsLoading={optionsLoading}
          optionsError={optionsError}
          onRetryOptions={() => void loadFormOptions()}
        />
      ) : null}
    </PageContainer>
  );
}

type Translate = ReturnType<typeof useI18n>['t'];

function getColumns(t: Translate): ColumnDef<DataTableFeatures, ProductionOrder>[] {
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
  return [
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
      cell: ({ row }) => <StatusBadge status={row.original.status} />
    },
    column('planQuantity', 'production.field.planQuantity'),
    column('priority', 'production.field.priority'),
    column('responsible', 'production.field.responsible'),
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => <OrderRowActions item={row.original} />
    }
  ];
}

function StatusBadge({ status }: { status: ProductionOrder['status'] }) {
  const { t } = useI18n();
  return (
    <Badge variant={status === 'completed' ? 'default' : 'secondary'}>
      {t(`production.status.${status}`)}
    </Badge>
  );
}

function OrderRowActions({ item }: { item: ProductionOrder }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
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
        </DropdownMenuContent>
      </DropdownMenu>
      <ApiRecordDetailDialog open={open} onOpenChange={setOpen} title={item.code} record={item} />
    </>
  );
}

interface OrderActionsProps {
  table: ReactTable<DataTableFeatures, ProductionOrder, unknown>;
  onCreate: () => void;
  onRefresh: () => void;
}
function OrderActions({ onCreate, onRefresh }: OrderActionsProps) {
  const { t } = useI18n();
  return (
    <DataTableActionGroup>
      <Button onClick={onCreate}>
        <Icons.add data-icon='inline-start' />
        {t('warehouse.add')}
      </Button>
      <Button variant='outline' onClick={onRefresh}>
        <Icons.refresh data-icon='inline-start' />
        {t('customer.toolbar.refresh')}
      </Button>
    </DataTableActionGroup>
  );
}
