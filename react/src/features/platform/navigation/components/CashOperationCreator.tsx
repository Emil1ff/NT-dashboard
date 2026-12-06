'use client';

import { useRef, useState } from 'react';
import { useStore } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@shared/components/ui/Dialog';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { useAppForm } from '@shared/lib/form';
import {
  createCashOperation,
  getCashOperationOptions,
  type CashOperationOptions
} from '@services/api/accounting/accountingApi';
import { cashOperationSchema, emptyCashOperation } from '../schemas/cashOperationSchema';

export function CashOperationCreator({ onCreated }: { onCreated: () => void }) {
  const { t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const [open, setOpen] = useState(false);
  const saving = useRef(false);
  const options = useQuery({
    queryKey: ['cash-operation-create-options', selectedBranch.id],
    queryFn: ({ signal }) => getCashOperationOptions(signal),
    enabled: open,
    refetchOnWindowFocus: false
  });

  function close() {
    if (!saving.current) setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogTrigger render={<Button />}>
        <Icons.add data-icon='inline-start' />
        {t('management.action.create')}
      </DialogTrigger>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('liveCash.createTitle')}</DialogTitle>
          <DialogDescription>{selectedBranch.name}</DialogDescription>
        </DialogHeader>
        {options.error ? (
          <div className='space-y-3 p-6'>
            <p role='alert' className='text-sm text-destructive'>
              {options.error.message}
            </p>
            <Button variant='outline' onClick={() => void options.refetch()}>
              {t('common.tryAgain')}
            </Button>
          </div>
        ) : !options.data ? (
          <p role='status' className='p-6 text-sm text-muted-foreground'>
            {t('forms.toast.loading')}
          </p>
        ) : options.data.can_adjust || options.data.can_transfer ? (
          <CashOperationForm
            options={options.data}
            onCancel={close}
            onSaving={(value) => {
              saving.current = value;
            }}
            onSaved={() => {
              setOpen(false);
              toast.success(t('liveCash.created'));
              onCreated();
            }}
          />
        ) : (
          <p role='status' className='p-6 text-sm text-muted-foreground'>
            {t('common.noAccess')}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CashOperationForm({
  options,
  onCancel,
  onSaving,
  onSaved
}: {
  options: CashOperationOptions;
  onCancel: () => void;
  onSaving: (value: boolean) => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const submission = useRef<{ payload: string; key: string } | null>(null);
  const form = useAppForm({
    defaultValues: {
      ...emptyCashOperation,
      operationDate: options.date,
      mode: options.can_adjust ? ('adjustment' as const) : ('transfer' as const)
    },
    validators: { onSubmit: cashOperationSchema },
    onSubmit: async ({ value }) => {
      if (submitting.current) return;
      const amount = Number(value.amount.replace(',', '.'));
      if (value.mode === 'transfer' && amount < 1) {
        setError(t('liveCash.transferMinimum'));
        return;
      }
      const data = {
        operationDate: options.can_edit_date ? value.operationDate : options.date,
        direction: value.direction,
        paymentType: options.can_edit_payment_type ? value.paymentType : ('cash' as const),
        amount,
        notes: options.can_edit_notes ? value.notes.trim() : '',
        transferOperation: value.mode === 'transfer' ? value.transferOperation : undefined
      };
      const payload = JSON.stringify(data);
      if (submission.current?.payload !== payload)
        submission.current = { payload, key: crypto.randomUUID() };
      submitting.current = true;
      onSaving(true);
      setPending(true);
      setError('');
      try {
        await createCashOperation(data, submission.current.key);
        onSaved();
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : t('common.error'));
      } finally {
        submitting.current = false;
        onSaving(false);
        setPending(false);
      }
    }
  });
  const values = useStore(form.store, (state) => state.values);

  return (
    <form
      className='grid min-h-0 grid-rows-[minmax(0,1fr)_auto]'
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <div className='grid gap-4 overflow-auto px-6 py-5 sm:grid-cols-2'>
        {options.can_adjust && options.can_transfer && (
          <Field className='sm:col-span-2'>
            <FieldLabel htmlFor='cash-operation-mode'>{t('liveCash.mode')}</FieldLabel>
            <select
              id='cash-operation-mode'
              className='h-9 rounded-md border bg-background px-3'
              value={values.mode}
              onChange={(event) =>
                form.setFieldValue(
                  'mode',
                  event.target.value === 'transfer' ? 'transfer' : 'adjustment'
                )
              }
            >
              <option value='adjustment'>{t('liveCash.adjustment')}</option>
              <option value='transfer'>{t('liveCash.transfer')}</option>
            </select>
          </Field>
        )}
        {options.can_edit_date && (
          <Field>
            <FieldLabel htmlFor='cash-operation-date'>{t('liveCash.date')}</FieldLabel>
            <Input
              id='cash-operation-date'
              type='date'
              required
              value={values.operationDate}
              onChange={(event) => form.setFieldValue('operationDate', event.target.value)}
            />
          </Field>
        )}
        {values.mode === 'transfer' ? (
          <Field>
            <FieldLabel htmlFor='cash-operation-transfer'>{t('liveCash.direction')}</FieldLabel>
            <select
              id='cash-operation-transfer'
              className='h-9 rounded-md border bg-background px-3'
              disabled={!options.can_edit_transfer}
              value={values.transferOperation}
              onChange={(event) =>
                form.setFieldValue(
                  'transferOperation',
                  event.target.value === 'cash_to_account' ? 'cash_to_account' : 'account_to_cash'
                )
              }
            >
              <option value='account_to_cash'>{t('liveCash.accountToCash')}</option>
              <option value='cash_to_account'>{t('liveCash.cashToAccount')}</option>
            </select>
          </Field>
        ) : (
          <>
            <Field>
              <FieldLabel htmlFor='cash-operation-direction'>{t('liveCash.direction')}</FieldLabel>
              <select
                id='cash-operation-direction'
                className='h-9 rounded-md border bg-background px-3'
                value={values.direction}
                onChange={(event) =>
                  form.setFieldValue(
                    'direction',
                    event.target.value === 'outflow' ? 'outflow' : 'inflow'
                  )
                }
              >
                <option value='inflow'>{t('liveCash.inflow')}</option>
                <option value='outflow'>{t('liveCash.outflow')}</option>
              </select>
            </Field>
            {options.can_edit_payment_type && (
              <Field>
                <FieldLabel htmlFor='cash-operation-method'>{t('liveExpense.payment')}</FieldLabel>
                <select
                  id='cash-operation-method'
                  className='h-9 rounded-md border bg-background px-3'
                  value={values.paymentType}
                  onChange={(event) => {
                    const method = event.target.value;
                    if (method === 'cash' || method === 'bank' || method === 'online')
                      form.setFieldValue('paymentType', method);
                  }}
                >
                  <option value='cash'>{t('liveExpense.cash')}</option>
                  <option value='bank'>{t('liveExpense.bank')}</option>
                  <option value='online'>{t('liveExpense.online')}</option>
                </select>
              </Field>
            )}
          </>
        )}
        <Field>
          <FieldLabel htmlFor='cash-operation-amount'>{t('liveExpense.amount')}</FieldLabel>
          <Input
            id='cash-operation-amount'
            inputMode='decimal'
            pattern='[0-9]+([.,][0-9]{1,2})?'
            required
            value={values.amount}
            onChange={(event) => form.setFieldValue('amount', event.target.value)}
          />
        </Field>
        {options.can_edit_notes && (
          <Field className='sm:col-span-2'>
            <FieldLabel htmlFor='cash-operation-notes'>{t('liveExpense.notes')}</FieldLabel>
            <Input
              id='cash-operation-notes'
              maxLength={1000}
              value={values.notes}
              onChange={(event) => form.setFieldValue('notes', event.target.value)}
            />
          </Field>
        )}
        {error && (
          <p role='alert' className='text-sm text-destructive sm:col-span-2'>
            {error}
          </p>
        )}
      </div>
      <DialogFooter className='m-0 px-6 py-4'>
        <Button type='button' variant='outline' disabled={pending} onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button type='submit' disabled={pending}>
          {t('management.action.save')}
        </Button>
      </DialogFooter>
    </form>
  );
}
