import { useRef, useState } from 'react';
import { useStore } from '@tanstack/react-form';
import {
  empty,
  parseCheckoutExpenseAmount,
  payments,
  schema,
  type Draft
} from '../schemas/checkoutExpenseSchema';
import { useAppForm } from '@shared/lib/form';
import { formatCurrency } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { createExpenseCategory } from '@services/api/accounting/accountingApi';
import type { SaleExpense, SaleExpenseOptions, SaleOption } from '@services/api/sales/salesTypes';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import { Checkbox } from '@shared/components/ui/Checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { NativeSelect, NativeSelectOption } from '@shared/components/ui/NativeSelect';
import { Textarea } from '@shared/components/ui/Textarea';
import { TouchKeypad } from './CheckoutTouchKeys';

export function CheckoutExpensesDialog({
  options,
  expenses,
  onChange,
  onCategoryAdded,
  onClose
}: {
  options: SaleExpenseOptions;
  expenses: SaleExpense[];
  onChange: (rows: SaleExpense[]) => void;
  onCategoryAdded: (category: SaleOption) => void;
  onClose: () => void;
}) {
  const { t, locale } = useI18n();
  const [editing, setEditing] = useState<number | null>(null);
  const [newCategory, setNewCategory] = useState<string>();
  const [categoryBusy, setCategoryBusy] = useState(false);
  const [keypad, setKeypad] = useState<'amount' | 'customerAmount'>();
  const [error, setError] = useState('');
  const categoryRequest = useRef(false);

  const form = useAppForm({
    defaultValues: empty,
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => apply(value),
    onSubmitInvalid: () => setError(t('sales.expense.invalid'))
  });
  const draft = useStore(form.store, (state) => state.values);

  function reset() {
    form.reset(empty);
    setEditing(null);
    setKeypad(undefined);
    setError('');
  }

  function edit(index: number, expense: SaleExpense) {
    setEditing(index);
    setError('');
    form.reset({
      title: expense.title,
      category: String(expense.category),
      amount: String(expense.amount),
      customerAmount: String(expense.customer_amount ?? expense.amount),
      customerCharge: expense.customer_charge,
      receipt: expense.show_on_receipt,
      paid: expense.paid,
      payment: expense.payment_type,
      notes: expense.notes ?? ''
    });
  }

  function apply(draft: Draft) {
    const title = draft.title.trim();
    const value = parseCheckoutExpenseAmount(draft.amount);
    const customerAmount = draft.customerCharge
      ? parseCheckoutExpenseAmount(draft.customerAmount)
      : null;
    if (
      !title ||
      !options.categories.some(({ id }) => String(id) === draft.category) ||
      value === null ||
      (draft.customerCharge && customerAmount === null)
    ) {
      setError(t('sales.expense.invalid'));
      return;
    }
    if (editing === null && expenses.length >= 20) return;
    const expense: SaleExpense = {
      title,
      category: Number(draft.category),
      amount: value,
      customer_amount: customerAmount,
      customer_charge: draft.customerCharge,
      show_on_receipt: draft.receipt,
      paid: !draft.customerCharge && options.canPay && draft.paid,
      payment_type: draft.payment,
      notes: options.canNote ? draft.notes.trim() || undefined : undefined
    };
    onChange(
      editing === null
        ? [...expenses, expense]
        : expenses.map((row, index) => (index === editing ? expense : row))
    );
    reset();
  }

  async function addCategory() {
    const name = newCategory?.trim();
    if (!options.canCreateCategory || !name || categoryRequest.current) return;
    categoryRequest.current = true;
    setCategoryBusy(true);
    setError('');
    try {
      const category = await createExpenseCategory(name);
      if (!category.id) throw new Error(t('common.error'));
      onCategoryAdded({ id: category.id, name: category.name || name });
      form.setFieldValue('category', String(category.id));
      setNewCategory(undefined);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('common.error'));
    } finally {
      categoryRequest.current = false;
      setCategoryBusy(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !categoryBusy) onClose();
      }}
    >
      <DialogContent
        showCloseButton={!categoryBusy}
        className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl'
      >
        <DialogHeader className='border-b px-5 py-4 pr-12'>
          <DialogTitle>{t('sales.expense.title')}</DialogTitle>
          <DialogDescription>{t('sales.expense.description')}</DialogDescription>
        </DialogHeader>
        <form
          id='checkout-expense'
          onSubmit={(event) => {
            event.preventDefault();
            if (newCategory === undefined) void form.handleSubmit();
            else void addCategory();
          }}
          className='min-h-0 space-y-4 overflow-auto p-5'
        >
          {expenses.length > 0 && (
            <ul className='divide-y rounded-lg border'>
              {expenses.map((expense, index) => (
                <li key={index} className='flex items-center gap-2 p-2'>
                  <Button
                    type='button'
                    variant={editing === index ? 'secondary' : 'ghost'}
                    className='min-w-0 flex-1 justify-between'
                    disabled={categoryBusy}
                    onClick={() => edit(index, expense)}
                  >
                    <span className='truncate'>{expense.title}</span>
                    <span className='tabular-nums'>{formatCurrency(locale, expense.amount)}</span>
                  </Button>
                  <Button
                    type='button'
                    size='icon'
                    variant='outline'
                    aria-label={t('common.remove') + ' ' + expense.title}
                    disabled={categoryBusy}
                    onClick={() => {
                      onChange(expenses.filter((_, row) => row !== index));
                      reset();
                    }}
                  >
                    <Icons.trash />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <Field>
            <FieldLabel htmlFor='pos-expense-title'>{t('liveExpense.title')}</FieldLabel>
            <Input
              id='pos-expense-title'
              value={draft.title}
              onFocus={() => setKeypad(undefined)}
              onChange={(event) => form.setFieldValue('title', event.target.value)}
              required
              maxLength={200}
            />
          </Field>
          <div className='grid gap-3 sm:grid-cols-2'>
            <Field>
              <FieldLabel htmlFor='pos-expense-category'>{t('liveExpense.category')}</FieldLabel>
              <NativeSelect
                id='pos-expense-category'
                value={draft.category}
                onChange={(event) => {
                  if (event.target.value === '__new') {
                    setNewCategory('');
                    setError('');
                  } else form.setFieldValue('category', event.target.value);
                }}
              >
                <NativeSelectOption value=''>{t('common.select')}</NativeSelectOption>
                {options.categories.map((category) => (
                  <NativeSelectOption key={category.id} value={category.id}>
                    {category.name}
                  </NativeSelectOption>
                ))}
                {options.canCreateCategory && (
                  <NativeSelectOption value='__new'>
                    {t('sales.expense.newCategory')}
                  </NativeSelectOption>
                )}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor='pos-expense-amount'>{t('liveExpense.amount')}</FieldLabel>
              <Input
                id='pos-expense-amount'
                value={draft.amount}
                inputMode='decimal'
                onFocus={() => setKeypad('amount')}
                onChange={(event) => form.setFieldValue('amount', event.target.value)}
              />
            </Field>
          </div>
          {newCategory !== undefined && (
            <div className='flex flex-wrap items-end gap-2 rounded-lg border p-3'>
              <Field className='min-w-32 flex-1'>
                <FieldLabel htmlFor='pos-expense-category-name'>
                  {t('sales.expense.newCategory')}
                </FieldLabel>
                <Input
                  id='pos-expense-category-name'
                  value={newCategory}
                  maxLength={200}
                  disabled={categoryBusy}
                  onChange={(event) => setNewCategory(event.target.value)}
                />
              </Field>
              <Button
                type='button'
                variant='outline'
                disabled={categoryBusy}
                onClick={() => setNewCategory(undefined)}
              >
                {t('common.cancel')}
              </Button>
              <Button
                type='button'
                disabled={categoryBusy || !newCategory.trim()}
                onClick={() => void addCategory()}
              >
                {t(categoryBusy ? 'common.loading' : 'management.action.save')}
              </Button>
            </div>
          )}
          <div className='flex flex-wrap gap-x-5 gap-y-3 text-sm'>
            <label className='flex items-center gap-2'>
              <Checkbox
                checked={draft.customerCharge}
                onCheckedChange={(checked) => {
                  form.setFieldValue('customerCharge', checked);
                  if (checked) {
                    form.setFieldValue('receipt', true);
                    if (!draft.customerAmount) form.setFieldValue('customerAmount', draft.amount);
                  }
                }}
              />
              {t('sales.expense.chargeCustomer')}
            </label>
            <label className='flex items-center gap-2'>
              <Checkbox
                checked={draft.receipt}
                onCheckedChange={(value) => form.setFieldValue('receipt', value)}
              />
              {t('sales.expense.showReceipt')}
            </label>
            {options.canPay && !draft.customerCharge && (
              <label className='flex items-center gap-2'>
                <Checkbox
                  checked={draft.paid}
                  onCheckedChange={(value) => form.setFieldValue('paid', value)}
                />
                {t('sales.expense.paid')}
              </label>
            )}
          </div>
          {draft.customerCharge && (
            <Field>
              <FieldLabel htmlFor='pos-expense-customer-amount'>
                {t('sales.expense.customerAmount')}
              </FieldLabel>
              <Input
                id='pos-expense-customer-amount'
                inputMode='decimal'
                value={draft.customerAmount}
                onFocus={() => setKeypad('customerAmount')}
                onChange={(event) => form.setFieldValue('customerAmount', event.target.value)}
              />
            </Field>
          )}
          {keypad && (keypad === 'amount' || draft.customerCharge) && (
            <div className='space-y-2 rounded-lg border p-3'>
              <TouchKeypad
                key={keypad}
                value={draft[keypad]}
                onChange={(value) => form.setFieldValue(keypad, value)}
              />
              <Button type='button' variant='outline' onClick={() => setKeypad(undefined)}>
                {t('common.close')}
              </Button>
            </div>
          )}
          {options.canPay && draft.paid && !draft.customerCharge && (
            <Field>
              <FieldLabel htmlFor='pos-expense-method'>{t('liveExpense.payment')}</FieldLabel>
              <NativeSelect
                id='pos-expense-method'
                value={draft.payment}
                onChange={(event) =>
                  form.setFieldValue('payment', event.target.value as SaleExpense['payment_type'])
                }
              >
                {payments.map((method) => (
                  <NativeSelectOption key={method} value={method}>
                    {t(`liveExpense.${method}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          )}
          {options.canNote && (
            <Field>
              <FieldLabel htmlFor='pos-expense-note'>{t('liveExpense.notes')}</FieldLabel>
              <Textarea
                id='pos-expense-note'
                rows={2}
                value={draft.notes}
                maxLength={500}
                onFocus={() => setKeypad(undefined)}
                onChange={(event) => form.setFieldValue('notes', event.target.value)}
              />
            </Field>
          )}
          {error && (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          )}
        </form>
        <DialogFooter className='m-0 rounded-none px-5 py-3'>
          <Button variant='outline' disabled={categoryBusy} onClick={onClose}>
            {t('common.close')}
          </Button>
          <Button
            form='checkout-expense'
            type='submit'
            disabled={
              categoryBusy ||
              newCategory !== undefined ||
              (editing === null && expenses.length >= 20)
            }
          >
            {t(editing === null ? 'management.action.create' : 'management.action.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
