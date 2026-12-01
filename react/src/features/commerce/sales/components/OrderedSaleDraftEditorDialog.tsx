'use client';

import { useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { Field, FieldError, FieldGroup, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { useAppForm } from '@shared/lib/form';
import type {
  OrderedSaleDraftDetail,
  OrderedSaleDraftFormValues as ApiDraftValues,
  OrderedSaleDraftOption
} from '@services/api/accounting/orderedSaleDraftApi';
import {
  createOrderedSaleDraftSchema,
  type OrderedSaleDraftFormValues
} from '../schemas/orderedSaleDraftSchema';

interface OrderedSaleDraftEditorDialogProps {
  open: boolean;
  draft: OrderedSaleDraftDetail | null;
  warehouses: OrderedSaleDraftOption[];
  customers: OrderedSaleDraftOption[];
  onOpenChange: (open: boolean) => void;
  onSave: (values: ApiDraftValues) => Promise<void>;
}

function defaults(draft: OrderedSaleDraftDetail | null): OrderedSaleDraftFormValues {
  return {
    warehouseId: draft?.warehouseId ? String(draft.warehouseId) : '',
    customerId: draft?.form.customerId ? String(draft.form.customerId) : '',
    items: draft?.form.items.length
      ? draft.form.items.map((item) => ({
          name: item.name,
          quantity: String(item.quantity),
          price: String(item.price),
          source: item.source
        }))
      : [{ name: '', quantity: '1', price: '0' }],
    paymentType: draft?.form.paymentType ?? 'cash',
    plannedPayment: String(draft?.form.plannedPayment ?? 0),
    notes: draft?.form.notes ?? ''
  };
}

export function OrderedSaleDraftEditorDialog({
  open,
  draft,
  warehouses,
  customers,
  onOpenChange,
  onSave
}: OrderedSaleDraftEditorDialogProps) {
  const { t } = useI18n();
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const form = useAppForm({
    defaultValues: defaults(draft),
    validators: { onSubmit: createOrderedSaleDraftSchema(t) },
    onSubmit: async ({ value }) => {
      setSaving(true);
      setSubmitError('');
      try {
        const customer = customers.find((item) => String(item.id) === value.customerId);
        await onSave({
          warehouseId: Number(value.warehouseId),
          customerId: value.customerId ? Number(value.customerId) : undefined,
          customerName: customer?.name,
          items: value.items.map((item) => ({
            name: item.name.trim(),
            quantity: Number(item.quantity),
            price: Number(item.price),
            source: item.source
          })),
          paymentType: value.paymentType,
          plannedPayment: Number(value.plannedPayment),
          notes: value.notes
        });
      } catch (reason) {
        setSubmitError(reason instanceof Error ? reason.message : String(reason));
      } finally {
        setSaving(false);
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-3xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(draft ? 'orderedSales.editTitle' : 'orderedSales.createTitle')}
          </DialogTitle>
          <DialogDescription>
            {draft ? draft.id : t('orderedSales.formDescription')}
          </DialogDescription>
        </DialogHeader>
        <form
          id='ordered-sale-draft-form'
          className='min-h-0 overflow-y-auto px-6 py-5'
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <FieldGroup>
            <div className='grid gap-4 sm:grid-cols-2'>
              <form.AppField
                name='warehouseId'
                children={(field) => (
                  <field.SelectField
                    label={t('sales.warehouse')}
                    required
                    options={warehouses.map((item) => ({
                      value: String(item.id),
                      label: item.name
                    }))}
                  />
                )}
              />
              <form.AppField
                name='customerId'
                children={(field) => (
                  <field.SelectField
                    label={t('sales.customer')}
                    options={customers.map((item) => ({
                      value: String(item.id),
                      label: item.name
                    }))}
                  />
                )}
              />
              <form.AppField
                name='paymentType'
                children={(field) => (
                  <field.SelectField
                    label={t('sales.paymentType')}
                    required
                    options={[
                      { value: 'cash', label: t('marketing.cards.issue.cash') },
                      { value: 'bank', label: t('marketing.cards.issue.bank') },
                      { value: 'online', label: t('marketing.cards.issue.online') }
                    ]}
                  />
                )}
              />
              <form.AppField
                name='plannedPayment'
                children={(field) => (
                  <field.TextField
                    type='number'
                    min={0}
                    step='0.01'
                    label={t('orderedSales.plannedPayment')}
                    required
                  />
                )}
              />
            </div>
            <form.Field
              name='items'
              mode='array'
              children={(itemsField) => (
                <section className='grid gap-3'>
                  <div className='flex items-center justify-between'>
                    <h3 className='text-sm font-semibold'>{t('orderedSales.items')}</h3>
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      onClick={() => itemsField.pushValue({ name: '', quantity: '1', price: '0' })}
                    >
                      <Icons.add data-icon='inline-start' />
                      {t('orderedSales.addItem')}
                    </Button>
                  </div>
                  {itemsField.state.value.map((_, index) => (
                    <div
                      key={index}
                      className='grid gap-3 rounded-md border p-3 sm:grid-cols-[1fr_8rem_8rem_auto]'
                    >
                      <form.Field
                        name={`items[${index}].name`}
                        children={(field) => {
                          const invalid = field.state.meta.isTouched && !field.state.meta.isValid;
                          return (
                            <Field data-invalid={invalid}>
                              <FieldLabel htmlFor={field.name}>
                                {t('product.field.name')}
                              </FieldLabel>
                              <Input
                                id={field.name}
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(event) => field.handleChange(event.target.value)}
                                aria-invalid={invalid}
                              />
                              {invalid ? <FieldError errors={field.state.meta.errors} /> : null}
                            </Field>
                          );
                        }}
                      />
                      <form.Field
                        name={`items[${index}].quantity`}
                        children={(field) => (
                          <Field>
                            <FieldLabel htmlFor={field.name}>
                              {t('production.field.quantity')}
                            </FieldLabel>
                            <Input
                              id={field.name}
                              type='number'
                              min={0.01}
                              step='0.01'
                              value={field.state.value}
                              onChange={(event) => field.handleChange(event.target.value)}
                            />
                          </Field>
                        )}
                      />
                      <form.Field
                        name={`items[${index}].price`}
                        children={(field) => (
                          <Field>
                            <FieldLabel htmlFor={field.name}>
                              {t('product.management.field.salePrice')}
                            </FieldLabel>
                            <Input
                              id={field.name}
                              type='number'
                              min={0}
                              step='0.01'
                              value={field.state.value}
                              onChange={(event) => field.handleChange(event.target.value)}
                            />
                          </Field>
                        )}
                      />
                      <Button
                        type='button'
                        size='icon'
                        variant='ghost'
                        disabled={itemsField.state.value.length === 1}
                        onClick={() => itemsField.removeValue(index)}
                        aria-label={t('orderedSales.removeItem')}
                      >
                        <Icons.trash />
                      </Button>
                    </div>
                  ))}
                </section>
              )}
            />
            <form.AppField
              name='notes'
              children={(field) => (
                <field.TextareaField
                  label={t('product.management.field.notes')}
                  rows={3}
                  maxLength={1000}
                  showCount
                />
              )}
            />
            {submitError ? (
              <p role='alert' className='text-sm text-destructive'>
                {submitError}
              </p>
            ) : null}
          </FieldGroup>
        </form>
        <DialogFooter className='mx-0 mb-0 border-t px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='ordered-sale-draft-form' disabled={saving}>
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
