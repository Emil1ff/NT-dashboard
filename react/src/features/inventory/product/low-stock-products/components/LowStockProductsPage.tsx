'use client';

import { useMemo } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import type { TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { useServerList } from '@shared/hooks/useServerList';
import { getProducts } from '@services/api/product/productApi';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Avatar, AvatarFallback, AvatarImage } from '@shared/components/ui/Avatar';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { Product } from '@services/api/product/productTypes';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

function columns(t: Translate): ColumnDef<DataTableFeatures, Product>[] {
  return [
    { accessorKey: 'id', header: 'ID', enableHiding: false, enableSorting: false },
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('product.field.name')} />
      ),
      cell: ({ cell }) => <span className='min-w-56 font-medium'>{cell.getValue<string>()}</span>,
      meta: { label: t('product.field.name') }
    },
    { accessorKey: 'sku', header: 'SKU', meta: { label: 'SKU' } },
    {
      accessorKey: 'barcode',
      header: t('product.management.field.barcode'),
      meta: { label: t('product.management.field.barcode') }
    },
    {
      accessorKey: 'purchasePrice',
      enableSorting: false,
      header: t('product.management.field.purchasePrice'),
      meta: { label: t('product.management.field.purchasePrice') },
      cell: ({ cell }) => `${Number(cell.getValue()).toFixed(2)} ₼`
    },
    {
      accessorKey: 'photo_url',
      id: 'photo_url',
      header: t('product.field.image'),
      meta: { label: t('product.field.image') },
      cell: ({ row }) => (
        <Avatar className='rounded-lg'>
          <AvatarImage src={row.original.photo_url} />
          <AvatarFallback className='rounded-lg'>P</AvatarFallback>
        </Avatar>
      )
    },
    {
      accessorKey: 'alertQuantity',
      header: t('product.management.field.alertQuantity'),
      meta: { label: t('product.management.field.alertQuantity') }
    },
    {
      accessorKey: 'stockQuantity',
      header: t('product.management.field.stockQuantity'),
      meta: { label: t('product.management.field.stockQuantity') }
    }
  ];
}

export function LowStockProductsPage() {
  const { t } = useI18n();
  const tableColumns = useMemo(() => columns(t), [t]);
  const list = useServerList(
    ['low-stock'],
    tableColumns,
    (options) => getProducts({}, { ...options, query: { ...options.query, low_stock: 1 } }),
    (data) => data.total_products
  );
  return (
    <PageContainer pageTitle={t('product.health.lowStock.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<Product>
          ariaLabel={t('product.health.lowStock.title')}
          fillRows
          loading={list.loading}
          error={list.error}
          onRetry={() => void list.refresh().catch(() => undefined)}
          options={{
            data: list.data?.products ?? [],
            columns: tableColumns,
            mode: 'server',
            pageCount: list.pageCount,
            shallow: true,
            initialState: { pagination: { pageIndex: 0, pageSize: 20 } }
          }}
        />
      </div>
    </PageContainer>
  );
}
