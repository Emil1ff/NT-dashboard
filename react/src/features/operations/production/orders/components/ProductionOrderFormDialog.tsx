'use client';

import { useState } from 'react';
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
  ProductionOrderInput,
  ProductionOrderOptions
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
  warehouse: '',
  status: 'draft',
  planQuantity: 0,
  priority: 'normal',
  responsible: '',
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

export function ProductionOrderFormDialog({
  open,
  onOpenChange,
  onSave,
  options,
  optionsLoading,
  optionsError,
  onRetryOptions
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: ProductionOrderInput) => Promise<void>;
  options: ProductionOrderOptions | null;
  optionsLoading: boolean;
  optionsError: string;
  onRetryOptions: () => void;
}) {
  const { t } = useI18n();
  const [saving, setSaving] = useState(false);
  const hasOptions = Boolean(options?.warehouses.length || options?.responsibles.length);
  const form = useAppForm({
    defaultValues: initialValues,
    validators: { onSubmit: createProductionOrderSchema(t) },
    onSubmit: async ({ value }) => {
      setSaving(true);
      try {
        await onSave(value);
        form.reset();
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
          <DialogTitle>{t('production.order.form.title')}</DialogTitle>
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
            {optionsLoading ? (
              <p role='status' className='mb-4 text-sm text-muted-foreground'>
                {t('forms.toast.loading')}
              </p>
            ) : optionsError ? (
              <div
                role='alert'
                className='mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive'
              >
                <span>{optionsError}</span>
                <Button type='button' size='sm' variant='outline' onClick={onRetryOptions}>
                  {t('customer.toolbar.refresh')}
                </Button>
              </div>
            ) : !hasOptions ? (
              <p role='status' className='mb-4 rounded-lg border p-3 text-sm text-muted-foreground'>
                {t('table.empty.noData.title')}
              </p>
            ) : null}
            <div className='grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3'>
              <form.AppField
                name='remoteId'
                children={(field) => (
                  <field.TextField
                    label={t('production.field.remoteId')}
                    description={t('production.order.remoteIdHelp')}
                  />
                )}
              />
              <form.AppField
                name='code'
                children={(field) => <field.TextField label={t('production.field.orderCode')} />}
              />
              <form.AppField
                name='status'
                children={(field) => (
                  <field.TextField label={t('production.field.status')} disabled />
                )}
              />
              <form.AppField
                name='templateRemoteId'
                children={(field) => (
                  <field.TextField label={t('production.field.templateRemoteId')} />
                )}
              />
              <form.AppField
                name='templateCode'
                children={(field) => <field.TextField label={t('production.field.templateCode')} />}
              />
              <form.AppField
                name='versionRemoteId'
                children={(field) => (
                  <field.TextField label={t('production.field.versionRemoteId')} />
                )}
              />
              <form.AppField
                name='versionCode'
                children={(field) => <field.TextField label={t('production.field.versionCode')} />}
              />
              <form.AppField
                name='productName'
                children={(field) => (
                  <field.TextField label={t('production.field.product')} required />
                )}
              />
              <form.AppField name='sku' children={(field) => <field.TextField label='SKU' />} />
              <form.AppField name='muk' children={(field) => <field.TextField label='MUK' />} />
              <form.AppField
                name='warehouse'
                children={(field) => (
                  <field.SelectField
                    label={t('production.field.warehouse')}
                    options={options?.warehouses ?? []}
                  />
                )}
              />
              <form.AppField
                name='priority'
                children={(field) => <field.TextField label={t('production.field.priority')} />}
              />
              <form.AppField
                name='responsible'
                children={(field) => (
                  <field.SelectField
                    label={t('production.field.responsible')}
                    options={options?.responsibles ?? []}
                  />
                )}
              />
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
              <form.AppField
                name='unit'
                children={(field) => <field.TextField label={t('production.field.unit')} />}
              />
              <form.AppField
                name='planStart'
                children={(field) => (
                  <field.TextField type='datetime-local' label={t('production.field.planStart')} />
                )}
              />
              <form.AppField
                name='planEnd'
                children={(field) => (
                  <field.TextField type='datetime-local' label={t('production.field.planEnd')} />
                )}
              />
              <div className='md:col-span-2 xl:col-span-3'>
                <form.AppField
                  name='notes'
                  children={(field) => <field.TextareaField label={t('production.field.notes')} />}
                />
              </div>
            </div>
          </form>
        </ScrollArea>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => handleOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton
              form='production-order-form'
              disabled={saving || optionsLoading || Boolean(optionsError)}
            >
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
