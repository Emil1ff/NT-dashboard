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
import { supplierListColumns } from '@core/access/accessConfig';

export function SupplierTable() {
  const suppliers = useAppSelector(selectSuppliers);
  const status = useAppSelector(selectSupplierListStatus);
  const error = useAppSelector(selectSupplierError);
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { can, canNavigate } = useAccess();
  const canSearch = can('suppliers.fields.search.view');
  const columns = useMemo(
    () =>
      getSupplierColumns(t, canSearch).filter((column) => {
        const id = column.id ?? ('accessorKey' in column ? column.accessorKey : '');
        if (id === 'id') return true;
        if (id === 'avatar')
          return can('suppliers.fields.first_name.view') && can('suppliers.fields.last_name.view');
        const permission = supplierListColumns[id as keyof typeof supplierListColumns];
        return Boolean(permission && can(permission));
      }),
    [can, canSearch, t]
  );

  return (
    <>
      <DataListTable<Supplier>
        ariaLabel={t('supplier.listTitle')}
        fillRows
        loading={status === 'idle' || status === 'loading'}
        error={status === 'failed' ? (error ?? t('common.error')) : ''}
        onRetry={
          can('suppliers.fields.reload.view') ? () => void dispatch(fetchSuppliers()) : undefined
        }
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
      {canNavigate('suppliers.create') || can('supplier_create_edit.update') ? (
        <SupplierFormDialog />
      ) : null}
      {can('suppliers.import') && can('suppliers.fields.import_button.view') ? (
        <SupplierImportDialog />
      ) : null}
      {can('suppliers.delete') ? <SupplierDeleteDialog /> : null}
    </>
  );
}
