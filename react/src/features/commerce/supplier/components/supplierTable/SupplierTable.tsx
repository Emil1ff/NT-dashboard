'use client';

import { useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  fetchSuppliers,
  selectSupplierError,
  selectSupplierListStatus,
  selectSuppliers
} from '@core/store/slices/supplierSlice';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import type { Supplier } from '@services/api/supplier/supplierTypes';
import { SupplierFormDialog } from '../SupplierFormDialog';
import { SupplierImportDialog } from '../SupplierImportDialog';
import { getSupplierColumns } from './SupplierColumns';
import { SupplierDeleteDialog } from './SupplierDeleteDialog';
import { SupplierTableActions } from './SupplierTableActions';
import { useAccess } from '@core/access/AccessProvider';

export function SupplierTable() {
  const suppliers = useAppSelector(selectSuppliers);
  const status = useAppSelector(selectSupplierListStatus);
  const error = useAppSelector(selectSupplierError);
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { can } = useAccess();
  const columns = useMemo(
    () =>
      getSupplierColumns(t).filter(
        (column) => column.id !== 'actions' || can('suppliers.fields.action.view')
      ),
    [can, t]
  );

  return (
    <>
      <DataListTable<Supplier>
        ariaLabel={t('supplier.listTitle')}
        fillRows
        loading={status === 'idle' || status === 'loading'}
        error={status === 'failed' ? (error ?? t('common.error')) : ''}
        onRetry={() => void dispatch(fetchSuppliers())}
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
      {can('supplier_create_edit.create') || can('supplier_create_edit.update') ? (
        <SupplierFormDialog />
      ) : null}
      {can('suppliers.import') ? <SupplierImportDialog /> : null}
      {can('suppliers.delete') ? <SupplierDeleteDialog /> : null}
    </>
  );
}
