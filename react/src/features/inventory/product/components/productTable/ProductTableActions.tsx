'use client';

import { toast } from 'sonner';
import type { ReactTable } from '@tanstack/react-table';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  fetchProducts,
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
  table
}: {
  table: ReactTable<DataTableFeatures, Product, unknown>;
}) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectProductListStatus);
  const { locale, t } = useI18n();
  const { can } = useAccess();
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
  async function refresh() {
    try {
      await dispatch(fetchProducts({})).unwrap();
      toast.success(t('product.management.refresh.success'));
    } catch {
      toast.error(t('product.management.refresh.error'));
    }
  }
  return (
    <DataTableActionGroup>
      {can('product_create_edit.create') ? (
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
      {exportFormats.length > 0 ? (
        <DataTableExportButtons<Product>
          table={table}
          columns={[
            { label: t('product.field.name'), getValue: (item) => item.name },
            { label: t('product.management.field.muk'), getValue: (item) => item.muk },
            { label: t('product.management.field.sku'), getValue: (item) => item.sku },
            { label: t('product.management.field.barcode'), getValue: (item) => item.barcode },
            {
              label: t('product.management.field.stockQuantity'),
              getValue: (item) => item.stockQuantity
            },
            { label: t('product.management.field.salePrice'), getValue: (item) => item.salePrice }
          ]}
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
