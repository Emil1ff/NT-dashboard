'use client';

import { useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectCustomers } from '@core/store/slices/customerSlice';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import type { Customer } from '@services/api/customer/customerTypes';
import { getCustomerColumns } from './CustomerColumns';
import { CustomerDeleteDialog } from './CustomerDeleteDialog';
import { CustomerDetailDialog } from './CustomerDetailDialog';
import { CustomerTableActions } from './CustomerTableActions';

export function CustomerTable() {
  const customers = useAppSelector(selectCustomers);
  const { t } = useI18n();
  const columns = useMemo(() => getCustomerColumns(t), [t]);
  return (
    <>
      <DataListTable<Customer>
        ariaLabel={t('customer.listTitle')}
        fillRows
        options={{
          data: customers,
          columns,
          mode: 'client',
          shallow: true,
          debounceMs: 300,
          initialState: {
            pagination: { pageIndex: 0, pageSize: 20 },
            columnPinning: { start: [], end: ['actions'] }
          }
        }}
        actionComponent={CustomerTableActions}
      />
      <CustomerDetailDialog />
      <CustomerDeleteDialog />
    </>
  );
}
