'use client';

import { useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectSuppliers } from '@core/store/slices/supplierSlice';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import type { Supplier } from '@services/api/supplier/supplierTypes';
import { SupplierFormDialog } from '../SupplierFormDialog';
import { SupplierImportDialog } from '../SupplierImportDialog';
import { getSupplierColumns } from './SupplierColumns';
import { SupplierDeleteDialog } from './SupplierDeleteDialog';
import { SupplierTableActions } from './SupplierTableActions';

export function SupplierTable() {
  const suppliers = useAppSelector(selectSuppliers);
  const { t } = useI18n();
  const columns = useMemo(() => getSupplierColumns(t), [t]);

  return (
    <>
      <DataListTable<Supplier>
        ariaLabel={t('supplier.listTitle')}
        fillRows
        options={{
          data: suppliers,
          columns,
          mode: 'client',
          shallow: true,
          debounceMs: 300,
          initialState: {
            pagination: { pageIndex: 0, pageSize: 20 },
            columnPinning: { start: [], end: ['actions'] }
          }
        }}
        actionComponent={SupplierTableActions}
      />
      <SupplierFormDialog />
      <SupplierImportDialog />
      <SupplierDeleteDialog />
    </>
  );
}
