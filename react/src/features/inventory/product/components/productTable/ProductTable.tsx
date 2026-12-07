'use client';

import { useMemo, useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  fetchProducts,
  selectProductError,
  selectProductListStatus,
  selectProducts
} from '@core/store/slices/productSlice';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Input } from '@shared/components/ui/Input';
import { Switch } from '@shared/components/ui/Switch';
import type { Product } from '@services/api/product/productTypes';
import { ProductFormDialog } from '../ProductFormDialog';
import { ProductImportDialog } from '../ProductImportDialog';
import { getProductColumns } from './ProductColumns';
import { ProductDeleteDialog } from './ProductDeleteDialog';
import { ProductTableActions } from './ProductTableActions';
import { useAccess } from '@core/access/AccessProvider';
import { productListColumns } from '@core/access/accessConfig';

export function ProductTable() {
  const products = useAppSelector(selectProducts);
  const status = useAppSelector(selectProductListStatus);
  const error = useAppSelector(selectProductError);
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { can, canNavigate } = useAccess();
  const canSeeRows = can('products.fields.list_table.view');
  const canSearch = canSeeRows && can('products.fields.list_search.view');
  const canFilterAttributes = can('products.fields.list_attribute_filter.view');
  const canGroupAttributes = can('products.fields.list_attribute_group_filter.view');
  const [groupAttributes, setGroupAttributes] = useState(false);
  const columns = useMemo(
    () =>
      getProductColumns(t, canSearch).filter((column) => {
        const id = column.id ?? ('accessorKey' in column ? column.accessorKey : '');
        if (id === 'id') return true;
        if (id === 'printBarcode' && !can('products.barcode.print')) return false;
        if (id === 'stockPrice' && !can('product_stocks.stock_and_price.open')) return false;
        const permission = productListColumns[id as keyof typeof productListColumns];
        return canSeeRows && Boolean(permission && can(permission));
      }),
    [can, canSearch, canSeeRows, t]
  );
  return (
    <>
      {(canFilterAttributes || canGroupAttributes) && (
        <div className='mb-4 grid gap-3 rounded-xl border bg-muted/20 p-4 lg:max-w-3xl'>
          <div className='flex items-center justify-between gap-4'>
            <span className='text-sm font-semibold'>{t('product.management.attribute.title')}</span>
            {canGroupAttributes && (
              <label className='flex items-center gap-2 text-xs'>
                <span>{t('product.management.attribute.group')}</span>
                <Switch checked={groupAttributes} onCheckedChange={setGroupAttributes} />
              </label>
            )}
          </div>
          {canFilterAttributes && (
            <Input
              placeholder={t('product.management.attribute.all')}
              aria-label={t('product.management.attribute.title')}
            />
          )}
          <p className='text-muted-foreground text-xs'>{t('product.management.attribute.help')}</p>
        </div>
      )}
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<Product>
          ariaLabel={t('product.table.listTitle')}
          fillRows
          showRows={canSeeRows}
          loading={status === 'idle' || status === 'loading'}
          error={status === 'failed' ? (error ?? t('common.error')) : ''}
          onRetry={
            can('products.fields.list_button_reload.view')
              ? () => void dispatch(fetchProducts({}))
              : undefined
          }
          options={{
            data: products,
            columns,
            mode: 'client',
            shallow: true,
            debounceMs: 300,
            enableRowSelection: can('products.fields.list_bulk_select.view'),
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={ProductTableActions}
        />
      </div>
      {canNavigate('products.create') || can('product_create_edit.update') ? (
        <ProductFormDialog />
      ) : null}
      {can('products.import') && can('products.fields.list_button_import.view') ? (
        <ProductImportDialog />
      ) : null}
      {can('products.delete') ? <ProductDeleteDialog /> : null}
    </>
  );
}
