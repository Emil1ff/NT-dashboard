'use client';

import { useState, type FormEvent } from 'react';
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
import { Field, FieldDescription, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';
import { Textarea } from '@shared/components/ui/Textarea';
import type { ProductionOrderInput } from '@services/api/production/productionTypes';

const initialValues: ProductionOrderInput = {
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
  onSave
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: ProductionOrderInput) => Promise<void>;
}) {
  const { t } = useI18n();
  const [values, setValues] = useState(initialValues);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const invalid = submitted && !values.productName.trim();

  function setValue<K extends keyof ProductionOrderInput>(key: K, value: ProductionOrderInput[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (!values.productName.trim()) return;
    setSaving(true);
    try {
      await onSave({ ...values, productName: values.productName.trim() });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-6xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('production.order.form.title')}</DialogTitle>
          <DialogDescription>{t('production.order.form.description')}</DialogDescription>
        </DialogHeader>
        <ScrollArea className='min-h-0'>
          <form id='production-order-form' className='px-6 py-5' onSubmit={submit}>
            <div className='grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3'>
              <TextField
                label={t('production.field.remoteId')}
                value={values.remoteId}
                onChange={(value) => setValue('remoteId', value)}
                description={t('production.order.remoteIdHelp')}
              />
              <TextField
                label={t('production.field.orderCode')}
                value={values.code}
                onChange={(value) => setValue('code', value)}
              />
              <TextField
                label={t('production.field.status')}
                value={t('production.status.draft')}
                disabled
                onChange={() => undefined}
              />
              <TextField
                label={t('production.field.templateRemoteId')}
                value={values.templateRemoteId}
                onChange={(value) => setValue('templateRemoteId', value)}
              />
              <TextField
                label={t('production.field.templateCode')}
                value={values.templateCode}
                onChange={(value) => setValue('templateCode', value)}
              />
              <TextField
                label={t('production.field.versionRemoteId')}
                value={values.versionRemoteId}
                onChange={(value) => setValue('versionRemoteId', value)}
              />
              <TextField
                label={t('production.field.versionCode')}
                value={values.versionCode}
                onChange={(value) => setValue('versionCode', value)}
              />
              <TextField
                label={t('production.field.product')}
                value={values.productName}
                required
                invalid={invalid}
                error={t('production.validation.required')}
                onChange={(value) => setValue('productName', value)}
              />
              <TextField
                label='SKU'
                value={values.sku}
                onChange={(value) => setValue('sku', value)}
              />
              <TextField
                label='MUK'
                value={values.muk}
                onChange={(value) => setValue('muk', value)}
              />
              <Field>
                <FieldLabel>{t('production.field.warehouse')}</FieldLabel>
                <Select
                  value={values.warehouse}
                  onValueChange={(value) => setValue('warehouse', value ?? '')}
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder={t('common.select')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='Default Warehouse'>Default Warehouse</SelectItem>
                    <SelectItem value='Mərkəzi Anbar'>Mərkəzi Anbar</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <TextField
                label={t('production.field.priority')}
                value={values.priority}
                onChange={(value) => setValue('priority', value)}
              />
              <Field>
                <FieldLabel>{t('production.field.responsible')}</FieldLabel>
                <Select
                  value={values.responsible}
                  onValueChange={(value) => setValue('responsible', value ?? '')}
                >
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder={t('common.select')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='Operator 1'>Operator 1</SelectItem>
                    <SelectItem value='Operator 2'>Operator 2</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <TextField
                type='number'
                label={t('production.field.planQuantity')}
                value={String(values.planQuantity)}
                onChange={(value) => setValue('planQuantity', Number(value))}
              />
              <TextField
                type='number'
                label={t('production.field.completedQuantity')}
                value={String(values.completedQuantity)}
                onChange={(value) => setValue('completedQuantity', Number(value))}
              />
              <TextField
                type='number'
                label={t('production.field.remainingQuantity')}
                value={String(Math.max(values.planQuantity - values.completedQuantity, 0))}
                disabled
                onChange={() => undefined}
              />
              <TextField
                label={t('production.field.unit')}
                value={values.unit}
                onChange={(value) => setValue('unit', value)}
              />
              <TextField
                type='datetime-local'
                label={t('production.field.planStart')}
                value={values.planStart}
                onChange={(value) => setValue('planStart', value)}
              />
              <TextField
                type='datetime-local'
                label={t('production.field.planEnd')}
                value={values.planEnd}
                onChange={(value) => setValue('planEnd', value)}
              />
              <Field className='md:col-span-2 xl:col-span-3'>
                <FieldLabel htmlFor='production-order-notes'>
                  {t('production.field.notes')}
                </FieldLabel>
                <Textarea
                  id='production-order-notes'
                  value={values.notes}
                  onChange={(event) => setValue('notes', event.target.value)}
                />
              </Field>
            </div>
          </form>
        </ScrollArea>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button type='submit' form='production-order-form' disabled={saving}>
            {t('management.action.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TextField({
  label,
  value,
  onChange,
  description,
  error,
  required,
  invalid,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange'> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  description?: string;
  error?: string;
  invalid?: boolean;
}) {
  return (
    <Field data-invalid={invalid}>
      <FieldLabel>
        {label}
        {required ? ' *' : ''}
      </FieldLabel>
      <Input
        {...props}
        value={value}
        aria-invalid={invalid}
        onChange={(event) => onChange(event.target.value)}
      />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {invalid ? <FieldDescription className='text-destructive'>{error}</FieldDescription> : null}
    </Field>
  );
}
