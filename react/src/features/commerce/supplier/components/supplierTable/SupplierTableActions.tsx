'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  fetchSuppliers,
  openSupplierCreate,
  openSupplierImport,
  selectSupplierListStatus
} from '@core/store/slices/supplierSlice';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons
} from '@shared/components/dataTable/DataTableActions';
import { Button } from '@shared/components/ui/Button';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { Supplier } from '@services/api/supplier/supplierTypes';
import type { ReactTable } from '@tanstack/react-table';
import { toast } from 'sonner';

interface Props {
  table: ReactTable<DataTableFeatures, Supplier, unknown>;
}

const exportColumns: Array<{
  key: keyof Pick<Supplier, 'firstName' | 'lastName' | 'email' | 'phone' | 'status'>;
  label: TranslationKey;
}> = [
  { key: 'firstName', label: 'customer.field.firstName' },
  { key: 'lastName', label: 'customer.field.lastName' },
  { key: 'email', label: 'customer.field.email' },
  { key: 'phone', label: 'customer.field.phone' },
  { key: 'status', label: 'customer.field.status' }
];

export function SupplierTableActions({ table }: Props) {
  const dispatch = useAppDispatch();
  const listStatus = useAppSelector(selectSupplierListStatus);
  const { locale, t } = useI18n();

  async function refresh() {
    try {
      await dispatch(fetchSuppliers()).unwrap();
      toast.success(t('supplier.refresh.success'));
    } catch {
      toast.error(t('supplier.refresh.error'));
    }
  }

  return (
    <DataTableActionGroup>
      <Button onClick={() => dispatch(openSupplierCreate())}>
        <Icons.add data-icon='inline-start' aria-hidden='true' />
        {t('supplier.add')}
      </Button>
      <Button variant='outline' onClick={() => dispatch(openSupplierImport())}>
        <Icons.upload data-icon='inline-start' aria-hidden='true' />
        {t('supplier.import.action')}
      </Button>
      <DataTableExportButtons<Supplier>
        table={table}
        columns={exportColumns.map((column) => ({
          label: t(column.label),
          getValue: (supplier) => supplier[column.key]
        }))}
        fileName='suppliers'
        title={t('supplier.listTitle')}
        locale={locale}
        labels={{
          csv: t('customer.toolbar.csv'),
          excel: t('customer.toolbar.excel'),
          pdf: t('customer.toolbar.pdf'),
          print: t('customer.toolbar.print')
        }}
        popupBlockedMessage={t('customer.export.popupBlocked')}
        pdfHintMessage={t('customer.export.pdfHint')}
      />
      <Button variant='outline' disabled={listStatus === 'loading'} onClick={refresh}>
        <Icons.refresh
          data-icon='inline-start'
          className={listStatus === 'loading' ? 'motion-safe:animate-spin' : undefined}
        />
        {t('customer.toolbar.refresh')}
      </Button>
    </DataTableActionGroup>
  );
}
