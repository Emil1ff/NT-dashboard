'use client';

import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch } from '@core/store/hooks';
import { openProductEdit } from '@core/store/slices/productSlice';
import { Icons } from '@shared/components/Icons';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { Button, buttonVariants } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { useServerList } from '@shared/hooks/useServerList';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { getCatalogAttribute, getCatalogAttributeProducts } from '@services/api/catalog/catalogApi';
import type { CatalogAttributeProduct } from '@services/api/catalog/catalogTypes';

const productQueryKeys = {
  page: 'attributeProductPage',
  perPage: 'attributeProductPerPage',
  sort: 'attributeProductSort',
  filterPrefix: 'attributeProduct.'
};

function attributeProductColumns(
  can: ReturnType<typeof useAccess>['can'],
  t: ReturnType<typeof useI18n>['t'],
  canOpenProduct: boolean,
  editProduct?: (id: number) => void
) {
  const columns: ColumnDef<DataTableFeatures, CatalogAttributeProduct>[] = [];
  if (can('attribute_detail.fields.products_row_index.view')) {
    columns.push({ accessorKey: 'id', header: 'ID', enableSorting: false, enableHiding: false });
  }
  if (can('attribute_detail.fields.product_name.view')) {
    columns.push({
      accessorKey: 'name',
      enableColumnFilter: true,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('product.field.name')} />
      ),
      meta: { label: t('product.field.name'), variant: 'text' }
    });
  }
  if (can('attribute_detail.fields.product_code.view')) {
    columns.push({ accessorKey: 'code', header: 'MUK / SKU', enableSorting: false });
  }
  if (can('attribute_detail.fields.product_category.view')) {
    columns.push({
      accessorKey: 'category',
      header: t('product.field.category'),
      enableSorting: false
    });
  }
  if (can('attribute_detail.fields.product_stock_quantity.view')) {
    columns.push({
      accessorKey: 'stockQuantity',
      header: t('product.management.field.stockQuantity'),
      enableSorting: false
    });
  }
  if (can('attribute_detail.fields.products_action.view') && (canOpenProduct || editProduct)) {
    columns.push({
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      cell: ({ row }) => (
        <div className='flex justify-end gap-2'>
          {canOpenProduct ? (
            <Link
              className={buttonVariants({ variant: 'outline', size: 'icon-sm' })}
              aria-label={t('customer.actions.view')}
              href={'/dashboard/product/' + row.original.id}
            >
              <Icons.eye aria-hidden='true' />
            </Link>
          ) : null}
          {editProduct ? (
            <Button
              variant='outline'
              size='icon-sm'
              aria-label={t('customer.actions.edit')}
              onClick={() => editProduct(row.original.id)}
            >
              <Icons.edit aria-hidden='true' />
            </Button>
          ) : null}
        </div>
      )
    });
  }
  return columns;
}

export function CatalogAttributeDetailDialog({
  attributeId,
  onClose
}: {
  attributeId: number;
  onClose: () => void;
}) {
  const { access, can, canNavigate } = useAccess();
  const { t } = useI18n();
  const dispatch = useAppDispatch();
  const detail = useQuery({
    queryKey: ['catalog-attribute', attributeId, access.branch_id, access.permissions],
    queryFn: ({ signal }) => getCatalogAttribute(attributeId, signal),
    retry: false
  });

  const showItemId = can('attribute_detail.fields.attribute_item_row_index.view');
  const showItemName = can('attribute_detail.fields.attribute_items.view');
  const showColor = can('attribute_detail.fields.color.view');
  const showImage = can('attribute_detail.fields.image.view');
  const canEditProduct = can('product_create_edit.update');
  const canOpenProduct = canNavigate('products.detail');
  const canAssign =
    can('attribute_detail.products.assign') &&
    canNavigate('products') &&
    can('products.fields.list_table.view') &&
    can('products.fields.list_attribute_filter.view');

  const columns = attributeProductColumns(
    can,
    t,
    canOpenProduct,
    canEditProduct ? (id) => {
      dispatch(openProductEdit(id));
      onClose();
    } : undefined
  );
  const showProducts = columns.length > 0;
  const products = useServerList(
    ['catalog-attribute-products', attributeId],
    columns,
    (options) => getCatalogAttributeProducts(attributeId, options),
    (response) => response.total,
    { enabled: showProducts, pageSize: 25, queryKeys: productQueryKeys }
  );

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-4xl'>
        <DialogHeader className='border-b px-5 py-4 pr-12'>
          <DialogTitle>
            {detail.data?.name || t('catalog.attributes.singular') + ' #' + attributeId}
          </DialogTitle>
          <DialogDescription>{t('catalog.attributes.detailDescription')}</DialogDescription>
        </DialogHeader>
        <div className='min-h-0 space-y-5 overflow-y-auto p-5'>
          {detail.isPending ? <p role='status'>{t('common.loading')}</p> : null}
          {detail.error ? (
            <div className='space-y-2' role='alert'>
              <p className='text-destructive'>{detail.error.message}</p>
              <Button variant='outline' onClick={() => void detail.refetch()}>
                {t('common.tryAgain')}
              </Button>
            </div>
          ) : null}
          {detail.data?.status && can('attribute_detail.fields.status.view') ? (
            <p className='text-sm'>
              {t('customer.field.status')} ·{' '}
              {t(
                detail.data.status === 'active'
                  ? 'customer.status.active'
                  : 'customer.status.inactive'
              )}
            </p>
          ) : null}
          {detail.data && (showItemId || showItemName || showColor || showImage) ? (
            <section className='space-y-3'>
              <h3 className='font-medium'>{t('catalog.attributes.elements')}</h3>
              {detail.data.elements.length ? (
                <ul className='grid gap-2 sm:grid-cols-2'>
                  {detail.data.elements.map((element) => (
                    <li key={element.id} className='flex items-center gap-3 rounded-md border p-3'>
                      {showImage && element.imageUrl ? (
                        <img
                          src={element.imageUrl}
                          alt={showItemName ? element.name : ''}
                          className='size-10 rounded object-cover'
                        />
                      ) : null}
                      {showItemId ? (
                        <span className='text-muted-foreground'>#{element.id}</span>
                      ) : null}
                      {showItemName ? <span>{element.name}</span> : null}
                      {showColor && element.color ? (
                        <span className='flex items-center gap-2 font-mono text-sm'>
                          <span
                            aria-hidden='true'
                            className='size-4 rounded border'
                            style={{ backgroundColor: element.color }}
                          />
                          {element.color}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className='text-muted-foreground'>{t('common.noResults')}</p>
              )}
            </section>
          ) : null}
          {detail.isSuccess && showProducts ? (
            <section className='space-y-3'>
              <h3 className='font-medium'>{t('catalog.attributes.products')}</h3>
              <DataListTable<CatalogAttributeProduct>
                ariaLabel={t('catalog.attributes.products')}
                loading={products.loading}
                error={products.error}
                onRetry={() => void products.refresh().catch(() => undefined)}
                options={{
                  data: products.data?.items ?? [],
                  columns,
                  mode: 'server',
                  pageCount: products.pageCount,
                  queryKeys: productQueryKeys,
                  initialState: {
                    pagination: { pageIndex: 0, pageSize: 25 },
                    columnPinning: { start: [], end: ['actions'] }
                  }
                }}
              />
            </section>
          ) : null}
        </div>
        <DialogFooter className='m-0 px-5 py-3'>
          <Button variant='outline' onClick={onClose}>
            {t('common.close')}
          </Button>
          {detail.isSuccess && canAssign ? (
            <Link className={buttonVariants()} href={'/dashboard/product?attribute_id=' + attributeId}>
              {t('catalog.attributes.openProducts')}
            </Link>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
