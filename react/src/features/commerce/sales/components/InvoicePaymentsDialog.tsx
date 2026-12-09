'use client';

import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency, type TranslationKey } from '@core/i18n/i18n';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { useServerList } from '@shared/hooks/useServerList';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { deleteInvoicePayment, getInvoicePayments } from '@services/api/sales/salesApi';
import type { InvoicePaymentRow, SaleRecord } from '@services/api/sales/salesTypes';

const paymentQueryKeys = {
  page: 'paymentPage',
  perPage: 'paymentPerPage',
  sort: 'paymentSort',
  joinOperator: 'paymentJoin',
  filterPrefix: 'payment_'
};
const paymentLabels = {
  date: 'reportSuite.column.date',
  payment_type: 'sales.paymentType',
  amount: 'reportSuite.metric.total',
  notes: 'reportSuite.column.notes'
} as const satisfies Record<string, TranslationKey>;

function paymentColumns(
  locale: ReturnType<typeof useI18n>['locale'],
  t: ReturnType<typeof useI18n>['t']
): ColumnDef<DataTableFeatures, InvoicePaymentRow>[] {
  return Object.entries(paymentLabels).map(([id, key]) => ({
    id,
    accessorKey: id,
    header: ({ column }) => <DataTableColumnHeader column={column} label={t(key)} />,
    meta: {
      label: t(key),
      variant: id === 'date' ? 'dateRange' : id === 'amount' ? 'number' : 'text'
    },
    enableColumnFilter: true,
    cell: ({ row }) => {
      const value = row.original[id as keyof typeof paymentLabels];
      return value == null ? '?' : id === 'amount' ? formatCurrency(locale, Number(value)) : value;
    }
  }));
}

export function InvoicePaymentsDialog({
  invoice,
  onClose,
  onChanged
}: {
  invoice: SaleRecord;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { locale, t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const { can } = useAccess();
  const canDelete = can('invoice_detail.payment.delete');
  const [selected, setSelected] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const columns = paymentColumns(locale, t);
  const payments = useServerList(
    ['invoice-payments', selectedBranch.id, invoice.id],
    columns,
    (options) => getInvoicePayments(invoice.id, options),
    (result) => result.total,
    { pageSize: 10, queryKeys: paymentQueryKeys }
  );
  const visibleColumns = columns.filter((column) =>
    payments.data?.columns.includes(column.id ?? '')
  );

  async function remove() {
    if (!selected || !canDelete || saving) return;
    setSaving(true);
    setError('');
    try {
      await deleteInvoicePayment(selected);
      toast.success(t('sales.paymentHistory.removed'));
      onChanged();
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  function paymentAction(id: number) {
    if (id !== selected) {
      return (
        <Button
          type='button'
          variant='outline'
          size='sm'
          disabled={saving}
          onClick={() => {
            setSelected(id);
            setError('');
          }}
        >
          {t('sales.paymentHistory.delete')}
        </Button>
      );
    }

    return (
      <div className='space-y-2 text-sm'>
        <p>{t('sales.paymentHistory.confirm')}</p>
        <div className='flex flex-wrap gap-2'>
          <Button size='sm' disabled={saving} variant='outline' onClick={() => setSelected(null)}>
            {t('common.cancel')}
          </Button>
          <Button size='sm' variant='destructive' disabled={saving} onClick={() => void remove()}>
            {t('sales.paymentHistory.delete')}
          </Button>
        </div>
      </div>
    );
  }

  if (canDelete) {
    visibleColumns.push({
      id: 'actions',
      header: t('customer.actions.title'),
      cell: ({ row }) => row.original.id > 0 && paymentAction(row.original.id)
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogContent
        showCloseButton={!saving}
        className='max-h-[90dvh] gap-0 overflow-hidden p-0 sm:max-w-2xl'
      >
        <DialogHeader className='border-b px-5 py-4'>
          <DialogTitle>{t('sales.paymentHistory.title')}</DialogTitle>
          <DialogDescription>
            {t('sales.details', { invoice: invoice.invoiceNumber || invoice.id })}
          </DialogDescription>
        </DialogHeader>
        <div className='max-h-[65dvh] min-h-32 space-y-3 overflow-auto px-5 py-4'>
          {error && (
            <p className='text-sm text-destructive' role='alert'>
              {error}
            </p>
          )}
          <DataListTable<InvoicePaymentRow>
            ariaLabel={t('sales.paymentHistory.title')}
            loading={payments.loading}
            error={payments.error}
            onRetry={() => void payments.refresh().catch(() => undefined)}
            options={{
              data: payments.data?.items ?? [],
              columns: visibleColumns.length ? visibleColumns : columns,
              mode: 'server',
              pageCount: payments.pageCount,
              queryKeys: paymentQueryKeys,
              initialState: { pagination: { pageIndex: 0, pageSize: 10 } }
            }}
          />
        </div>
        <DialogFooter className='m-0 rounded-none border-t bg-background px-5 py-3'>
          <Button variant='outline' disabled={saving} onClick={onClose}>
            {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
