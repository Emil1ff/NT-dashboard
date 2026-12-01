'use client';

import { useRef, useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import { useAppForm } from '@shared/lib/form';
import { createCashOperation } from '@services/api/accounting/accountingApi';
import {
  cashOperationSchema,
  emptyCashOperation,
  type CashOperationValues
} from '../schemas/cashOperationSchema';

export function CashOperationCreator({ onCreated }: { onCreated: () => void }) {
  const { t } = useI18n();
  const [value, setValue] = useState<CashOperationValues>(emptyCashOperation);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const submission = useRef<{ payload: string; key: string } | null>(null);
  const formApi = useAppForm({
    defaultValues: emptyCashOperation,
    validators: { onSubmit: cashOperationSchema },
    onSubmit: async ({ value: submitted }) => {
      setSaving(true);
      try {
        const payload = {
          operationDate: submitted.operationDate,
          direction: submitted.direction,
          paymentType: submitted.paymentType,
          amount: Number(submitted.amount),
          notes: submitted.notes
        };
        const fingerprint = JSON.stringify(payload);
        if (!submission.current || submission.current.payload !== fingerprint) {
          submission.current = { payload: fingerprint, key: crypto.randomUUID() };
        }
        await createCashOperation(payload, submission.current.key);
        submission.current = null;
        setValue(emptyCashOperation);
        formApi.reset();
        setSuccess(true);
        setError('');
        onCreated();
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : String(reason));
        setSuccess(false);
      } finally {
        setSaving(false);
      }
    }
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        formApi.handleSubmit();
      }}
      className='grid gap-3 rounded-md border p-4 sm:grid-cols-2 lg:grid-cols-5'
    >
      <label className='grid gap-1 text-sm'>
        <span>{t('liveCash.date')}</span>
        <Input
          type='date'
          required
          value={value.operationDate}
          onChange={(event) => {
            setValue((current) => ({ ...current, operationDate: event.target.value }));
            formApi.setFieldValue('operationDate', event.target.value);
          }}
        />
      </label>
      <label className='grid gap-1 text-sm'>
        <span>{t('liveCash.direction')}</span>
        <select
          className='h-9 rounded-md border bg-background px-3'
          value={value.direction}
          onChange={(event) => {
            const next = event.target.value as CashOperationValues['direction'];
            setValue((current) => ({ ...current, direction: next }));
            formApi.setFieldValue('direction', next);
          }}
        >
          <option value='inflow'>{t('liveCash.inflow')}</option>
          <option value='outflow'>{t('liveCash.outflow')}</option>
        </select>
      </label>
      <label className='grid gap-1 text-sm'>
        <span>{t('liveExpense.payment')}</span>
        <select
          className='h-9 rounded-md border bg-background px-3'
          value={value.paymentType}
          onChange={(event) => {
            const next = event.target.value as CashOperationValues['paymentType'];
            setValue((current) => ({ ...current, paymentType: next }));
            formApi.setFieldValue('paymentType', next);
          }}
        >
          <option value='cash'>{t('liveExpense.cash')}</option>
          <option value='bank'>{t('liveExpense.bank')}</option>
          <option value='online'>{t('liveExpense.online')}</option>
        </select>
      </label>
      <label className='grid gap-1 text-sm'>
        <span>{t('liveExpense.amount')}</span>
        <Input
          type='number'
          min='0.01'
          step='0.01'
          required
          value={value.amount}
          onChange={(event) => {
            setValue((current) => ({ ...current, amount: event.target.value }));
            formApi.setFieldValue('amount', event.target.value);
          }}
        />
      </label>
      <label className='grid gap-1 text-sm'>
        <span>{t('liveExpense.notes')}</span>
        <Input
          value={value.notes}
          onChange={(event) => {
            setValue((current) => ({ ...current, notes: event.target.value }));
            formApi.setFieldValue('notes', event.target.value);
          }}
        />
      </label>
      <div>
        <Button type='submit' disabled={saving}>
          {t('management.action.save')}
        </Button>
      </div>
      {error ? (
        <p role='alert' className='text-sm text-destructive sm:col-span-2 lg:col-span-5'>
          {error}
        </p>
      ) : null}
      {success ? (
        <p role='status' className='text-sm text-emerald-700 sm:col-span-2 lg:col-span-5'>
          {t('liveCash.created')}
        </p>
      ) : null}
    </form>
  );
}
