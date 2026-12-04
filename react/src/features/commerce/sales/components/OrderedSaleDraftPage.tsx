'use client';

import { useCallback, useEffect, useState } from 'react';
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
  createOrderedSaleDraft,
  deleteOrderedSaleDraft,
  getOrderedSaleDraft,
  getOrderedSaleDraftHistory,
  getOrderedSaleDraftOptions,
  getOrderedSaleDraftPrintHtml,
  getOrderedSaleDrafts,
  updateOrderedSaleDraft,
  type OrderedSaleDraftDetail,
  type OrderedSaleDraftFormValues,
  type OrderedSaleDraftOption,
  type OrderedSaleDraftSummary
} from '@services/api/accounting/orderedSaleDraftApi';
import { OrderedSaleDraftEditorDialog } from './OrderedSaleDraftEditorDialog';

interface DraftOptions {
  warehouses: OrderedSaleDraftOption[];
  customers: OrderedSaleDraftOption[];
}

export function OrderedSaleDraftPage() {
  const { locale, t } = useI18n();
  const { can } = useAccess();
  const navigate = useNavigate();
  const [items, setItems] = useState<OrderedSaleDraftSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<OrderedSaleDraftDetail | null>(null);
  const [options, setOptions] = useState<DraftOptions>({ warehouses: [], customers: [] });
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async (requestedPage: number) => {
    setLoading(true);
    try {
      const result = await getOrderedSaleDrafts(requestedPage);
      setItems(result.items);
      setPage(result.page);
      setHasMore(result.hasMore);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const result = await getOrderedSaleDrafts(1);
        if (!active) return;
        setItems(result.items);
        setPage(result.page);
        setHasMore(result.hasMore);
        setError('');
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : String(reason));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function loadOptions(): Promise<DraftOptions> {
    const result = await getOrderedSaleDraftOptions();
    setOptions(result);
    return result;
  }

  async function create() {
    try {
      await loadOptions();
      setEditing(null);
      setEditorOpen(true);
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : String(reason));
    }
  }

  async function edit(item: OrderedSaleDraftSummary) {
    try {
      const [draft] = await Promise.all([getOrderedSaleDraft(item.id), loadOptions()]);
      setEditing(draft);
      setEditorOpen(true);
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : String(reason));
    }
  }

  async function save(values: OrderedSaleDraftFormValues) {
    if (editing) await updateOrderedSaleDraft(editing, values);
    else await createOrderedSaleDraft(values);
    setEditorOpen(false);
    setEditing(null);
    await load(page);
    toast.success(t(editing ? 'orderedSales.updated' : 'orderedSales.created'));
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
      await load(page);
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
    onView: show,
    onEdit: edit,
    onPrint: print,
    onDelete: remove
  });

  return (
    <PageContainer pageTitle={t('orderedSales.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col gap-3'>
        <div className='flex items-center justify-end gap-2'>
          <Button variant='outline' onClick={() => navigate('/dashboard/accounting/order-sales')}>
            {t('sales.checkout.orderTitle')}
          </Button>
          {can('invoice_backorder_create.draft.create') ? (
            <Button onClick={() => void create()}>
              <Icons.add data-icon='inline-start' />
              {t('orderedSales.create')}
            </Button>
          ) : null}
          <Button variant='outline' onClick={() => void load(page)}>
            <Icons.refresh data-icon='inline-start' />
            {t('customer.toolbar.refresh')}
          </Button>
        </div>
        {error ? (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        ) : null}
        {loading ? <p className='text-sm text-muted-foreground'>{t('branch.loading')}</p> : null}
        {!loading && !error ? (
          <div className='flex min-h-0 flex-1 flex-col gap-3'>
            <DataListTable<OrderedSaleDraftSummary>
              ariaLabel={t('orderedSales.title')}
              fillRows
              options={{
                data: items,
                columns,
                mode: 'client',
                shallow: true,
                getRowId: (item) => item.id,
                initialState: { pagination: { pageIndex: 0, pageSize: 50 } }
              }}
            />
            <div className='flex justify-end gap-2'>
              <Button variant='outline' disabled={page <= 1} onClick={() => void load(page - 1)}>
                {t('common.previous')}
              </Button>
              <Button variant='outline' disabled={!hasMore} onClick={() => void load(page + 1)}>
                {t('common.next')}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
      {editorOpen ? (
        <OrderedSaleDraftEditorDialog
          key={editing?.id ?? 'new'}
          open
          draft={editing}
          warehouses={options.warehouses}
          customers={options.customers}
          onOpenChange={(open) => {
            setEditorOpen(open);
            if (!open) setEditing(null);
          }}
          onSave={save}
        />
      ) : null}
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
  onView: (item: OrderedSaleDraftSummary) => Promise<void>;
  onEdit: (item: OrderedSaleDraftSummary) => Promise<void>;
  onPrint: (item: OrderedSaleDraftSummary) => Promise<void>;
  onDelete: (item: OrderedSaleDraftSummary) => Promise<void>;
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
      cell: ({ row }) => (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
            <span className='sr-only'>{t('customer.actions.openMenu')}</span>
            <Icons.ellipsis />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuItem onClick={() => void onView(row.original)}>
              <Icons.eye /> {t('customer.actions.view')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void onEdit(row.original)}>
              <Icons.edit /> {t('management.action.edit')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void onPrint(row.original)}>
              <Icons.printer /> {t('customer.toolbar.print')}
            </DropdownMenuItem>
            <DropdownMenuItem variant='destructive' onClick={() => void onDelete(row.original)}>
              <Icons.trash /> {t('customer.actions.delete')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )
    }
  ];
}
