'use client';

import { useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  fetchCustomers,
  selectCustomerError,
  selectCustomerListStatus,
  selectCustomers
} from '@core/store/slices/customerSlice';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import type { Customer } from '@services/api/customer/customerTypes';
import { getCustomerColumns } from './CustomerColumns';
import { CustomerDeleteDialog } from './CustomerDeleteDialog';
import { CustomerDetailDialog } from './CustomerDetailDialog';
import { CustomerTableActions } from './CustomerTableActions';
import { useAccess } from '@core/access/AccessProvider';

export function CustomerTable() {
  const customers = useAppSelector(selectCustomers);
  const status = useAppSelector(selectCustomerListStatus);
  const error = useAppSelector(selectCustomerError);
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { can } = useAccess();
  const columns = useMemo(
    () =>
      getCustomerColumns(t).filter(
        (column) => column.id !== 'actions' || can('customers.fields.action.view')
      ),
    [can, t]
  );
  return (
    <>
      <DataListTable<Customer>
        ariaLabel={t('customer.listTitle')}
        fillRows
        loading={status === 'idle' || status === 'loading'}
        error={status === 'failed' ? (error ?? t('common.error')) : ''}
        onRetry={() => void dispatch(fetchCustomers())}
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
      {can('customer_detail.view') ? <CustomerDetailDialog /> : null}
      {can('customers.delete') ? <CustomerDeleteDialog /> : null}
    </>
  );
}
