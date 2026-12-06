import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useStore } from '@tanstack/react-form';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { id, type PosRecord } from '@services/api/pos/posPayload';
import {
  collectInvoicePayment,
  getInvoicePaymentOptions,
  settleLiability,
  type FinancePayment,
  type InvoicePaymentOptions,
  type LiabilityPaymentTarget
} from '@services/api/accounting/accountingApi';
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
import { cashPaymentMethods, financePaymentSchema } from '../schemas/financePaymentSchema';

export type FinancePaymentKind = LiabilityPaymentTarget['type'] | 'receivable';
type Target = LiabilityPaymentTarget | { type: 'receivable'; id: number };

function paymentTarget(kind: FinancePaymentKind, row: PosRecord): Target | undefined {
  if (kind === 'receivable') {
    const invoiceId = id(row.payment_invoice_id);
    return invoiceId > 0 ? { type: kind, id: invoiceId } : undefined;
  }
  const partyId = id(kind === 'supplier_liability' ? row.supplier_id : row.expense_id);
  return row.can_settle === true && partyId > 0 ? { type: kind, id: partyId } : undefined;
}

export function canOpenFinancePayment(kind: FinancePaymentKind, row: PosRecord): boolean {
  return paymentTarget(kind, row) !== undefined;
}

export function FinancePaymentAction({
  kind,
  row,
  onSaved
}: {
  kind: FinancePaymentKind;
  row: PosRecord;
  onSaved: () => void;
}) {
  const target = paymentTarget(kind, row);
  if (!target) return null;
  const label = row.reference ?? row.supplier_name ?? row.title;
  const balance = kind === 'receivable' ? row.due_amount : row.balance;
  return (
    <FinancePaymentDialog
      target={target}
      description={typeof label === 'string' ? label : undefined}
      balance={typeof balance === 'number' ? balance : undefined}
      onSaved={onSaved}
    />
  );
}

function FinancePaymentDialog({
  target,
  description,
  balance,
  onSaved
}: {
  target: Target;
  description?: string;
  balance?: number;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [operationDate, setOperationDate] = useState('');
  const saving = useRef(false);
  const invoicePayment = target.type === 'receivable';
  const queryKey = ['invoice-payment-options', selectedBranch.id, target.id];
  const invoiceOptions = useQuery({
    queryKey,
    enabled: open && invoicePayment,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) => getInvoicePaymentOptions(target.id, signal)
  });
  const options: InvoicePaymentOptions | undefined = invoicePayment
    ? invoiceOptions.data
    : {
        payment_methods: [...cashPaymentMethods],
        date: operationDate,
        can_edit_date: true,
        can_edit_notes: true,
        can_edit_bank_info: false,
        due_amount: balance ?? null
      };
  const title = t(invoicePayment ? 'financePayment.collect' : 'financePayment.pay');

  function close() {
    if (!saving.current) setOpen(false);
  }

  function changeOpen(next: boolean) {
    if (!next) {
      close();
      return;
    }
    if (!invoicePayment) setOperationDate(new Date().toLocaleDateString('sv-SE'));
    setOpen(true);
  }

  async function submit(payment: FinancePayment, key: string) {
    if (saving.current) return;
    saving.current = true;
    try {
      if (target.type === 'receivable') {
        await collectInvoicePayment(target.id, payment, key);
        void queryClient.invalidateQueries({ queryKey, refetchType: 'none' });
      } else {
        await settleLiability(target, payment, key);
      }
      setOpen(false);
      toast.success(t('financePayment.saved'));
      onSaved();
    } finally {
      saving.current = false;
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger render={<Button size='sm' variant='outline' />}>{title}</DialogTrigger>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {invoicePayment && (invoiceOptions.isFetching || invoiceOptions.isError) ? (
          <div className='space-y-3 p-6'>
            {invoiceOptions.isError ? (
              <>
                <p role='alert' className='text-sm text-destructive'>
                  {invoiceOptions.error.message}
                </p>
                <Button variant='outline' onClick={() => void invoiceOptions.refetch()}>
                  {t('common.tryAgain')}
                </Button>
              </>
            ) : (
              <p role='status' className='text-sm text-muted-foreground'>
                {t('forms.toast.loading')}
              </p>
            )}
          </div>
        ) : options?.payment_methods.length ? (
          <FinancePaymentForm
            options={options}
            balance={options.due_amount ?? balance}
            limitToBalance={!invoicePayment}
            onClose={close}
            onSubmit={submit}
          />
        ) : (
          <p role='status' className='p-6 text-sm text-muted-foreground'>
            {t('financePayment.unavailable')}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

const methods = {
  cash: 'liveExpense.cash',
  bank: 'liveExpense.bank',
  online: 'liveExpense.online'
} as const;

function FinancePaymentForm({
  options,
  balance,
  limitToBalance,
  onClose,
  onSubmit
}: {
  options: InvoicePaymentOptions;
  balance?: number;
  limitToBalance: boolean;
  onClose: () => void;
  onSubmit: (payment: FinancePayment, key: string) => Promise<void>;
}) {
  const { t, locale } = useI18n();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const submission = useRef<{ payload: string; key: string } | null>(null);
  const form = useAppForm({
    defaultValues: {
      date: options.date,
      method: options.payment_methods[0],
      amount: balance == null ? '' : String(balance),
      notes: '',
      account: '',
      transaction: '',
      transactionDate: ''
    },
    validators: { onSubmit: financePaymentSchema },
    onSubmit: async ({ value }) => {
      if (pending) return;
      const amount = Number(value.amount.replace(',', '.'));
      if (limitToBalance && balance != null && amount > balance) {
        setError(t('financePayment.aboveBalance'));
        return;
      }
      const bankInfo =
        options.can_edit_bank_info && value.method !== 'cash'
          ? {
              ac_no: value.account.trim() || undefined,
              t_no: value.transaction.trim() || undefined,
              date: value.transactionDate || undefined
            }
          : undefined;
      const payment: FinancePayment = {
        amount,
        paymentType: value.method,
        date: options.can_edit_date ? value.date : undefined,
        notes: options.can_edit_notes ? value.notes.trim() || undefined : undefined,
        bankInfo: bankInfo && Object.values(bankInfo).some(Boolean) ? bankInfo : undefined
      };
      const fingerprint = JSON.stringify(payment);
      if (submission.current?.payload !== fingerprint) {
        submission.current = { payload: fingerprint, key: crypto.randomUUID() };
      }
      setPending(true);
      setError('');
      try {
        await onSubmit(payment, submission.current.key);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : t('common.error'));
      } finally {
        setPending(false);
      }
    }
  });
  const value = useStore(form.store, (state) => state.values);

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
        {balance != null && (
          <p className='rounded-md bg-muted p-3 text-sm sm:col-span-2'>
            {t('financePayment.balance')}{' '}
            <strong className='ms-1 tabular-nums'>
              {new Intl.NumberFormat(locale, { style: 'currency', currency: 'AZN' }).format(
                balance
              )}
            </strong>
          </p>
        )}
        <Field>
          <FieldLabel htmlFor='finance-payment-amount'>{t('liveExpense.amount')}</FieldLabel>
          <Input
            id='finance-payment-amount'
            inputMode='decimal'
            pattern='[0-9]+([.,][0-9]{1,2})?'
            required
            value={value.amount}
            onChange={(event) => form.setFieldValue('amount', event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor='finance-payment-method'>{t('liveExpense.payment')}</FieldLabel>
          <select
            id='finance-payment-method'
            className='h-9 rounded-md border bg-background px-3'
            value={value.method}
            onChange={(event) => {
              const method = options.payment_methods.find((item) => item === event.target.value);
              if (method) form.setFieldValue('method', method);
            }}
          >
            {options.payment_methods.map((method) => (
              <option key={method} value={method}>
                {t(methods[method])}
              </option>
            ))}
          </select>
        </Field>
        {options.can_edit_date && (
          <Field>
            <FieldLabel htmlFor='finance-payment-date'>{t('liveCash.date')}</FieldLabel>
            <Input
              id='finance-payment-date'
              type='date'
              required
              value={value.date}
              onChange={(event) => form.setFieldValue('date', event.target.value)}
            />
          </Field>
        )}
        {options.can_edit_notes && (
          <Field>
            <FieldLabel htmlFor='finance-payment-notes'>{t('liveExpense.notes')}</FieldLabel>
            <Input
              id='finance-payment-notes'
              maxLength={200}
              value={value.notes}
              onChange={(event) => form.setFieldValue('notes', event.target.value)}
            />
          </Field>
        )}
        {options.can_edit_bank_info && value.method !== 'cash' && (
          <>
            <Field>
              <FieldLabel htmlFor='finance-payment-account'>
                {t('financePayment.account')}
              </FieldLabel>
              <Input
                id='finance-payment-account'
                value={value.account}
                onChange={(event) => form.setFieldValue('account', event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor='finance-payment-transaction'>
                {t('financePayment.transaction')}
              </FieldLabel>
              <Input
                id='finance-payment-transaction'
                value={value.transaction}
                onChange={(event) => form.setFieldValue('transaction', event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor='finance-payment-transaction-date'>
                {t('financePayment.transactionDate')}
              </FieldLabel>
              <Input
                id='finance-payment-transaction-date'
                type='date'
                value={value.transactionDate}
                onChange={(event) => form.setFieldValue('transactionDate', event.target.value)}
              />
            </Field>
          </>
        )}
        {error && (
          <p role='alert' className='text-sm text-destructive sm:col-span-2'>
            {error}
          </p>
        )}
      </div>
      <DialogFooter className='m-0 px-6 py-4'>
        <Button type='button' variant='outline' onClick={onClose} disabled={pending}>
          {t('common.cancel')}
        </Button>
        <Button type='submit' disabled={pending}>
          {t('management.action.save')}
        </Button>
      </DialogFooter>
    </form>
  );
}
