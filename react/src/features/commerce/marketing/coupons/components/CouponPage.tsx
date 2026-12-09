'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import { formatCurrency, formatPercentage, type TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
import { purchaseExportFormats } from '@core/access/accessConfig';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons,
  type DataTableExportColumn
} from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { useServerList } from '@shared/hooks/useServerList';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Badge } from '@shared/components/ui/Badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@shared/components/ui/AlertDialog';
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
  createCoupon,
  deleteCoupon,
  getCoupon,
  getCoupons,
  updateCoupon
} from '@services/api/marketing/coupons/couponApi';
import type { CouponInput, CouponRecord } from '@services/api/marketing/coupons/couponTypes';
import { CouponFormDialog } from './CouponFormDialog';
import { CouponProductsDialog } from './CouponProductsDialog';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function CouponPage() {
  const { t } = useI18n();
  const { can } = useAccess();
  const [formOpen, setFormOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponRecord | null>(null);
  const [productCoupon, setProductCoupon] = useState<CouponRecord | null>(null);

  async function save(values: CouponInput) {
    if (editingCoupon) await updateCoupon(editingCoupon.id, values);
    else await createCoupon(values);
    void list.refresh().catch(() => undefined);
    setFormOpen(false);
    setEditingCoupon(null);
    toast.success(editingCoupon ? t('management.form.updated') : t('marketing.coupon.created'));
  }

  async function openDetails(item: CouponRecord) {
    try {
      setEditingCoupon(await getCoupon(item.id));
      setFormOpen(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('product.loadError'));
    }
  }

  async function refresh() {
    try {
      await list.refresh();
      toast.success(t('marketing.refreshed'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('product.loadError'));
    }
  }

  async function remove(item: CouponRecord) {
    try {
      await deleteCoupon(item.id);
      void list.refresh().catch(() => undefined);
      toast.success(t('marketing.coupon.deleted'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('marketing.coupon.deleteError'));
      throw error;
    }
  }

  const columns = getCouponColumns(
    t,
    can('coupons.search'),
    openDetails,
    setProductCoupon,
    remove
  ).filter((column) => column.id !== 'actions' || can('coupons.fields.action.view'));
  const list = useServerList(['coupons'], columns, getCoupons, (data) => data.total);

  return (
    <PageContainer pageTitle={t('marketing.coupon.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<CouponRecord, Omit<CouponActionsProps, 'table'>>
          ariaLabel={t('marketing.coupon.title')}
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
          actionComponent={CouponActions}
          actionProps={{
            onCreate: () => {
              setEditingCoupon(null);
              setFormOpen(true);
            },
            onRefresh: refresh
          }}
        />
      </div>
      {formOpen &&
      can(editingCoupon ? 'coupon_create_edit.update' : 'coupon_create_edit.create') ? (
        <CouponFormDialog
          open={formOpen}
          onOpenChange={(nextOpen) => {
            setFormOpen(nextOpen);
            if (!nextOpen) setEditingCoupon(null);
          }}
          onSave={save}
          coupon={editingCoupon}
        />
      ) : null}
      {productCoupon && can('coupons.products.view') ? (
        <CouponProductsDialog
          coupon={productCoupon}
          open
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setProductCoupon(null);
          }}
        />
      ) : null}
    </PageContainer>
  );
}

function getCouponColumns(
  t: Translate,
  canSearch: boolean,
  onView: (item: CouponRecord) => void,
  onProducts: (item: CouponRecord) => void,
  onDelete: (item: CouponRecord) => Promise<void>
): ColumnDef<DataTableFeatures, CouponRecord>[] {
  return [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' },
      cell: ({ row }) => (
        <span className='text-muted-foreground tabular-nums'>{row.original.id}</span>
      )
    },
    {
      accessorKey: 'bannerName',
      header: t('marketing.coupon.field.banner'),
      enableSorting: false,
      meta: { label: t('marketing.coupon.field.banner') },
      cell: ({ row }) => (
        <div className='flex size-10 items-center justify-center overflow-hidden rounded-lg border bg-muted/40 text-muted-foreground'>
          <Icons.media className='size-5' aria-label={row.original.bannerName ?? undefined} />
        </div>
      )
    },
    {
      accessorKey: 'title',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.coupon.field.title')} />
      ),
      enableColumnFilter: canSearch,
      meta: {
        label: t('marketing.coupon.field.title'),
        placeholder: t('marketing.coupon.search'),
        variant: 'text',
        icon: Icons.search
      },
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
    },
    {
      accessorKey: 'code',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.coupon.field.code')} />
      ),
      meta: { label: t('marketing.coupon.field.code') },
      cell: ({ cell }) => <span className='font-mono text-xs'>{cell.getValue<string>()}</span>
    },
    {
      accessorKey: 'discount',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.coupon.field.discount')} />
      ),
      meta: { label: t('marketing.coupon.field.discount') },
      cell: ({ row }) => <CouponDiscount item={row.original} />
    },
    {
      id: 'duration',
      accessorFn: (row) => `${row.startDate} ${row.endDate}`,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.coupon.field.duration')} />
      ),
      meta: { label: t('marketing.coupon.field.duration') },
      cell: ({ row }) => (
        <span className='whitespace-nowrap'>
          {row.original.startDate}
          {row.original.endDate ? ` — ${row.original.endDate}` : ''}
        </span>
      )
    },
    {
      accessorKey: 'minimumPurchase',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.coupon.field.minimumAmount')} />
      ),
      meta: { label: t('marketing.coupon.field.minimumAmount') },
      cell: ({ cell }) => <CurrencyValue value={cell.getValue<number>()} />
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      meta: { label: t('customer.field.status') },
      cell: ({ row }) => <StatusBadge status={row.original.status} />
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <MarketingRowActions
          item={row.original}
          onView={onView}
          onProducts={onProducts}
          onDelete={onDelete}
        />
      )
    }
  ];
}

function CouponDiscount({ item }: { item: CouponRecord }) {
  const { locale } = useI18n();
  return (
    <span className='tabular-nums'>
      {item.discountType === 'percent'
        ? formatPercentage(locale, item.discount)
        : formatCurrency(locale, item.discount)}
    </span>
  );
}

function CurrencyValue({ value }: { value: number }) {
  const { locale } = useI18n();
  return <span className='tabular-nums'>{formatCurrency(locale, value)}</span>;
}

export function StatusBadge({ status }: { status: CouponRecord['status'] }) {
  const { t } = useI18n();
  return (
    <Badge variant={status === 'active' ? 'default' : 'secondary'}>
      {t(status === 'active' ? 'customer.status.active' : 'customer.status.inactive')}
    </Badge>
  );
}

function MarketingRowActions({
  item,
  onView,
  onProducts,
  onDelete
}: {
  item: CouponRecord;
  onView: (item: CouponRecord) => void;
  onProducts: (item: CouponRecord) => void;
  onDelete: (item: CouponRecord) => Promise<void>;
}) {
  const { t } = useI18n();
  const { can } = useAccess();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const canEdit = can('coupon_create_edit.update');
  const canDelete = can('coupons.delete');
  const canProducts = can('coupons.products.view');
  if (!canEdit && !canDelete && !canProducts) return null;
  return (
    <>
      {canDelete && (
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('management.delete.title')}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('management.delete.description', { name: item.title })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
              <AlertDialogAction
                variant='destructive'
                onClick={async (event) => {
                  event.preventDefault();
                  try {
                    await onDelete(item);
                    setDeleteOpen(false);
                  } catch {
                    // The page reports the API error and leaves the confirmation open.
                  }
                }}
              >
                {t('customer.actions.delete')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
          <span className='sr-only'>{t('customer.actions.openMenu')}</span>
          <Icons.ellipsis className='size-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
          </DropdownMenuGroup>
          {canEdit && (
            <DropdownMenuItem onClick={() => onView(item)}>
              <Icons.eye className='mr-2 size-4' />
              {t('customer.actions.edit')}
            </DropdownMenuItem>
          )}
          {canProducts && (
            <DropdownMenuItem onClick={() => onProducts(item)}>
              <Icons.inventory className='mr-2 size-4' />
              {t('marketing.coupon.products.title')}
            </DropdownMenuItem>
          )}
          {canDelete && (
            <DropdownMenuItem variant='destructive' onClick={() => setDeleteOpen(true)}>
              <Icons.trash className='mr-2 size-4' />
              {t('customer.actions.delete')}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

interface CouponActionsProps {
  table: ReactTable<DataTableFeatures, CouponRecord, unknown>;
  onCreate: () => void;
  onRefresh: () => void;
}

function CouponActions({ table, onCreate, onRefresh }: CouponActionsProps) {
  const { locale, t } = useI18n();
  const { can } = useAccess();
  const formats = purchaseExportFormats.filter((format) => can(`coupons.${format}`));
  const columns: DataTableExportColumn<CouponRecord>[] = [
    { label: 'ID', getValue: (item) => item.id },
    { label: t('marketing.coupon.field.title'), getValue: (item) => item.title },
    { label: t('marketing.coupon.field.code'), getValue: (item) => item.code },
    { label: t('marketing.coupon.field.discount'), getValue: (item) => item.discount },
    { label: t('marketing.coupon.field.startDate'), getValue: (item) => item.startDate },
    { label: t('marketing.coupon.field.endDate'), getValue: (item) => item.endDate },
    {
      label: t('marketing.coupon.field.minimumAmount'),
      getValue: (item) => item.minimumPurchase
    }
  ];
  return (
    <DataTableActionGroup>
      {can('coupon_create_edit.create') && (
        <Button onClick={onCreate}>
          <Icons.add data-icon='inline-start' />
          {t('warehouse.add')}
        </Button>
      )}
      {formats.length > 0 && (
        <DataTableExportButtons<CouponRecord>
          table={table}
          columns={columns}
          fileName='coupons'
          title={t('marketing.coupon.title')}
          locale={locale}
          labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
          popupBlockedMessage={t('customer.export.popupBlocked')}
          pdfHintMessage={t('customer.export.pdfHint')}
          formats={formats}
        />
      )}
      {can('coupons.reload') && (
        <Button variant='outline' onClick={onRefresh}>
          <Icons.refresh data-icon='inline-start' />
          {t('customer.toolbar.refresh')}
        </Button>
      )}
    </DataTableActionGroup>
  );
}
