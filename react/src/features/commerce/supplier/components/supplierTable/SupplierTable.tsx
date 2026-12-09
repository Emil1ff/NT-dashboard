'use client';

import { useEffect, useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { hydrateSuppliers, selectSupplierListRevision } from '@core/store/slices/supplierSlice';
import { useServerList } from '@shared/hooks/useServerList';
import { getSuppliers } from '@services/api/supplier/supplierApi';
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
  const revision = useAppSelector(selectSupplierListRevision);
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

  const result = useServerList(
    ['suppliers', revision],
    columns,
    (options) => getSuppliers(options),
    (data) => data.total
  );
  useEffect(() => {
    if (result.data) dispatch(hydrateSuppliers(result.data));
  }, [dispatch, result.data]);

  return (
    <>
      <DataListTable<Supplier, { onRefresh: () => Promise<void> }>
        ariaLabel={t('supplier.listTitle')}
        fillRows
        loading={result.loading}
        error={result.error}
        onRetry={
          can('suppliers.fields.reload.view')
            ? () => void result.refresh().catch(() => undefined)
            : undefined
        }
        options={{
          data: result.data?.suppliers ?? [],
          columns,
          mode: 'server',
          pageCount: result.pageCount,
          shallow: true,
          debounceMs: 300,
          initialState: {
            pagination: { pageIndex: 0, pageSize: 20 },
            columnPinning: { start: [], end: ['actions'] }
          }
        }}
        actionComponent={SupplierTableActions}
        actionProps={{ onRefresh: result.refresh }}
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
