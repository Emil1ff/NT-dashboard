'use client';

import { useEffect, useMemo } from 'react';
import { parseAsArrayOf, parseAsBoolean, parseAsInteger, useQueryStates } from 'nuqs';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { hydrateProducts, selectProductListRevision } from '@core/store/slices/productSlice';
import { useServerList } from '@shared/hooks/useServerList';
import { getProducts, loadProductAttributePage } from '@services/api/product/productApi';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { LookupCombobox } from '@shared/components/forms/LookupCombobox';
import { Button } from '@shared/components/ui/Button';
import { Badge } from '@shared/components/ui/Badge';
import { Icons } from '@shared/components/Icons';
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
  const revision = useAppSelector(selectProductListRevision);
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { access, can, canNavigate } = useAccess();
  const canSeeRows = can('products.fields.list_table.view');
  const canSearch = canSeeRows && can('products.fields.list_search.view');
  const canFilterAttributes = canSeeRows && can('products.fields.list_attribute_filter.view');
  const canGroupAttributes =
    canFilterAttributes && can('products.fields.list_attribute_group_filter.view');
  const [filters, setFilters] = useQueryStates({
    attribute_id: parseAsArrayOf(parseAsInteger).withDefault([]),
    attribute_group_mode: parseAsBoolean.withDefault(false),
    page: parseAsInteger.withDefault(1)
  });
  const attributeIds = canFilterAttributes
    ? [...new Set(filters.attribute_id)].filter((id) => id > 0)
    : [];
  const grouped = canGroupAttributes && filters.attribute_group_mode;
  function setAttributes(ids: number[]) {
    void setFilters({ attribute_id: ids, page: 1 });
  }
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
  const result = useServerList(
    ['products', revision, attributeIds, grouped],
    columns,
    (options) =>
      getProducts(
        {},
        {
          ...options,
          query: {
            ...options.query,
            attribute_id: attributeIds.length ? attributeIds.join(',') : undefined,
            attribute_group_mode: grouped || undefined
          }
        }
      ),
    (data) => data.total_products,
    { enabled: canSeeRows }
  );
  useEffect(() => {
    if (result.data) dispatch(hydrateProducts({ filters: {}, data: result.data }));
  }, [dispatch, result.data]);

  return (
    <>
      {canFilterAttributes && (
        <div className='mb-4 grid gap-3 rounded-xl border bg-muted/20 p-4 lg:max-w-3xl'>
          <div className='flex items-center justify-between gap-4'>
            <span className='text-sm font-semibold'>{t('product.management.attribute.title')}</span>
            {canGroupAttributes && (
              <label className='flex items-center gap-2 text-xs'>
                <span>{t('product.management.attribute.group')}</span>
                <Switch
                  checked={grouped}
                  onCheckedChange={(value) =>
                    void setFilters({ attribute_group_mode: value, page: 1 })
                  }
                />
              </label>
            )}
          </div>
          <LookupCombobox
            id='product-attribute-filter'
            value=''
            placeholder={t('product.management.attribute.title')}
            lookupKey={['product-filter-attributes', access.branch_id]}
            loadPage={loadProductAttributePage}
            onValueChange={(value) => {
              const id = Number(value);
              if (id > 0 && !attributeIds.includes(id)) setAttributes([...attributeIds, id]);
            }}
          />
          {attributeIds.length > 0 ? (
            <div className='flex flex-wrap gap-2'>
              {attributeIds.map((id) => (
                <Badge key={id} variant='secondary'>
                  {t('product.management.attribute.title')} #{id}
                  <Button
                    size='icon-xs'
                    variant='ghost'
                    aria-label={t('catalog.attributes.removeElement', { index: id })}
                    onClick={() => setAttributes(attributeIds.filter((entry) => entry !== id))}
                  >
                    <Icons.close />
                  </Button>
                </Badge>
              ))}
            </div>
          ) : null}
          {canGroupAttributes && (
            <p className='text-muted-foreground text-xs'>
              {t('product.management.attribute.help')}
            </p>
          )}
        </div>
      )}
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<Product, { onRefresh: () => Promise<void> }>
          ariaLabel={t('product.table.listTitle')}
          fillRows
          showRows={canSeeRows}
          loading={result.loading}
          error={result.error}
          onRetry={
            can('products.fields.list_button_reload.view')
              ? () => void result.refresh().catch(() => undefined)
              : undefined
          }
          options={{
            data: result.data?.products ?? [],
            columns,
            mode: 'server',
            pageCount: result.pageCount,
            shallow: true,
            debounceMs: 300,
            enableRowSelection: can('products.fields.list_bulk_select.view'),
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={ProductTableActions}
          actionProps={{ onRefresh: result.refresh }}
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
