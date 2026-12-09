'use client';

import { useState } from 'react';
import { useAccess } from '@core/access/AccessProvider';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { productionOrderOptions } from '@services/api/production/productionApi';
import { useI18n } from '@core/i18n/I18nProvider';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import { useAppForm } from '@shared/lib/form';
import type {
  ProductionOrder,
  ProductionOrderInput
} from '@services/api/production/productionTypes';
import {
  createProductionOrderSchema,
  type ProductionOrderFormValues
} from '../schemas/productionOrderSchema';

const initialValues: ProductionOrderFormValues = {
  code: '',
  productName: '',
  sku: '',
  muk: '',
  templateCode: '',
  productionClientId: '',
  warehouseId: '',
  status: 'draft',
  planQuantity: 0,
  priority: 'normal',
  responsibleUserId: '',
  remoteId: '',
  templateRemoteId: '',
  versionRemoteId: '',
  versionCode: '',
  completedQuantity: 0,
  unit: '',
  planStart: '',
  planEnd: '',
  notes: ''
};

const loadIntegrations = productionOrderOptions('integrations');
const loadWarehouses = productionOrderOptions('warehouses');
const loadResponsibles = productionOrderOptions('responsibles');

export function ProductionOrderFormDialog({
  open,
  onOpenChange,
  onSave,
  order
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: Partial<ProductionOrderInput>) => Promise<void>;
  order?: ProductionOrder;
}) {
  const { t } = useI18n();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const { can } = useAccess();
  const { selectedBranch } = usePosBranch();
  const canView = (field: Parameters<typeof can>[0]) => can(field);
  const defaultValues = order
    ? {
        ...initialValues,
        ...order,
        warehouseId: order.warehouseId ?? '',
        responsibleUserId: order.responsibleUserId ?? ''
      }
    : initialValues;
  const form = useAppForm({
    defaultValues,
    validators: {
      onSubmit: createProductionOrderSchema(
        t,
        !order || canView('production_integration.fields.product.view')
      )
    },
    onSubmit: async ({ value }) => {
      setSaving(true);
      setSaveError('');
      try {
        const values = order
          ? Object.fromEntries(
              Object.entries(value).filter(
                ([key, current]) =>
                  current !== defaultValues[key as keyof ProductionOrderFormValues]
              )
            )
          : value;
        await onSave(values);
      } catch (reason) {
        setSaveError(reason instanceof Error ? reason.message : String(reason));
      } finally {
        setSaving(false);
      }
    }
  });

  function handleOpenChange(nextOpen: boolean) {
    onOpenChange(nextOpen);
    if (!nextOpen) form.reset();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-6xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(order ? 'production.order.edit' : 'production.order.form.title')}
          </DialogTitle>
          <DialogDescription>{t('production.order.form.description')}</DialogDescription>
        </DialogHeader>
        <ScrollArea className='min-h-0'>
          <form
            id='production-order-form'
            className='px-6 py-5'
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              form.handleSubmit();
            }}
          >
            {saveError && (
              <p
                role='alert'
                className='mb-4 rounded-lg border border-destructive/30 p-3 text-sm text-destructive'
              >
                {saveError}
              </p>
            )}
            <div className='grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3'>
              {!order && (
                <form.AppField
                  name='productionClientId'
                  children={(field) => (
                    <field.ComboboxField
                      label={t('production.order.integration')}
                      loadPage={loadIntegrations}
                      lookupKey={['production', selectedBranch.id, 'integrations']}
                      clearable
                    />
                  )}
                />
              )}
              {!order && canView('production_integration.fields.remote_code.view') && (
                <form.AppField
                  name='remoteId'
                  children={(field) => (
                    <field.TextField
                      label={t('production.field.remoteId')}
                      description={t('production.order.remoteIdHelp')}
                    />
                  )}
                />
              )}
              {canView('production_integration.fields.remote_code.view') && (
                <form.AppField
                  name='code'
                  children={(field) => <field.TextField label={t('production.field.orderCode')} />}
                />
              )}
              {canView('production_integration.fields.order_status.view') && (
                <form.AppField
                  name='status'
                  children={(field) => (
                    <field.TextField label={t('production.field.status')} disabled />
                  )}
                />
              )}
              {canView('production_integration.fields.template.view') && (
                <form.AppField
                  name='templateRemoteId'
                  children={(field) => (
                    <field.TextField label={t('production.field.templateRemoteId')} />
                  )}
                />
              )}
              {canView('production_integration.fields.template.view') && (
                <form.AppField
                  name='templateCode'
                  children={(field) => (
                    <field.TextField label={t('production.field.templateCode')} />
                  )}
                />
              )}
              {canView('production_integration.fields.template.view') && (
                <form.AppField
                  name='versionRemoteId'
                  children={(field) => (
                    <field.TextField label={t('production.field.versionRemoteId')} />
                  )}
                />
              )}
              {canView('production_integration.fields.template.view') && (
                <form.AppField
                  name='versionCode'
                  children={(field) => (
                    <field.TextField label={t('production.field.versionCode')} />
                  )}
                />
              )}
              {(!order || canView('production_integration.fields.product.view')) && (
                <form.AppField
                  name='productName'
                  children={(field) => (
                    <field.TextField label={t('production.field.product')} required />
                  )}
                />
              )}
              {canView('production_integration.fields.product.view') && (
                <form.AppField name='sku' children={(field) => <field.TextField label='SKU' />} />
              )}
              {canView('production_integration.fields.product.view') && (
                <form.AppField name='muk' children={(field) => <field.TextField label='MUK' />} />
              )}
              {canView('production_integration.fields.warehouse.view') && (
                <form.AppField
                  name='warehouseId'
                  children={(field) => (
                    <field.ComboboxField
                      label={t('production.field.warehouse')}
                      loadPage={loadWarehouses}
                      lookupKey={['production', selectedBranch.id, 'warehouses']}
                      selectedLabel={order?.warehouse}
                      clearable
                    />
                  )}
                />
              )}
              {canView('production_integration.fields.priority.view') && (
                <form.AppField
                  name='priority'
                  children={(field) => <field.TextField label={t('production.field.priority')} />}
                />
              )}
              {canView('production_integration.fields.responsible.view') && (
                <form.AppField
                  name='responsibleUserId'
                  children={(field) => (
                    <field.ComboboxField
                      label={t('production.field.responsible')}
                      loadPage={loadResponsibles}
                      lookupKey={['production', selectedBranch.id, 'responsibles']}
                      selectedLabel={order?.responsible}
                      clearable
                    />
                  )}
                />
              )}
              {canView('production_integration.fields.plan_quantity.view') && (
                <form.AppField
                  name='planQuantity'
                  children={(field) => (
                    <field.TextField
                      type='number'
                      min={0}
                      label={t('production.field.planQuantity')}
                    />
                  )}
                />
              )}
              {canView('production_integration.fields.completed_quantity.view') && (
                <form.AppField
                  name='completedQuantity'
                  children={(field) => (
                    <field.TextField
                      type='number'
                      min={0}
                      label={t('production.field.completedQuantity')}
                    />
                  )}
                />
              )}
              {canView('production_integration.fields.remaining_quantity.view') && (
                <form.Subscribe
                  selector={(state) => [state.values.planQuantity, state.values.completedQuantity]}
                >
                  {([planQuantity, completedQuantity]) => (
                    <div className='space-y-2'>
                      <label className='text-sm font-medium'>
                        {t('production.field.remainingQuantity')}
                      </label>
                      <div className='flex h-9 items-center rounded-md border bg-muted/40 px-3 text-sm tabular-nums'>
                        {Math.max(planQuantity - completedQuantity, 0)}
                      </div>
                    </div>
                  )}
                </form.Subscribe>
              )}
              {canView('production_integration.fields.plan_quantity.view') && (
                <form.AppField
                  name='unit'
                  children={(field) => <field.TextField label={t('production.field.unit')} />}
                />
              )}
              {canView('production_integration.fields.planned_dates.view') && (
                <form.AppField
                  name='planStart'
                  children={(field) => (
                    <field.TextField
                      type='datetime-local'
                      label={t('production.field.planStart')}
                    />
                  )}
                />
              )}
              {canView('production_integration.fields.planned_dates.view') && (
                <form.AppField
                  name='planEnd'
                  children={(field) => (
                    <field.TextField type='datetime-local' label={t('production.field.planEnd')} />
                  )}
                />
              )}
              <div className='md:col-span-2 xl:col-span-3'>
                {canView('production_integration.fields.notes.view') && (
                  <form.AppField
                    name='notes'
                    children={(field) => (
                      <field.TextareaField label={t('production.field.notes')} />
                    )}
                  />
                )}
              </div>
            </div>
          </form>
        </ScrollArea>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => handleOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='production-order-form' disabled={saving}>
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
