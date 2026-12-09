'use client';

import { useState } from 'react';
import { createDeviceStatusSchema } from '../schemas/deviceStatusSchema';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppForm } from '@shared/lib/form';
import {
  confirmProductionMaintenance,
  getDeviceMaintenance,
  getProductionDevice,
  updateProductionDeviceStatus
} from '@services/api/production/productionApi';
import {
  ProductionHistoryPane,
  ProductionInspectionDialog,
  ProductionRequestButton,
  useProductionInspection
} from '../../components/ProductionInspection';

export function ProductionDeviceDialog({
  id,
  onClose,
  onUpdated
}: {
  id: number;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const { t } = useI18n();
  const { can } = useAccess();
  const detail = useProductionInspection(['device', id], (signal) =>
    getProductionDevice(id, signal)
  );
  const data = detail.data;

  function refresh() {
    void detail.refetch();
    onUpdated();
  }

  return (
    <ProductionInspectionDialog
      title={String(data?.fields.device || t('production.device.detail'))}
      description={t('production.device.detail')}
      onClose={onClose}
      fields={data?.fields}
      pending={detail.isPending}
      error={detail.error?.message}
      retry={() => void detail.refetch()}
    >
      {data && can('production_integration.devices.status.update') && (
        <DeviceStatusForm id={id} status={String(data.fields.status ?? '')} onUpdated={refresh} />
      )}
      {data?.maintenance && (
        <ProductionHistoryPane
          title={t('production.maintenance.title')}
          keyParts={['device-maintenance', id]}
          load={(page, signal) => getDeviceMaintenance(id, page, signal)}
          renderAction={
            can('production_integration.maintenance.confirm')
              ? (row, refreshHistory) => (
                  <ProductionRequestButton
                    label={t('production.action.confirm')}
                    request={() => confirmProductionMaintenance(row.id)}
                    onSuccess={() => {
                      refreshHistory();
                      refresh();
                    }}
                  />
                )
              : undefined
          }
        />
      )}
    </ProductionInspectionDialog>
  );
}

function DeviceStatusForm({
  id,
  status,
  onUpdated
}: {
  id: number;
  status: string;
  onUpdated: () => void;
}) {
  const { t } = useI18n();
  const [error, setError] = useState('');
  const form = useAppForm({
    defaultValues: { status },
    validators: { onSubmit: createDeviceStatusSchema(t) },
    onSubmit: async ({ value }) => {
      setError('');
      try {
        const result = await updateProductionDeviceStatus(id, value.status.trim());
        if (result.sync_status === 'outbound_failed')
          toast.error(t('production.action.syncFailed'));
        else toast.success(t('production.action.saved'));
        onUpdated();
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : t('common.error'));
      }
    }
  });

  return (
    <form
      className='space-y-2 rounded-lg border p-3'
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <div className='flex flex-wrap items-end gap-2'>
        <div className='min-w-52 flex-1'>
          <form.AppField
            name='status'
            children={(field) => (
              <field.TextField label={t('production.field.status')} maxLength={50} required />
            )}
          />
        </div>
        <form.AppForm>
          <form.SubmitButton>{t('production.action.deviceStatus')}</form.SubmitButton>
        </form.AppForm>
      </div>
      {error && (
        <p role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      )}
    </form>
  );
}
