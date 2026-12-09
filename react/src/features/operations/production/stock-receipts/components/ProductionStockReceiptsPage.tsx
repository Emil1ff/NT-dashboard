'use client';

import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { ProductionActionMenu } from '../../components/ProductionActionItem';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import {
  getProductionReceipt,
  getProductionReceiptLines,
  getProductionStockReceipts
} from '@services/api/production/productionApi';
import { useServerList } from '@shared/hooks/useServerList';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import {
  ProductionHistoryPane,
  ProductionInspectionDialog,
  useProductionInspection
} from '../../components/ProductionInspection';
import { ProductionStatusBadge } from '../../components/ProductionStatusBadge';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { ProductionStockReceipt } from '@services/api/production/productionTypes';

export function ProductionStockReceiptsPage() {
  const { t } = useI18n();
  const [receipt, setReceipt] = useState<number>();
  const columns = getColumns(t, () => void list.refresh().catch(() => undefined), setReceipt).map(
    (column) =>
      column.enableSorting === false ||
      ('accessorKey' in column &&
        ['externalReceipt', 'status', 'syncedAt'].includes(String(column.accessorKey)))
        ? column
        : { ...column, enableSorting: false }
  );
  const list = useServerList(
    ['production', 'stock-receipts'],
    columns,
    getProductionStockReceipts,
    (data) => data.total
  );

  return (
    <PageContainer pageTitle={t('production.receipt.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable
          ariaLabel={t('production.receipt.title')}
          fillRows
          loading={list.loading}
          error={list.error}
          onRetry={() => void list.refresh().catch(() => undefined)}
          options={{
            data: list.data?.items ?? [],
            columns,
            mode: 'server',
            pageCount: list.pageCount,
            shallow: true,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
        />
      </div>
      {receipt !== undefined && (
        <ReceiptDetail key={receipt} id={receipt} onClose={() => setReceipt(undefined)} />
      )}
    </PageContainer>
  );
}

type Translate = ReturnType<typeof useI18n>['t'];

function getColumns(
  t: Translate,
  onUpdated: () => void,
  onView: (id: number) => void
): ColumnDef<DataTableFeatures, ProductionStockReceipt>[] {
  return [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' }
    },
    receiptColumn('externalReceipt', t('production.field.externalReceipt')),
    receiptColumn('batchCode', t('production.field.batchCode')),
    receiptColumn('warehouse', t('production.field.warehouse')),
    receiptColumn('lines', t('production.field.lines')),
    receiptColumn('usable', t('production.field.usable')),
    receiptColumn('defective', t('production.field.defective')),
    receiptColumn('loss', t('production.field.loss')),
    {
      ...receiptColumn('status', t('production.field.status')),
      cell: ({ row }) => <ProductionStatusBadge status={row.original.status} />
    },
    receiptColumn('syncedAt', t('production.field.syncedAt')),
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <ProductionActionMenu
          kind='stock-receipts'
          id={row.original.id}
          label={row.original.externalReceipt}
          onUpdated={onUpdated}
          onView={() => onView(row.original.id)}
        />
      )
    }
  ];
}

function receiptColumn(
  key: keyof ProductionStockReceipt,
  label: string
): ColumnDef<DataTableFeatures, ProductionStockReceipt> {
  return {
    accessorKey: key,
    header: ({ column }) => <DataTableColumnHeader column={column} label={label} />,
    meta: { label }
  };
}

function ReceiptDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const { t } = useI18n();
  const detail = useProductionInspection(['receipt', id], (signal) =>
    getProductionReceipt(id, signal)
  );

  return (
    <ProductionInspectionDialog
      title={String(detail.data?.fields.externalReceipt || t('production.receipt.detail'))}
      description={t('production.receipt.detail')}
      onClose={onClose}
      fields={detail.data?.fields}
      pending={detail.isPending}
      error={detail.error?.message}
      retry={() => void detail.refetch()}
    >
      <ProductionHistoryPane
        title={t('production.receipt.lines')}
        keyParts={['receipt-lines', id]}
        load={(page, signal) => getProductionReceiptLines(id, page, signal)}
      />
    </ProductionInspectionDialog>
  );
}
