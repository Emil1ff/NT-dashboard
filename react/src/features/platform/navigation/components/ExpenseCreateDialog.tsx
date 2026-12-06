'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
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
import { Input } from '@shared/components/ui/Input';
import { createExpense, getExpenseCreateOptions } from '@services/api/accounting/accountingApi';
import { useAppForm } from '@shared/lib/form';
import {
  emptyExpenseCreator,
  expenseCreatorSchema,
  type ExpenseCreatorValues
} from '../schemas/expenseCreatorSchema';

export function ExpenseCreateDialog({ onCreated }: { onCreated: () => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const saving = useRef(false);

  function close() {
    if (!saving.current) setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogTrigger render={<Button />}>
        <Icons.add data-icon='inline-start' />
        {t('management.action.create')}
      </DialogTrigger>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-2xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('navigation.Xərc Əlavə Et')}</DialogTitle>
          <DialogDescription className='sr-only'>{t('navigation.Xərclər')}</DialogDescription>
        </DialogHeader>
        <ExpenseForm
          onCancel={close}
          onSaving={(value) => {
            saving.current = value;
          }}
          onCreated={() => {
            setOpen(false);
            toast.success(t('liveExpense.created'));
            onCreated();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function ExpenseForm({
  onCancel,
  onCreated,
  onSaving
}: {
  onCancel: () => void;
  onCreated: () => void;
  onSaving: (value: boolean) => void;
}) {
  const { t } = useI18n();
  const [options, setOptions] = useState<Awaited<
    ReturnType<typeof getExpenseCreateOptions>
  > | null>(null);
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
  const submitting = useRef(false);
  const submission = useRef<{ payload: string; key: string } | null>(null);
  const formApi = useAppForm({
    defaultValues: emptyExpenseCreator,
    validators: { onSubmit: expenseCreatorSchema },
    onSubmit: async ({ value }) => save(value)
  });

  useEffect(() => {
    const controller = new AbortController();
    getExpenseCreateOptions(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setOptions(result);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : String(reason));
        }
      });
    return () => controller.abort();
  }, []);

  async function save(value: ExpenseCreatorValues) {
    if (submitting.current || !options || options.missing_fields.length > 0) return;
    submitting.current = true;
    onSaving(true);
    setSaving(true);
    setError('');
    try {
      const payload = {
        category: Number(value.category),
        title: value.title,
        date: value.date,
        paymentType: value.paymentType,
        itemName: value.itemName,
        quantity: Number(value.quantity),
        amount: Number(value.amount),
        notes: options.can_edit_notes ? value.notes : ''
      };
      const fingerprint = JSON.stringify(payload);
      if (!submission.current || submission.current.payload !== fingerprint) {
        submission.current = { payload: fingerprint, key: crypto.randomUUID() };
      }
      await createExpense(payload, submission.current.key);
      onCreated();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      submitting.current = false;
      onSaving(false);
      setSaving(false);
    }
  }

  if (!options || options.missing_fields.length > 0) {
    const failure = options
      ? t('liveExpense.missingFields', { fields: options.missing_fields.join(', ') })
      : error;
    return (
      <div className='grid min-h-0 grid-rows-[minmax(0,1fr)_auto]'>
        <div className='overflow-auto px-6 py-5'>
          {failure ? (
            <p role='alert' className='text-sm text-destructive'>
              {failure}
            </p>
          ) : (
            <p role='status' className='text-sm text-muted-foreground'>
              {t('forms.toast.loading')}
            </p>
          )}
        </div>
        <DialogFooter className='m-0 px-6 py-4'>
          <Button variant='outline' onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        </DialogFooter>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        formApi.handleSubmit();
      }}
      className='grid min-h-0 grid-rows-[minmax(0,1fr)_auto]'
    >
      <div className='grid gap-4 overflow-auto px-6 py-5 sm:grid-cols-2'>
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
            {options.categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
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
        {options.can_edit_notes && (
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
        )}
        {error ? (
          <p role='alert' className='text-sm text-destructive sm:col-span-2'>
            {error}
          </p>
        ) : null}
      </div>
      <DialogFooter className='m-0 px-6 py-4'>
        <Button type='button' variant='outline' onClick={onCancel} disabled={saving}>
          {t('common.cancel')}
        </Button>
        <Button type='submit' disabled={saving}>
          {t('management.action.save')}
        </Button>
      </DialogFooter>
    </form>
  );
}
