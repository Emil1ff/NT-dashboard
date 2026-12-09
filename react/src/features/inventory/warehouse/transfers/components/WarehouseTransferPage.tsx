'use client';

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { useServerList } from '@shared/hooks/useServerList';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import { getWarehouseTransfers } from '@services/api/warehouse/transfers/warehouseTransferApi';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { DataTableActionGroup } from '@shared/components/dataTable/DataTableActions';
import type { WarehouseTransfer } from '@services/api/warehouse/transfers/warehouseTransferTypes';
import { getWarehouseTransferColumns } from './WarehouseTransferColumns';
import { WarehouseTransferCreateDialog } from './WarehouseTransferCreateDialog';
import { WarehouseTransferDetailDialog } from './WarehouseTransferDetailDialog';

const transferPath = '/dashboard/warehouse/transfers';

export function WarehouseTransferPage({ initialTransferId }: { initialTransferId?: number }) {
  const { access } = useAccess();
  return (
    <WarehouseTransferWorkspace
      key={access.branch_id ?? 'no-branch'}
      initialTransferId={initialTransferId}
    />
  );
}

function WarehouseTransferWorkspace({ initialTransferId }: { initialTransferId?: number }) {
  const { t } = useI18n();
  const { access, canNavigate } = useAccess();
  const navigate = useNavigate();
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(initialTransferId);
  const canList = canNavigate('warehouse_transfers');
  const canCreate = canNavigate('warehouse_transfers.create');
  const canView = canNavigate('warehouse_transfers.detail');
  const columns = getWarehouseTransferColumns(t, canView, setSelectedId);
  const list = useServerList(
    ['warehouse-transfers'],
    columns,
    getWarehouseTransfers,
    (data) => data.total,
    { enabled: canList }
  );

  function refresh() {
    void list.refresh().catch(() => undefined);
  }

  function closeDetails() {
    if (initialTransferId) {
      void navigate(canList || canCreate ? transferPath : '/dashboard', { replace: true });
    } else {
      setSelectedId(undefined);
    }
  }

  return (
    <PageContainer pageTitle={t('warehouse.transfer.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<WarehouseTransfer, { onCreate?: () => void; onRefresh?: () => void }>
          ariaLabel={t('warehouse.transfer.title')}
          fillRows
          showRows={canList}
          loading={list.loading}
          error={canList ? list.error : undefined}
          onRetry={refresh}
          options={{
            data: canList ? (list.data?.items ?? []) : [],
            columns: canList ? columns : [],
            mode: 'server',
            pageCount: list.pageCount,
            shallow: true,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: canView ? ['actions'] : [] }
            }
          }}
          actionComponent={TransferListActions}
          actionProps={{
            onCreate: canCreate ? () => setCreateOpen(true) : undefined,
            onRefresh: canList ? refresh : undefined
          }}
        />
      </div>
      {canCreate && createOpen ? (
        <WarehouseTransferCreateDialog
          branchId={access.branch_id}
          onClose={() => setCreateOpen(false)}
          onCreated={(transfer) => {
            setCreateOpen(false);
            refresh();
            if (transfer.canView && canView) setSelectedId(transfer.id);
          }}
        />
      ) : null}
      {canView && selectedId ? (
        <WarehouseTransferDetailDialog
          key={selectedId}
          branchId={access.branch_id}
          transferId={selectedId}
          onClose={closeDetails}
          onChanged={refresh}
        />
      ) : null}
    </PageContainer>
  );
}

function TransferListActions({
  onCreate,
  onRefresh
}: {
  onCreate?: () => void;
  onRefresh?: () => void;
}) {
  const { t } = useI18n();
  return (
    <DataTableActionGroup>
      {onCreate ? (
        <Button onClick={onCreate}>
          <Icons.add data-icon='inline-start' />
          {t('warehouse.transfer.create')}
        </Button>
      ) : null}
      {onRefresh ? (
        <Button variant='outline' onClick={onRefresh}>
          <Icons.refresh data-icon='inline-start' />
          {t('customer.toolbar.refresh')}
        </Button>
      ) : null}
    </DataTableActionGroup>
  );
}
