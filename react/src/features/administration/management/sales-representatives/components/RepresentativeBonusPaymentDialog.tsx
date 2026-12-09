'use client';

import { useId, useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import {
  cancelRepresentativeBonusPayment,
  createRepresentativeBonusPayment
} from '@services/api/management/sales-representatives/salesRepresentativeApi';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { FieldGroup } from '@shared/components/ui/Field';
import { useAppForm } from '@shared/lib/form';
import {
  createBonusPaymentSchema,
  createCancelBonusPaymentSchema,
  type BonusPaymentFormValues
} from '../schemas/salesRepresentativeSchema';

interface PaymentDialogProps {
  id: string;
  action: 'create' | number;
  warehouses: { id: number; name: string }[];
  onClose: () => void;
  onSaved: () => void;
}

export function RepresentativeBonusPaymentDialog({ action, ...props }: PaymentDialogProps) {
  return action === 'create' ? (
    <NewBonusPayment {...props} />
  ) : (
    <CancelBonusPayment {...props} paymentId={action} />
  );
}

function NewBonusPayment({ id, warehouses, onClose, onSaved }: Omit<PaymentDialogProps, 'action'>) {
  const formId = useId();
  const { t } = useI18n();
  const [requestKey] = useState(() => crypto.randomUUID());
  const [error, setError] = useState('');
  const [today] = useState(() =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Baku' }).format(new Date())
  );
  const form = useAppForm({
    defaultValues: {
      amount: undefined,
      date: today,
      method: 'cash',
      warehouse: 'none',
      reference: '',
      note: ''
    } as BonusPaymentFormValues,
    validators: { onSubmit: createBonusPaymentSchema(t) },
    onSubmit: async ({ value }) => {
      if (value.amount === undefined) return;
      setError('');
      try {
        await createRepresentativeBonusPayment(id, {
          request_key: requestKey,
          amount: value.amount,
          payment_date: value.date,
          payment_method: value.method,
          warehouse_id: value.warehouse === 'none' ? undefined : Number(value.warehouse),
          reference: value.reference.trim() || undefined,
          note: value.note.trim() || undefined
        });
        onSaved();
        onClose();
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : String(reason));
      }
    }
  });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('management.salesRepresentatives.pay')}</DialogTitle>
          <DialogDescription>
            {t('management.salesRepresentatives.paymentHistory')}
          </DialogDescription>
        </DialogHeader>
        <form
          id={formId}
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
                name='amount'
                children={(field) => (
                  <field.TextField
                    label={t('management.salesRepresentatives.amount')}
                    type='number'
                    min='0.01'
                    step='0.01'
                    required
                  />
                )}
              />
              <form.AppField
                name='date'
                children={(field) => (
                  <field.TextField label={t('sales.date')} type='date' max={today} required />
                )}
              />
              <form.AppField
                name='method'
                children={(field) => (
                  <field.SelectField
                    label={t('sales.paymentType')}
                    options={(['cash', 'card', 'bank'] as const).map((value) => ({
                      value,
                      label: t(`sales.payment.${value}`)
                    }))}
                  />
                )}
              />
              {!!warehouses.length && (
                <form.AppField
                  name='warehouse'
                  children={(field) => (
                    <field.SelectField
                      label={t('sales.warehouse')}
                      options={[
                        { value: 'none', label: t('common.select') },
                        ...warehouses.map((warehouse) => ({
                          value: String(warehouse.id),
                          label: warehouse.name
                        }))
                      ]}
                    />
                  )}
                />
              )}
            </div>
            <form.AppField
              name='reference'
              children={(field) => (
                <field.TextField
                  label={t('management.salesRepresentatives.reference')}
                  maxLength={255}
                />
              )}
            />
            <form.AppField
              name='note'
              children={(field) => (
                <field.TextareaField label={t('sales.note')} maxLength={2000} rows={3} />
              )}
            />
            {error && (
              <p role='alert' className='text-sm text-destructive'>
                {error}
              </p>
            )}
          </FieldGroup>
        </form>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button variant='outline' onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form={formId}>
              {t('management.salesRepresentatives.pay')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CancelBonusPayment({
  id,
  paymentId,
  onClose,
  onSaved
}: Pick<PaymentDialogProps, 'id' | 'onClose' | 'onSaved'> & {
  paymentId: number;
}) {
  const formId = useId();
  const { t } = useI18n();
  const [error, setError] = useState('');
  const form = useAppForm({
    defaultValues: { note: '' },
    validators: { onSubmit: createCancelBonusPaymentSchema(t) },
    onSubmit: async ({ value }) => {
      setError('');
      try {
        await cancelRepresentativeBonusPayment(id, paymentId, value.note.trim());
        onSaved();
        onClose();
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : String(reason));
      }
    }
  });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('management.salesRepresentatives.cancelPayment')}</DialogTitle>
          <DialogDescription>
            {t('management.salesRepresentatives.cancelDescription')}
          </DialogDescription>
        </DialogHeader>
        <form
          id={formId}
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <form.AppField
            name='note'
            children={(field) => (
              <field.TextareaField
                label={t('management.salesRepresentatives.cancellationReason')}
                maxLength={2000}
                required
                rows={3}
              />
            )}
          />
          {error && (
            <p role='alert' className='mt-3 text-sm text-destructive'>
              {error}
            </p>
          )}
        </form>
        <DialogFooter>
          <Button variant='outline' onClick={onClose}>
            {t('common.close')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form={formId} variant='destructive'>
              {t('management.salesRepresentatives.cancelPayment')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
