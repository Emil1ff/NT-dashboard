'use client';

import { useRef, useState } from 'react';
import { useStore } from '@tanstack/react-form';
import {
  expenseSchema,
  methods,
  type Line,
  type ExpenseFormValues
} from '../schemas/expenseCreatorSchema';
import { useAppForm } from '@shared/lib/form';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency } from '@core/i18n/i18n';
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
import { NativeSelect, NativeSelectOption } from '@shared/components/ui/NativeSelect';
import { Textarea } from '@shared/components/ui/Textarea';
import {
  getExpenseFormOptions,
  saveExpense,
  type ExpenseMutation,
  type ExpenseFormOptions
} from '@services/api/accounting/accountingApi';

const emptyLine = (key: string): Line => ({ key, name: '', quantity: '1', amount: '', note: '' });

export function ExpenseCreateDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const saving = useRef(false);
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!saving.current) setOpen(value);
      }}
    >
      <DialogTrigger render={<Button />}>
        <Icons.add data-icon='inline-start' />
        {t('management.action.create')}
      </DialogTrigger>
      {open && (
        <ExpenseContent
          onSaving={(value) => {
            saving.current = value;
          }}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            onCreated();
          }}
        />
      )}
    </Dialog>
  );
}

export function ExpenseEditDialog({
  id,
  onSaved,
  onClose
}: {
  id: number;
  onSaved: () => void;
  onClose: () => void;
}) {
  const saving = useRef(false);
  return (
    <Dialog
      open
      onOpenChange={(value) => {
        if (!value && !saving.current) onClose();
      }}
    >
      <ExpenseContent
        id={id}
        onSaving={(value) => {
          saving.current = value;
        }}
        onClose={onClose}
        onSaved={() => {
          onClose();
          onSaved();
        }}
      />
    </Dialog>
  );
}

function ExpenseContent({
  id,
  onSaving,
  onClose,
  onSaved
}: {
  id?: number;
  onSaving: (value: boolean) => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const query = useQuery({
    queryKey: ['expense-form', selectedBranch.id, id],
    queryFn: ({ signal }) => getExpenseFormOptions(id, signal),
    gcTime: 0,
    refetchOnWindowFocus: false,
    retry: false
  });
  const missing = query.data?.missing_fields ?? [];
  return (
    <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-3xl'>
      <DialogHeader className='border-b px-5 py-4 pr-12'>
        <DialogTitle>
          {id ? t('management.action.edit') : t('navigation.Xərc Əlavə Et')}
        </DialogTitle>
        <DialogDescription>{t('navigation.Xərclər')}</DialogDescription>
      </DialogHeader>
      {query.error || missing.length > 0 ? (
        <p className='p-5 text-sm text-destructive' role='alert'>
          {query.error?.message ?? t('liveExpense.missingFields', { fields: missing.join(', ') })}
        </p>
      ) : query.isPending || !query.data ? (
        <p className='p-5 text-sm text-muted-foreground' role='status'>
          {t('common.loading')}
        </p>
      ) : (
        <ExpenseForm
          options={query.data}
          id={id}
          onSaving={onSaving}
          onClose={onClose}
          onSaved={() => {
            toast.success(t(id ? 'liveExpense.updated' : 'liveExpense.created'));
            onSaved();
          }}
        />
      )}
    </DialogContent>
  );
}

function ExpenseForm({
  options,
  id,
  onSaving,
  onClose,
  onSaved
}: {
  options: ExpenseFormOptions;
  id?: number;
  onSaving: (value: boolean) => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t, locale } = useI18n();
  const record = options.record;
  const defaultValues: ExpenseFormValues = {
    date: record?.date?.slice(0, 10) ?? '',
    title: record?.title ?? '',
    category: String(record?.category_id ?? ''),
    payment: record?.payment_type ?? (id ? '' : 'cash'),
    notes: record?.notes ?? '',
    items: options.items?.map((item) => ({
      key: String(item.id),
      name: item.item_name ?? '',
      quantity: String(item.item_qty ?? ''),
      amount: String(item.amount ?? ''),
      note: item.note ?? ''
    })) ?? [emptyLine('first')]
  };
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submission = useRef<{ payload: string; key: string } | undefined>(undefined);
  const locked = options.financial_locked === true;
  const submitting = useRef(false);

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: expenseSchema },
    onSubmit: async ({ value }) => submit(value),
    onSubmitInvalid: () => setError(t('liveExpense.invalid'))
  });
  const { date, title, category, payment, notes, items } = useStore(
    form.store,
    (state) => state.values
  );

  function updateLine(key: string, values: Partial<Line>) {
    form.setFieldValue('items', (current) =>
      current.map((row) => (row.key === key ? { ...row, ...values } : row))
    );
  }

  async function submit({ date, title, category, payment, notes, items }: ExpenseFormValues) {
    if (submitting.current) return;
    const lines = items.map((line) => ({
      item_name: line.name.trim() || title.trim(),
      item_qty: Number(line.quantity),
      amount: Number(line.amount),
      note: options.can_edit_item_note ? line.note.trim() || undefined : undefined
    }));
    submitting.current = true;
    onSaving(true);
    setBusy(true);
    setError('');
    try {
      const payload: ExpenseMutation = {
        category: Number(category),
        title: title.trim(),
        date,
        paymentType: locked ? undefined : payment || undefined,
        items: lines,
        notes: options.can_edit_notes ? notes.trim() : undefined,
        files
      };
      const fingerprint = JSON.stringify(payload);
      if (submission.current?.payload !== fingerprint) {
        submission.current = { payload: fingerprint, key: crypto.randomUUID() };
      }
      await saveExpense(payload, submission.current.key, id);
      onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('common.error'));
    } finally {
      submitting.current = false;
      onSaving(false);
      setBusy(false);
    }
  }

  return (
    <form
      className='grid min-h-0 grid-rows-[minmax(0,1fr)_auto]'
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <div className='space-y-4 overflow-auto px-5 py-4'>
        {locked && (
          <p className='rounded-lg border bg-muted p-3 text-sm'>
            {t('liveExpense.financialLocked')}
          </p>
        )}
        <div className='grid gap-3 sm:grid-cols-2'>
          <Field>
            <FieldLabel htmlFor='expense-title'>{t('liveExpense.title')}</FieldLabel>
            <Input
              id='expense-title'
              value={title}
              required
              maxLength={200}
              disabled={busy}
              onChange={(event) => form.setFieldValue('title', event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor='expense-category'>{t('liveExpense.category')}</FieldLabel>
            <NativeSelect
              className='w-full'
              id='expense-category'
              value={category}
              required
              disabled={busy}
              onChange={(event) => form.setFieldValue('category', event.target.value)}
            >
              <NativeSelectOption value=''>{t('common.select')}</NativeSelectOption>
              {options.categories.map((item) => (
                <NativeSelectOption key={item.id} value={item.id}>
                  {item.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor='expense-date'>{t('liveExpense.date')}</FieldLabel>
            <Input
              id='expense-date'
              type='date'
              value={date}
              required
              disabled={busy || (locked && Boolean(date))}
              onChange={(event) => form.setFieldValue('date', event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor='expense-payment'>{t('liveExpense.payment')}</FieldLabel>
            <NativeSelect
              className='w-full'
              id='expense-payment'
              value={payment}
              disabled={busy || locked}
              onChange={(event) =>
                form.setFieldValue('payment', event.target.value as typeof payment)
              }
            >
              <NativeSelectOption value=''>{t('common.select')}</NativeSelectOption>
              {methods.map((method) => (
                <NativeSelectOption key={method} value={method}>
                  {t(`liveExpense.${method}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <fieldset className='space-y-3'>
          <legend className='mb-2 text-sm font-medium'>{t('liveExpense.item')}</legend>
          {items.map((line) => (
            <div
              key={line.key}
              className='grid items-end gap-3 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_6rem_7rem_auto]'
            >
              <Field>
                <FieldLabel htmlFor={'item-name-' + line.key}>{t('liveExpense.item')}</FieldLabel>
                <Input
                  id={'item-name-' + line.key}
                  value={line.name}
                  disabled={busy}
                  onChange={(event) => updateLine(line.key, { name: event.target.value })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={'item-qty-' + line.key}>
                  {t('liveExpense.quantity')}
                </FieldLabel>
                <Input
                  id={'item-qty-' + line.key}
                  type='number'
                  min='0'
                  step='any'
                  required
                  value={line.quantity}
                  disabled={busy}
                  onChange={(event) => updateLine(line.key, { quantity: event.target.value })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={'item-amount-' + line.key}>
                  {t('liveExpense.amount')}
                </FieldLabel>
                <Input
                  id={'item-amount-' + line.key}
                  type='number'
                  min='0'
                  step='any'
                  required
                  value={line.amount}
                  disabled={busy || locked}
                  onChange={(event) => updateLine(line.key, { amount: event.target.value })}
                />
              </Field>
              {!locked && (
                <Button
                  type='button'
                  size='icon'
                  variant='outline'
                  aria-label={t('common.remove')}
                  disabled={busy || items.length <= 1}
                  onClick={() =>
                    form.setFieldValue('items', (current) =>
                      current.filter(({ key }) => key !== line.key)
                    )
                  }
                >
                  <Icons.trash />
                </Button>
              )}
              {options.can_edit_item_note && (
                <Field className='sm:col-span-full'>
                  <FieldLabel htmlFor={'item-note-' + line.key}>
                    {t('liveExpense.notes')}
                  </FieldLabel>
                  <Input
                    id={'item-note-' + line.key}
                    value={line.note}
                    disabled={busy}
                    onChange={(event) => updateLine(line.key, { note: event.target.value })}
                  />
                </Field>
              )}
            </div>
          ))}
          <div className='flex items-center justify-between gap-2'>
            {!locked && (
              <Button
                type='button'
                variant='outline'
                disabled={busy}
                onClick={() => {
                  const line = emptyLine(crypto.randomUUID());
                  form.setFieldValue('items', (current) => [...current, line]);
                }}
              >
                <Icons.add data-icon='inline-start' />
                {t('liveExpense.addLine')}
              </Button>
            )}
            <span className='ml-auto text-sm font-medium'>
              {t('reportSuite.metric.total')} ?{' '}
              {formatCurrency(
                locale,
                items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
              )}
            </span>
          </div>
        </fieldset>
        {options.can_edit_notes && (
          <Field>
            <FieldLabel htmlFor='expense-notes'>{t('liveExpense.notes')}</FieldLabel>
            <Textarea
              id='expense-notes'
              value={notes}
              maxLength={500}
              disabled={busy}
              onChange={(event) => form.setFieldValue('notes', event.target.value)}
            />
          </Field>
        )}
        {options.can_add_files && (
          <Field>
            <FieldLabel htmlFor='expense-files'>{t('liveExpense.files')}</FieldLabel>
            <Input
              id='expense-files'
              type='file'
              multiple
              disabled={busy}
              onChange={(event) => {
                setFiles(Array.from(event.target.files ?? []));
                submission.current = undefined;
              }}
            />
          </Field>
        )}
        {error && (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        )}
      </div>
      <DialogFooter className='m-0 px-5 py-3'>
        <Button type='button' variant='outline' disabled={busy} onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button type='submit' disabled={busy}>
          {t(busy ? 'common.loading' : 'management.action.save')}
        </Button>
      </DialogFooter>
    </form>
  );
}
