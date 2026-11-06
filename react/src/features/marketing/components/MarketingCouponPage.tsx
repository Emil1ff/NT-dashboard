'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import {
  formatCurrency,
  formatPercentage,
  type TranslationKey
} from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons,
  type DataTableExportColumn
} from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { createCoupon, getCoupons } from '@services/api/marketing/marketingApi';
import type {
  CouponInput,
  CouponRecord,
  MarketingResponse
} from '@services/api/marketing/marketingTypes';
import { CouponFormDialog } from './CouponFormDialog';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function MarketingCouponPage({ data }: { data: MarketingResponse<CouponRecord> }) {
  const { t } = useI18n();
  const [items, setItems] = useState(data.items);
  const [formOpen, setFormOpen] = useState(false);

  async function save(values: CouponInput, configureProducts: boolean) {
    const response = await createCoupon(values);
    setItems(response.items);
    setFormOpen(false);
    toast.success(t('marketing.coupon.created'));
    if (configureProducts) toast.info(t('marketing.coupon.configureProducts'));
  }

  async function refresh() {
    const response = await getCoupons();
    setItems(response.items);
    toast.success(t('marketing.refreshed'));
  }

  return (
    <PageContainer pageTitle={t('marketing.coupon.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<CouponRecord, Omit<CouponActionsProps, 'table'>>
          ariaLabel={t('marketing.coupon.title')}
          fillRows
          options={{
            data: items,
            columns: getCouponColumns(t),
            mode: 'client',
            shallow: true,
            debounceMs: 300,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={CouponActions}
          actionProps={{ onCreate: () => setFormOpen(true), onRefresh: refresh }}
        />
      </div>
      {formOpen ? (
        <CouponFormDialog open={formOpen} onOpenChange={setFormOpen} onSave={save} />
      ) : null}
    </PageContainer>
  );
}

function getCouponColumns(t: Translate): ColumnDef<DataTableFeatures, CouponRecord>[] {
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
      enableColumnFilter: true,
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
      cell: ({ row }) => <MarketingRowActions label={row.original.title} />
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

export function MarketingRowActions({ label }: { label: string }) {
  const { t } = useI18n();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
        <span className='sr-only'>{t('customer.actions.openMenu')}</span>
        <Icons.ellipsis className='size-4' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => toast.info(t('marketing.details', { label }))}>
          <Icons.eye className='mr-2 size-4' />
          {t('customer.actions.view')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface CouponActionsProps {
  table: ReactTable<DataTableFeatures, CouponRecord, unknown>;
  onCreate: () => void;
  onRefresh: () => void;
}

function CouponActions({ table, onCreate, onRefresh }: CouponActionsProps) {
  const { locale, t } = useI18n();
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
      <Button onClick={onCreate}>
        <Icons.add data-icon='inline-start' />
        {t('warehouse.add')}
      </Button>
      <DataTableExportButtons<CouponRecord>
        table={table}
        columns={columns}
        fileName='coupons'
        title={t('marketing.coupon.title')}
        locale={locale}
        labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
        popupBlockedMessage={t('customer.export.popupBlocked')}
        pdfHintMessage={t('customer.export.pdfHint')}
      />
      <Button variant='outline' onClick={onRefresh}>
        <Icons.refresh data-icon='inline-start' />
        {t('customer.toolbar.refresh')}
      </Button>
    </DataTableActionGroup>
  );
}
