'use client';

import type { ReactNode } from 'react';
import type { ReactTable, RowData } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { cn } from '@shared/lib/utils';

interface DataTableActionGroupProps {
  children: ReactNode;
  className?: string;
}

/** Responsive action layout shared by every list toolbar. */
export function DataTableActionGroup({ children, className }: DataTableActionGroupProps) {
  return (
    <div
      data-slot='data-table-action-group'
      className={cn(
        'grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-start 2xl:justify-end [&>button]:w-full [&>button]:justify-center [&>button:last-child:nth-child(odd)]:col-span-2 sm:[&>button]:w-auto sm:[&>button:last-child:nth-child(odd)]:col-span-1 [&_button]:shrink-0 [&_button]:transition-[translate,background-color,border-color,box-shadow] [&_button:hover]:-translate-y-0.5 [&_button:active]:translate-y-0',
        className
      )}
    >
      {children}
    </div>
  );
}

export interface DataTableExportColumn<TData> {
  label: string;
  getValue: (row: TData) => unknown;
}

interface DataTableExportButtonsProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  columns: DataTableExportColumn<TData>[];
  fileName: string;
  title: string;
  locale?: string;
  labels: {
    csv: string;
    excel: string;
    pdf: string;
    print: string;
  };
  popupBlockedMessage: string;
  pdfHintMessage: string;
  formats?: Array<'csv' | 'excel' | 'pdf' | 'print'>;
}

/** CSV, Excel, PDF, and print behavior shared by all entity lists. */
export function DataTableExportButtons<TData extends RowData>({
  table,
  columns,
  fileName,
  title,
  locale = 'az',
  labels,
  popupBlockedMessage,
  pdfHintMessage,
  formats = ['csv', 'excel', 'pdf', 'print']
}: DataTableExportButtonsProps<TData>) {
  const rows = table.getFilteredRowModel().rows.map((row) => row.original);

  function exportCsv() {
    const headers = columns.map((column) => escapeCsv(column.label)).join(',');
    const body = rows.map((row) =>
      columns.map((column) => escapeCsv(column.getValue(row))).join(',')
    );
    downloadFile(
      `\uFEFF${[headers, ...body].join('\r\n')}`,
      'text/csv;charset=utf-8',
      `${fileName}.csv`
    );
  }

  function exportExcel() {
    const headers = columns.map((column) => spreadsheetValue(column.label)).join('\t');
    const body = rows.map((row) =>
      columns.map((column) => spreadsheetValue(column.getValue(row))).join('\t')
    );
    downloadFile(
      `\uFEFF${[headers, ...body].join('\r\n')}`,
      'application/vnd.ms-excel;charset=utf-8',
      `${fileName}.xls`
    );
  }

  function openPrintView(saveAsPdf: boolean) {
    const printWindow = window.open('', '_blank', 'width=1100,height=760');
    if (!printWindow) {
      toast.error(popupBlockedMessage);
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
    const headerCells = columns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join('');
    const bodyRows = rows
      .map(
        (row) =>
          `<tr>${columns
            .map((column) => `<td>${escapeHtml(column.getValue(row))}</td>`)
            .join('')}</tr>`
      )
      .join('');

    printWindow.document.write(
      `<!doctype html><html lang="${escapeHtml(locale)}"><head><title>${escapeHtml(
        title
      )}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h1{font-size:20px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #ddd;padding:8px;text-align:left;font-size:12px}th{background:#f4f4f5}@media print{body{padding:0}}</style></head><body><h1>${escapeHtml(
        title
      )}</h1><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></body></html>`
    );
    printWindow.document.close();
    if (saveAsPdf) toast.info(pdfHintMessage);
  }

  return (
    <>
      {formats.includes('csv') ? (
        <Button variant='outline' onClick={exportCsv}>
          <Icons.fileTypeCsv data-icon='inline-start' />
          {labels.csv}
        </Button>
      ) : null}
      {formats.includes('excel') ? (
        <Button variant='outline' onClick={exportExcel}>
          <Icons.fileTypeXls data-icon='inline-start' />
          {labels.excel}
        </Button>
      ) : null}
      {formats.includes('pdf') ? (
        <Button variant='outline' onClick={() => openPrintView(true)}>
          <Icons.fileTypePdf data-icon='inline-start' />
          {labels.pdf}
        </Button>
      ) : null}
      {formats.includes('print') ? (
        <Button variant='outline' onClick={() => openPrintView(false)}>
          <Icons.printer data-icon='inline-start' />
          {labels.print}
        </Button>
      ) : null}
    </>
  );
}

function downloadFile(content: string, mimeType: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function spreadsheetValue(value: unknown) {
  const normalized = String(value ?? '')
    .replaceAll('\t', ' ')
    .replaceAll('\r', ' ')
    .replaceAll('\n', ' ');
  return /^[=+\-@]/.test(normalized) ? `'${normalized}` : normalized;
}

function escapeCsv(value: unknown) {
  return `"${spreadsheetValue(value).replaceAll('"', '""')}"`;
}

function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
