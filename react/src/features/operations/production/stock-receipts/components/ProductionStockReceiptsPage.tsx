'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type {
  ProductionResponse,
  ProductionStockReceipt
} from '@services/api/production/productionTypes';

export function ProductionStockReceiptsPage({
  data
}: {
  data: ProductionResponse<ProductionStockReceipt>;
}) {
  const { t } = useI18n();
  return (
    <PageContainer pageTitle={t('production.receipt.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable
          ariaLabel={t('production.receipt.title')}
          fillRows
          options={{
            data: data.items,
            columns: getColumns(t),
            mode: 'client',
            shallow: true,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
        />
      </div>
    </PageContainer>
  );
}

type Translate = ReturnType<typeof useI18n>['t'];

function getColumns(t: Translate): ColumnDef<DataTableFeatures, ProductionStockReceipt>[] {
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
      cell: ({ row }) => (
        <Badge variant='secondary'>{t(`production.status.${row.original.status}`)}</Badge>
      )
    },
    receiptColumn('syncedAt', t('production.field.syncedAt')),
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: () => (
        <Button variant='outline' size='icon' aria-label={t('customer.actions.openMenu')}>
          <Icons.ellipsis className='size-4' />
        </Button>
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
