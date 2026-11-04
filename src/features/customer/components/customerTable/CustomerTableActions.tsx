'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { fetchCustomers, selectCustomerListStatus } from '@core/store/slices/customerSlice';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { Customer } from '@services/api/customer/customerTypes';
import type { ReactTable } from '@tanstack/react-table';
import { toast } from 'sonner';
import { CustomerFormDialog } from '../CustomerFormDialog';

interface CustomerTableActionsProps {
  table: ReactTable<DataTableFeatures, Customer, unknown>;
}

interface ExportColumn {
  key: keyof Pick<Customer, 'firstName' | 'lastName' | 'email' | 'phone' | 'company' | 'status'>;
  label: TranslationKey;
}

const exportColumns: ExportColumn[] = [
  { key: 'firstName', label: 'customer.field.firstName' },
  { key: 'lastName', label: 'customer.field.lastName' },
  { key: 'email', label: 'customer.field.email' },
  { key: 'phone', label: 'customer.field.phone' },
  { key: 'company', label: 'customer.field.company' },
  { key: 'status', label: 'customer.field.status' }
];

function downloadFile(content: string, mimeType: string, fileName: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function escapeCsv(value: unknown): string {
  const normalized = String(value ?? '');
  return `"${normalized.replaceAll('"', '""')}"`;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function CustomerTableActions({ table }: CustomerTableActionsProps) {
  const dispatch = useAppDispatch();
  const listStatus = useAppSelector(selectCustomerListStatus);
  const { t } = useI18n();
  const customers = table.getFilteredRowModel().rows.map((row) => row.original);

  function exportCsv(): void {
    const headers = exportColumns.map((column) => escapeCsv(t(column.label))).join(',');
    const rows = customers.map((customer) =>
      exportColumns.map((column) => escapeCsv(customer[column.key])).join(',')
    );
    downloadFile(
      `\uFEFF${[headers, ...rows].join('\r\n')}`,
      'text/csv;charset=utf-8',
      'customers.csv'
    );
  }

  function exportExcel(): void {
    const headers = exportColumns.map((column) => t(column.label)).join('\t');
    const rows = customers.map((customer) =>
      exportColumns.map((column) => String(customer[column.key] ?? '')).join('\t')
    );
    downloadFile(
      `\uFEFF${[headers, ...rows].join('\r\n')}`,
      'application/vnd.ms-excel;charset=utf-8',
      'customers.xls'
    );
  }

  function openPrintView(saveAsPdf: boolean): void {
    const printWindow = window.open('', '_blank', 'width=1100,height=760');
    if (!printWindow) {
      toast.error(t('customer.export.popupBlocked'));
      return;
    }

    printWindow.opener = null;
    printWindow.addEventListener(
      'load',
      () => {
        printWindow.focus();
        printWindow.print();
        printWindow.addEventListener('afterprint', () => printWindow.close(), { once: true });
      },
      { once: true }
    );
    const headerCells = exportColumns
      .map((column) => `<th>${escapeHtml(t(column.label))}</th>`)
      .join('');
    const bodyRows = customers
      .map(
        (customer) =>
          `<tr>${exportColumns
            .map((column) => `<td>${escapeHtml(customer[column.key])}</td>`)
            .join('')}</tr>`
      )
      .join('');

    printWindow.document.write(
      `<!doctype html><html><head><title>${escapeHtml(
        t('customer.listTitle')
      )}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h1{font-size:20px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #ddd;padding:8px;text-align:left;font-size:12px}th{background:#f4f4f5}@media print{body{padding:0}}</style></head><body><h1>${escapeHtml(
        t('customer.listTitle')
      )}</h1><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></body></html>`
    );
    printWindow.document.close();

    if (saveAsPdf) toast.info(t('customer.export.pdfHint'));
  }

  async function refreshCustomers(): Promise<void> {
    try {
      await dispatch(fetchCustomers()).unwrap();
      toast.success(t('customer.refresh.success'));
    } catch {
      toast.error(t('customer.refresh.error'));
    }
  }

  return (
    <div className='grid w-full grid-cols-2 gap-2 [&>button]:w-full [&>button]:justify-center [&>button:first-child]:col-span-2 [&>button:last-child]:col-span-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-start sm:[&>button]:w-auto sm:[&>button:first-child]:col-span-1 sm:[&>button:last-child]:col-span-1 2xl:justify-end [&_button]:transition-[transform,background-color,border-color,box-shadow] [&_button:hover]:-translate-y-0.5 [&_button:active]:translate-y-0'>
      <CustomerFormDialog />
      <Button variant='outline' onClick={exportCsv}>
        <Icons.fileTypeCsv data-icon='inline-start' />
        {t('customer.toolbar.csv')}
      </Button>
      <Button variant='outline' onClick={exportExcel}>
        <Icons.fileTypeXls data-icon='inline-start' />
        {t('customer.toolbar.excel')}
      </Button>
      <Button variant='outline' onClick={() => openPrintView(true)}>
        <Icons.fileTypePdf data-icon='inline-start' />
        {t('customer.toolbar.pdf')}
      </Button>
      <Button variant='outline' onClick={() => openPrintView(false)}>
        <Icons.printer data-icon='inline-start' />
        {t('customer.toolbar.print')}
      </Button>
      <Button variant='outline' disabled={listStatus === 'loading'} onClick={refreshCustomers}>
        <Icons.refresh
          data-icon='inline-start'
          className={listStatus === 'loading' ? 'motion-safe:animate-spin' : undefined}
        />
        {t('customer.toolbar.refresh')}
      </Button>
    </div>
  );
}
