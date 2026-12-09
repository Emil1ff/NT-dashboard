'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import {
  getProductionBatch,
  getProductionBatchUsage,
  getProductionEvents,
  getProductionOrder
} from '@services/api/production/productionApi';
import type { ProductionBatchDetail } from '@services/api/production/productionTypes';
import {
  ProductionHistoryPane,
  ProductionInspectionDialog,
  useProductionInspection
} from './ProductionInspection';

export function ProductionOrderBatchDetailDialog({
  kind,
  id,
  onClose
}: {
  kind: 'orders' | 'batches';
  id: number;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const detail = useProductionInspection<ProductionBatchDetail>([kind, id], (signal) =>
    kind === 'batches' ? getProductionBatch(id, signal) : getProductionOrder(id, signal)
  );
  const label = t(kind === 'batches' ? 'production.batch.detail' : 'production.order.detail');

  return (
    <ProductionInspectionDialog
      title={String(detail.data?.fields.code || label)}
      description={label}
      onClose={onClose}
      fields={detail.data?.fields}
      pending={detail.isPending}
      error={detail.error?.message}
      retry={() => void detail.refetch()}
    >
      {detail.data?.usage && (
        <ProductionHistoryPane
          title={t('production.batch.usage')}
          keyParts={[kind, id, 'usage']}
          load={(page, signal) => getProductionBatchUsage(id, page, signal)}
        />
      )}
      <ProductionHistoryPane
        title={t('production.events')}
        keyParts={[kind, id, 'events']}
        load={(page, signal) => getProductionEvents(kind, id, page, signal)}
      />
    </ProductionInspectionDialog>
  );
}
