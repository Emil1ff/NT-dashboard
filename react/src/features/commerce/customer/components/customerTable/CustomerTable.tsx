'use client';

import { useEffect, useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { hydrateCustomers, selectCustomerListRevision } from '@core/store/slices/customerSlice';
import { useServerList } from '@shared/hooks/useServerList';
import { getCustomers } from '@services/api/customer/customerApi';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import type { Customer } from '@services/api/customer/customerTypes';
import { getCustomerColumns } from './CustomerColumns';
import { CustomerDeleteDialog } from './CustomerDeleteDialog';
import { CustomerDetailDialog } from './CustomerDetailDialog';
import { CustomerTableActions } from './CustomerTableActions';
import { useAccess } from '@core/access/AccessProvider';

export function CustomerTable() {
  const revision = useAppSelector(selectCustomerListRevision);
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
  const result = useServerList(
    ['customers', revision],
    columns,
    (options) => getCustomers(options),
    (data) => data.total
  );
  useEffect(() => {
    if (result.data) dispatch(hydrateCustomers(result.data));
  }, [dispatch, result.data]);

  return (
    <>
      <DataListTable<Customer, { onRefresh: () => Promise<void> }>
        ariaLabel={t('customer.listTitle')}
        fillRows
        loading={result.loading}
        error={result.error}
        onRetry={() => void result.refresh().catch(() => undefined)}
        options={{
          data: result.data?.customers ?? [],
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
        actionComponent={CustomerTableActions}
        actionProps={{ onRefresh: result.refresh }}
      />
      {can('customer_detail.view') ? <CustomerDetailDialog /> : null}
      {can('customers.delete') ? <CustomerDeleteDialog /> : null}
    </>
  );
}
