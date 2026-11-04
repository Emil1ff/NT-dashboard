'use client';

import { useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectCustomers } from '@core/store/slices/customerSlice';
import { DataTable } from '@shared/components/dataTable/DataTable';
import { DataTableToolbar } from '@shared/components/dataTable/DataTableToolbar';
import { useDataTable } from '@shared/hooks/useDataTable';
import { getCustomerColumns } from './CustomerColumns';
import { CustomerDeleteDialog } from './CustomerDeleteDialog';
import { CustomerDetailDialog } from './CustomerDetailDialog';
import { CustomerTableActions } from './CustomerTableActions';

export function CustomerTable() {
  const customers = useAppSelector(selectCustomers);
  const { t } = useI18n();
  const columns = useMemo(() => getCustomerColumns(t), [t]);
  const { table } = useDataTable({
    data: customers,
    columns,
    mode: 'client',
    shallow: true,
    debounceMs: 300,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 20 },
      columnPinning: { start: [], end: ['actions'] }
    }
  });

  return (
    <>
      <DataTable table={table} fillRows aria-label={t('customer.listTitle')}>
        <DataTableToolbar table={table}>
          <CustomerTableActions table={table} />
        </DataTableToolbar>
      </DataTable>
      <CustomerDetailDialog />
      <CustomerDeleteDialog />
    </>
  );
}
