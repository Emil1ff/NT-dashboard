'use client';

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import { createExpense, getExpenseCategories } from '@services/api/accounting/accountingApi';
import type { PosRecord } from '@services/api/pos/posPayload';
import { useAppForm } from '@shared/lib/form';
import {
  emptyExpenseCreator,
  expenseCreatorSchema,
  type ExpenseCreatorValues
} from '../schemas/expenseCreatorSchema';

export function ExpenseCreator({ onCreated }: { onCreated: () => void }) {
  const { t } = useI18n();
  const [categories, setCategories] = useState<PosRecord[]>([]);
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [paymentType, setPaymentType] = useState<ExpenseCreatorValues['paymentType']>('cash');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const submission = useRef<{ payload: string; key: string } | null>(null);
  const formApi = useAppForm({
    defaultValues: emptyExpenseCreator,
    validators: { onSubmit: expenseCreatorSchema },
    onSubmit: async ({ value }) => save(value)
  });

  useEffect(() => {
    let active = true;
    getExpenseCategories()
      .then((values) => {
        if (active) setCategories(values);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : String(reason));
      });
    return () => {
      active = false;
    };
  }, []);

  async function save(value: ExpenseCreatorValues) {
    setSaving(true);
    setSuccess(false);
    try {
      const payload = {
        category: Number(value.category),
        title: value.title,
        date: value.date,
        paymentType: value.paymentType,
        itemName: value.itemName,
        quantity: Number(value.quantity),
        amount: Number(value.amount),
        notes: value.notes
      };
      const fingerprint = JSON.stringify(payload);
      if (!submission.current || submission.current.payload !== fingerprint) {
        submission.current = { payload: fingerprint, key: crypto.randomUUID() };
      }
      await createExpense(payload, submission.current.key);
      submission.current = null;
      setCategory('');
      setTitle('');
      setDate('');
      setPaymentType('cash');
      setItemName('');
      setQuantity('1');
      setAmount('');
      setNotes('');
      formApi.reset();
      setSuccess(true);
      setError('');
      onCreated();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        formApi.handleSubmit();
      }}
      className='grid gap-3 rounded-md border p-4 sm:grid-cols-2 lg:grid-cols-4'
    >
      <label className='grid gap-1 text-sm'>
        <span>{t('liveExpense.category')}</span>
        <select
          required
          className='h-9 rounded-md border bg-background px-3'
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
            formApi.setFieldValue('category', event.target.value);
          }}
        >
          <option value=''>—</option>
          {categories.map((item) => (
            <option key={String(item.id)} value={String(item.id)}>
              {String(item.name ?? item.id)}
            </option>
          ))}
        </select>
      </label>
      <label className='grid gap-1 text-sm'>
        <span>{t('liveExpense.title')}</span>
        <Input
          required
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            formApi.setFieldValue('title', event.target.value);
          }}
        />
      </label>
      <label className='grid gap-1 text-sm'>
        <span>{t('liveExpense.date')}</span>
        <Input
          required
          type='date'
          value={date}
          onChange={(event) => {
            setDate(event.target.value);
            formApi.setFieldValue('date', event.target.value);
          }}
        />
      </label>
      <label className='grid gap-1 text-sm'>
        <span>{t('liveExpense.payment')}</span>
        <select
          className='h-9 rounded-md border bg-background px-3'
          value={paymentType}
          onChange={(event) => {
            const next = event.target.value as ExpenseCreatorValues['paymentType'];
            setPaymentType(next);
            formApi.setFieldValue('paymentType', next);
          }}
        >
          <option value='cash'>{t('liveExpense.cash')}</option>
          <option value='bank'>{t('liveExpense.bank')}</option>
          <option value='online'>{t('liveExpense.online')}</option>
        </select>
      </label>
      <label className='grid gap-1 text-sm'>
        <span>{t('liveExpense.item')}</span>
        <Input
          value={itemName}
          onChange={(event) => {
            setItemName(event.target.value);
            formApi.setFieldValue('itemName', event.target.value);
          }}
        />
      </label>
      <label className='grid gap-1 text-sm'>
        <span>{t('liveExpense.quantity')}</span>
        <Input
          required
          type='number'
          min='0'
          step='any'
          value={quantity}
          onChange={(event) => {
            setQuantity(event.target.value);
            formApi.setFieldValue('quantity', event.target.value);
          }}
        />
      </label>
      <label className='grid gap-1 text-sm'>
        <span>{t('liveExpense.amount')}</span>
        <Input
          required
          type='number'
          min='0.01'
          step='0.01'
          value={amount}
          onChange={(event) => {
            setAmount(event.target.value);
            formApi.setFieldValue('amount', event.target.value);
          }}
        />
      </label>
      <label className='grid gap-1 text-sm'>
        <span>{t('liveExpense.notes')}</span>
        <Input
          value={notes}
          onChange={(event) => {
            setNotes(event.target.value);
            formApi.setFieldValue('notes', event.target.value);
          }}
        />
      </label>
      <div className='flex items-end'>
        <Button type='submit' disabled={saving}>
          {t('management.action.save')}
        </Button>
      </div>
      {error ? (
        <p role='alert' className='text-sm text-destructive sm:col-span-2 lg:col-span-4'>
          {error}
        </p>
      ) : null}
      {success ? (
        <p role='status' className='text-sm text-emerald-700 sm:col-span-2 lg:col-span-4'>
          {t('liveExpense.created')}
        </p>
      ) : null}
    </form>
  );
}
