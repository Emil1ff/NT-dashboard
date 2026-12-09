'use client';

import { toast } from 'sonner';
import type { ReactTable } from '@tanstack/react-table';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  openProductCreate,
  openProductImport,
  selectProductListStatus
} from '@core/store/slices/productSlice';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons
} from '@shared/components/dataTable/DataTableActions';
import { Button } from '@shared/components/ui/Button';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { Product } from '@services/api/product/productTypes';
import { useAccess } from '@core/access/AccessProvider';

export function ProductTableActions({
  table,
  onRefresh
}: {
  onRefresh: () => Promise<void>;
  table: ReactTable<DataTableFeatures, Product, unknown>;
}) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectProductListStatus);
  const { locale, t } = useI18n();
  const { can, canNavigate } = useAccess();
  const exportFormats = (
    [
      ['csv', 'products.fields.list_button_csv.view'],
      ['excel', 'products.fields.list_button_excel.view'],
      ['pdf', 'products.fields.list_button_pdf.view'],
      ['print', 'products.fields.list_button_print.view']
    ] as const
  )
    .filter(([, permission]) => can(permission))
    .map(([format]) => format);
  const exportColumns = (
    [
      ['name', 'product.field.name', 'products.fields.list_name.view'],
      ['muk', 'product.management.field.muk', 'products.fields.list_identity.view'],
      ['sku', 'product.management.field.sku', 'products.fields.list_identity.view'],
      [
        'stockQuantity',
        'product.management.field.stockQuantity',
        'products.fields.list_stock_quantity.view'
      ],
      ['salePrice', 'product.management.field.salePrice', 'products.fields.list_selling_price.view']
    ] as const
  )
    .filter(([, , permission]) => can(permission))
    .map(([key, label]) => ({
      label: t(label),
      getValue: (item: Product) => item[key]
    }));
  async function refresh() {
    try {
      await onRefresh();
      toast.success(t('product.management.refresh.success'));
    } catch {
      toast.error(t('product.management.refresh.error'));
    }
  }
  return (
    <DataTableActionGroup>
      {canNavigate('products.create') ? (
        <Button onClick={() => dispatch(openProductCreate())}>
          <Icons.add data-icon='inline-start' />
          {t('product.action.add')}
        </Button>
      ) : null}
      {can('products.import') && can('products.fields.list_button_import.view') ? (
        <Button variant='outline' onClick={() => dispatch(openProductImport())}>
          <Icons.upload data-icon='inline-start' />
          {t('product.management.action.import')}
        </Button>
      ) : null}
      {can('products.fields.list_table.view') &&
      exportFormats.length > 0 &&
      exportColumns.length > 0 ? (
        <DataTableExportButtons<Product>
          table={table}
          columns={exportColumns}
          fileName='products'
          title={t('product.table.listTitle')}
          locale={locale}
          labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
          popupBlockedMessage={t('customer.export.popupBlocked')}
          pdfHintMessage={t('customer.export.pdfHint')}
          formats={exportFormats}
        />
      ) : null}
      {can('products.fields.list_button_reload.view') ? (
        <Button variant='outline' disabled={status === 'loading'} onClick={refresh}>
          <Icons.refresh
            data-icon='inline-start'
            className={status === 'loading' ? 'motion-safe:animate-spin' : undefined}
          />
          {t('customer.toolbar.refresh')}
        </Button>
      ) : null}
    </DataTableActionGroup>
  );
}
