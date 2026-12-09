'use client';

// page-convention: interaction-form for exact trace token lookup.
import { useState } from 'react';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { Button } from '@shared/components/ui/Button';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import {
  getPackageMovements,
  getProductionPackage,
  getProductionTrace,
  requestProductionLabel,
  requestProductionRecreation
} from '@services/api/production/productionApi';
import {
  ProductionHistoryPane,
  ProductionInspectionDialog,
  ProductionRequestButton,
  useProductionInspection
} from '../../components/ProductionInspection';

export function ProductionPackageDialog({
  id,
  onClose,
  onTrace,
  onUpdated
}: {
  id: number;
  onClose: () => void;
  onTrace: (token: string) => void;
  onUpdated: () => void;
}) {
  const { t } = useI18n();
  const { can } = useAccess();
  const detail = useProductionInspection(['package', id], (signal) =>
    getProductionPackage(id, signal)
  );
  const data = detail.data;
  const trace = data?.fields.trace;

  return (
    <ProductionInspectionDialog
      title={String(data?.fields.code || t('production.package.detail'))}
      description={t('production.package.detail')}
      onClose={onClose}
      fields={data?.fields}
      pending={detail.isPending}
      error={detail.error?.message}
      retry={() => void detail.refetch()}
      actions={
        data && (
          <>
            {data.trace_available && typeof trace === 'string' && (
              <Button type='button' size='sm' variant='outline' onClick={() => onTrace(trace)}>
                {t('production.trace.open')}
              </Button>
            )}
            {can('production_integration.labels.print') &&
              data.fields.labelStatus !== 'outbound_pending' && (
                <ProductionRequestButton
                  label={t('production.action.printLabel')}
                  request={() => requestProductionLabel(id)}
                  onSuccess={() => {
                    void detail.refetch();
                    onUpdated();
                  }}
                />
              )}
          </>
        )
      }
    >
      {data?.movements && (
        <ProductionHistoryPane
          title={t('production.package.movements')}
          keyParts={['movements', id]}
          load={(page, signal) => getPackageMovements(id, page, signal)}
        />
      )}
    </ProductionInspectionDialog>
  );
}

export function ProductionTraceDialog({
  token,
  onClose,
  onPackage
}: {
  token?: string;
  onClose: () => void;
  onPackage: (id: number) => void;
}) {
  const { t } = useI18n();
  const { can, canNavigate } = useAccess();
  const [input, setInput] = useState(token ?? '');
  const [requested, setRequested] = useState(token ?? '');
  const trace = useProductionInspection(
    ['trace', requested],
    (signal) => getProductionTrace(requested, signal),
    Boolean(requested)
  );
  const data = trace.data;
  const packageId = data?.package_id;

  return (
    <ProductionInspectionDialog
      title={t('production.trace.open')}
      description={t('production.trace.description')}
      onClose={onClose}
      fields={data?.fields}
      pending={Boolean(requested) && trace.isPending}
      actions={
        data && (
          <>
            {packageId && canNavigate('production.packages') && (
              <Button
                type='button'
                size='sm'
                variant='outline'
                onClick={() => onPackage(packageId)}
              >
                {t('production.package.detail')}
              </Button>
            )}
            {can('production_integration.trace_order_recreate.create') &&
              data.fields.recreateStatus !== 'outbound_pending' && (
                <ProductionRequestButton
                  label={t('production.action.recreateOrder')}
                  request={() => requestProductionRecreation(data.id)}
                  onSuccess={() => void trace.refetch()}
                />
              )}
          </>
        )
      }
    >
      <form
        className='flex flex-wrap items-end gap-2'
        onSubmit={(event) => {
          event.preventDefault();
          const value = input.trim();
          if (!value) return;
          if (value === requested) void trace.refetch();
          else setRequested(value);
        }}
      >
        <Field className='min-w-52 flex-1'>
          <FieldLabel htmlFor='production-trace-token'>{t('production.field.trace')}</FieldLabel>
          <Input
            id='production-trace-token'
            autoComplete='off'
            maxLength={191}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            required
          />
        </Field>
        <Button type='submit' disabled={!input.trim()}>
          {t('common.search')}
        </Button>
      </form>
      {trace.isError && (
        <p role='alert' className='text-sm text-destructive'>
          {trace.error.message}
        </p>
      )}
    </ProductionInspectionDialog>
  );
}
