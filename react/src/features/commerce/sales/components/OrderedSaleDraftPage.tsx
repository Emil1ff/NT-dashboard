'use client';

import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { formatCurrency, type Locale } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
import { useNavigate } from 'react-router-dom';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { ApiRecordDetailDialog } from '@shared/components/ApiRecordDetailDialog';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { useServerList } from '@shared/hooks/useServerList';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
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
  deleteOrderedSaleDraft,
  getOrderedSaleDraft,
  getOrderedSaleDraftHistory,
  getOrderedSaleDraftPrintHtml,
  getOrderedSaleDrafts,
  type OrderedSaleDraftSummary
} from '@services/api/accounting/orderedSaleDraftApi';

export function OrderedSaleDraftPage() {
  const { locale, t } = useI18n();
  const { can } = useAccess();
  const canListDrafts = can('invoice_backorder_create.draft.update');
  const canEditItems = can('invoice_backorder_create.fields.items.update') &&
    can('invoice_backorder_create.fields.quantity.update');
  const canWriteProducts = can('invoice_backorder_create.fields.product_stock_id.update') &&
    can('invoice_backorder_create.fields.product_info_id.update');
  const canCreateDraft = can('invoice_backorder_create.draft.create') && canEditItems && canWriteProducts;
  const navigate = useNavigate();
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  function edit(item: OrderedSaleDraftSummary) {
    navigate('/dashboard/accounting/order-sales/create?draft=' + encodeURIComponent(item.id));
  }

  async function show(item: OrderedSaleDraftSummary) {
    setDetailLoading(true);
    setDetail({ id: item.id });
    try {
      const [draft, history] = await Promise.all([
        getOrderedSaleDraft(item.id),
        getOrderedSaleDraftHistory(item.id)
      ]);
      setDetail({
        id: draft.id,
        version: draft.version,
        warehouse_id: draft.warehouseId,
        snapshot: draft.snapshot,
        history
      });
    } catch (reason) {
      setDetail(null);
      toast.error(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setDetailLoading(false);
    }
  }

  async function remove(item: OrderedSaleDraftSummary) {
    if (!window.confirm(t('orderedSales.deleteConfirm'))) return;
    try {
      await deleteOrderedSaleDraft(item.id, item.version);
      await list.refresh().catch(() => undefined);
      toast.success(t('orderedSales.deleted'));
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : String(reason));
    }
  }

  async function print(item: OrderedSaleDraftSummary) {
    const popup = window.open('about:blank', '_blank');
    if (!popup) {
      toast.error(t('customer.export.popupBlocked'));
      return;
    }
    popup.opener = null;
    try {
      const html = await getOrderedSaleDraftPrintHtml(item.id);
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    } catch (reason) {
      popup.close();
      toast.error(reason instanceof Error ? reason.message : String(reason));
    }
  }

  const columns = getOrderedSaleDraftColumns({
    t,
    locale,
    onView: canEditItems ? show : undefined,
    onEdit: canEditItems && canWriteProducts ? edit : undefined,
    onPrint: canEditItems && can('invoice_detail.print') ? print : undefined,
    onDelete: can('invoice_backorder_create.draft.delete') ? remove : undefined
  }).map((column) => {
    if ('accessorKey' in column && column.accessorKey === 'id') {
      return {
        ...column,
        enableColumnFilter: true,
        meta: { label: 'ID', variant: 'text' as const }
      };
    }
    return 'accessorKey' in column && column.accessorKey === 'updatedAt'
      ? column
      : { ...column, enableSorting: false };
  });
  const list = useServerList(
    ['ordered-sale-drafts'],
    columns,
    getOrderedSaleDrafts,
    (data) => data.total,
    { pageSize: 50, enabled: canListDrafts }
  );

  return (
    <PageContainer pageTitle={t('orderedSales.title')} scrollMode='contained' access={canListDrafts}>
      <div className='flex min-h-0 flex-1 flex-col gap-3'>
        <div className='flex items-center justify-end gap-2'>
          <Button variant='outline' onClick={() => navigate('/dashboard/accounting/order-sales/create')}>
            {t('sales.checkout.orderTitle')}
          </Button>
          {canCreateDraft ? (
            <Button onClick={() => navigate('/dashboard/accounting/order-sales/create?draft_mode=1')}>
              <Icons.add data-icon='inline-start' />
              {t('orderedSales.create')}
            </Button>
          ) : null}
          {canListDrafts && (
            <Button variant='outline' onClick={() => void list.refresh().catch(() => undefined)}>
              <Icons.refresh data-icon='inline-start' />
              {t('customer.toolbar.refresh')}
            </Button>
          )}
        </div>
        {canListDrafts && <DataListTable<OrderedSaleDraftSummary>
          ariaLabel={t('orderedSales.title')}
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
            getRowId: (item) => item.id,
            initialState: { pagination: { pageIndex: 0, pageSize: 50 } }
          }}
        />}
      </div>
      {detail ? (
        <ApiRecordDetailDialog
          open
          onOpenChange={(open) => {
            if (!open) setDetail(null);
          }}
          title={t('orderedSales.detailTitle')}
          description={String(detail.id)}
          record={detail}
          loading={detailLoading}
        />
      ) : null}
    </PageContainer>
  );
}

type Translate = ReturnType<typeof useI18n>['t'];

function getOrderedSaleDraftColumns({
  t,
  locale,
  onView,
  onEdit,
  onPrint,
  onDelete
}: {
  t: Translate;
  locale: Locale;
  onView?: (item: OrderedSaleDraftSummary) => Promise<void>;
  onEdit?: (item: OrderedSaleDraftSummary) => void;
  onPrint?: (item: OrderedSaleDraftSummary) => Promise<void>;
  onDelete?: (item: OrderedSaleDraftSummary) => Promise<void>;
}): ColumnDef<DataTableFeatures, OrderedSaleDraftSummary>[] {
  return [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' },
      cell: ({ row }) => <span className='font-mono text-xs'>{row.original.id}</span>
    },
    {
      accessorKey: 'customerName',
      header: ({ column }) => <DataTableColumnHeader column={column} label={t('sales.customer')} />,
      meta: { label: t('sales.customer') }
    },
    {
      accessorKey: 'warehouseName',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('sales.warehouse')} />
      ),
      meta: { label: t('sales.warehouse') }
    },
    {
      accessorKey: 'total',
      header: ({ column }) => <DataTableColumnHeader column={column} label={t('sales.total')} />,
      meta: { label: t('sales.total') },
      cell: ({ row }) =>
        row.original.total === undefined ? '—' : formatCurrency(locale, row.original.total)
    },
    {
      accessorKey: 'plannedPayment',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('orderedSales.plannedPayment')} />
      ),
      meta: { label: t('orderedSales.plannedPayment') },
      cell: ({ row }) =>
        row.original.plannedPayment === undefined
          ? '—'
          : formatCurrency(locale, row.original.plannedPayment)
    },
    {
      accessorKey: 'updatedAt',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('orderedSales.updatedAt')} />
      ),
      meta: { label: t('orderedSales.updatedAt') }
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (onView || onEdit || onPrint || onDelete) ? (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
            <span className='sr-only'>{t('customer.actions.openMenu')}</span>
            <Icons.ellipsis />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
            </DropdownMenuGroup>
            {onView && <DropdownMenuItem onClick={() => void onView(row.original)}>
              <Icons.eye /> {t('customer.actions.view')}
            </DropdownMenuItem>}
            {onEdit && <DropdownMenuItem onClick={() => void onEdit(row.original)}>
              <Icons.edit /> {t('management.action.edit')}
            </DropdownMenuItem>}
            {onPrint && <DropdownMenuItem onClick={() => void onPrint(row.original)}>
              <Icons.printer /> {t('customer.toolbar.print')}
            </DropdownMenuItem>}
            {onDelete && <DropdownMenuItem variant='destructive' onClick={() => void onDelete(row.original)}>
              <Icons.trash /> {t('customer.actions.delete')}
            </DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null
    }
  ];
}
