'use client';

import { useMemo, useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectProducts } from '@core/store/slices/productSlice';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Input } from '@shared/components/ui/Input';
import { Switch } from '@shared/components/ui/Switch';
import type { Product } from '@services/api/product/productTypes';
import { ProductFormDialog } from '../ProductFormDialog';
import { ProductImportDialog } from '../ProductImportDialog';
import { ProductTransferDialog } from '../ProductTransferDialog';
import { getProductColumns } from './ProductColumns';
import { ProductDeleteDialog } from './ProductDeleteDialog';
import { ProductTableActions } from './ProductTableActions';

export function ProductTable() {
  const products = useAppSelector(selectProducts);
  const { t } = useI18n();
  const [groupAttributes, setGroupAttributes] = useState(false);
  const columns = useMemo(() => getProductColumns(t), [t]);
  return (
    <>
      <div className='mb-4 grid gap-3 rounded-xl border bg-muted/20 p-4 lg:max-w-3xl'>
        <div className='flex items-center justify-between gap-4'>
          <span className='text-sm font-semibold'>{t('product.management.attribute.title')}</span>
          <label className='flex items-center gap-2 text-xs'>
            <span>{t('product.management.attribute.group')}</span>
            <Switch checked={groupAttributes} onCheckedChange={setGroupAttributes} />
          </label>
        </div>
        <Input
          placeholder={t('product.management.attribute.all')}
          aria-label={t('product.management.attribute.title')}
        />
        <p className='text-muted-foreground text-xs'>{t('product.management.attribute.help')}</p>
      </div>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<Product>
          ariaLabel={t('product.table.listTitle')}
          fillRows
          options={{
            data: products,
            columns,
            mode: 'client',
            shallow: true,
            debounceMs: 300,
            enableRowSelection: true,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={ProductTableActions}
        />
      </div>
      <ProductFormDialog />
      <ProductImportDialog />
      <ProductTransferDialog />
      <ProductDeleteDialog />
    </>
  );
}
