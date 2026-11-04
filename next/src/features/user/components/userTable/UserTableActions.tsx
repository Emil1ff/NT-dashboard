'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { fetchUsers, selectUserListStatus } from '@core/store/slices/userSlice';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { User } from '@services/api/user/userTypes';
import type { ReactTable } from '@tanstack/react-table';
import { toast } from 'sonner';
import { UserFormSheetTrigger } from '../UserFormSheet';
import { getRoleLabel } from './UserOptions';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

interface UserTableActionsProps {
  table: ReactTable<DataTableFeatures, User, unknown>;
}

interface ExportColumn {
  key: keyof Pick<User, 'first_name' | 'email' | 'phone' | 'role' | 'status'>;
  label: TranslationKey;
}

const exportColumns: ExportColumn[] = [
  { key: 'first_name', label: 'customer.field.firstName' },
  { key: 'email', label: 'customer.field.email' },
  { key: 'phone', label: 'customer.field.phone' },
  { key: 'role', label: 'user.role' },
  { key: 'status', label: 'customer.field.status' }
];

function getExportValue(user: User, column: ExportColumn, t: Translate): unknown {
  if (column.key === 'role') return getRoleLabel(user.role, t);
  if (column.key === 'status') {
    return t(user.status === 'Active' ? 'customer.status.active' : 'customer.status.inactive');
  }
  return user[column.key];
}

function downloadFile(content: string, mimeType: string, fileName: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function spreadsheetValue(value: unknown): string {
  const normalized = String(value ?? '');
  return /^[=+\-@\t\r]/.test(normalized) ? `'${normalized}` : normalized;
}

function escapeCsv(value: unknown): string {
  const normalized = spreadsheetValue(value);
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

export function UserTableActions({ table }: UserTableActionsProps) {
  const dispatch = useAppDispatch();
  const listStatus = useAppSelector(selectUserListStatus);
  const { locale, t } = useI18n();
  const users = table.getFilteredRowModel().rows.map((row) => row.original);

  function exportCsv(): void {
    const headers = exportColumns.map((column) => escapeCsv(t(column.label))).join(',');
    const rows = users.map((user) =>
      exportColumns.map((column) => escapeCsv(getExportValue(user, column, t))).join(',')
    );
    downloadFile(`\uFEFF${[headers, ...rows].join('\r\n')}`, 'text/csv;charset=utf-8', 'users.csv');
  }

  function exportExcel(): void {
    const headers = exportColumns.map((column) => t(column.label)).join('\t');
    const rows = users.map((user) =>
      exportColumns
        .map((column) =>
          spreadsheetValue(getExportValue(user, column, t))
            .replaceAll('\t', ' ')
            .replaceAll('\r', ' ')
            .replaceAll('\n', ' ')
        )
        .join('\t')
    );
    downloadFile(
      `\uFEFF${[headers, ...rows].join('\r\n')}`,
      'application/vnd.ms-excel;charset=utf-8',
      'users.xls'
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
    const bodyRows = users
      .map(
        (user) =>
          `<tr>${exportColumns
            .map((column) => `<td>${escapeHtml(getExportValue(user, column, t))}</td>`)
            .join('')}</tr>`
      )
      .join('');

    printWindow.document.write(
      `<!doctype html><html lang="${locale}"><head><title>${escapeHtml(
        t('user.listTitle')
      )}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h1{font-size:20px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #ddd;padding:8px;text-align:left;font-size:12px}th{background:#f4f4f5}@media print{body{padding:0}}</style></head><body><h1>${escapeHtml(
        t('user.listTitle')
      )}</h1><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></body></html>`
    );
    printWindow.document.close();

    if (saveAsPdf) toast.info(t('customer.export.pdfHint'));
  }

  async function refreshUsers(): Promise<void> {
    try {
      await dispatch(fetchUsers({ page: 1, limit: 10000 })).unwrap();
      toast.success(t('user.refresh.success'));
    } catch {
      toast.error(t('user.refresh.error'));
    }
  }

  return (
    <div className='grid w-full grid-cols-2 gap-2 [&>button]:w-full [&>button]:justify-center [&>button:first-child]:col-span-2 [&>button:last-child]:col-span-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-start sm:[&>button]:w-auto sm:[&>button:first-child]:col-span-1 sm:[&>button:last-child]:col-span-1 2xl:justify-end [&_button]:transition-[transform,background-color,border-color,box-shadow] [&_button:hover]:-translate-y-0.5 [&_button:active]:translate-y-0'>
      <UserFormSheetTrigger />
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
      <Button variant='outline' disabled={listStatus === 'loading'} onClick={refreshUsers}>
        <Icons.refresh
          data-icon='inline-start'
          className={listStatus === 'loading' ? 'motion-safe:animate-spin' : undefined}
        />
        {t('customer.toolbar.refresh')}
      </Button>
    </div>
  );
}
