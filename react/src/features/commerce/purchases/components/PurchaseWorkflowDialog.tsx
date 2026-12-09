'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { useStore } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { Input } from '@shared/components/ui/Input';
import { useAppForm } from '@shared/lib/form';
import {
  getPurchaseMovementOptions,
  performPurchaseAction
} from '@services/api/purchase/purchaseApi';
import type {
  PurchaseDocumentAction,
  PurchaseMovementOptions,
  PurchaseRecord
} from '@services/api/purchase/purchaseTypes';
import {
  purchaseMovementSchema,
  type PurchaseMovementValues
} from '../schemas/purchaseMovementSchema';

export const purchaseActionLabels = {
  view: 'customer.actions.view',
  edit: 'documentEditor.edit',
  receive: 'purchase.flow.receive',
  return: 'purchase.flow.return',
  confirm: 'purchase.flow.confirm',
  cancel: 'purchase.flow.cancel',
  'cancel-missing': 'purchase.flow.cancelMissing'
} as const;

const methodLabels = {
  cash: 'liveExpense.cash',
  bank: 'liveExpense.bank',
  online: 'liveExpense.online'
} as const;

export function PurchaseWorkflowDialog({
  item,
  action,
  onClose,
  onChanged
}: {
  item: PurchaseRecord;
  action: PurchaseDocumentAction;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const [saving, setSaving] = useState(false);
  const movement = action === 'receive' || action === 'return' ? action : undefined;
  const options = useQuery({
    queryKey: ['purchase-movement-options', selectedBranch.id, item.id, movement],
    queryFn: ({ signal }) =>
      movement ? getPurchaseMovementOptions(item.id, movement, signal) : null,
    enabled: Boolean(movement),
    refetchOnWindowFocus: false,
    retry: false
  });

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogContent
        className='max-h-[90dvh] gap-0 overflow-hidden p-0 sm:max-w-3xl'
        showCloseButton={!saving}
      >
        <DialogHeader className='border-b px-5 py-4'>
          <DialogTitle>{t(purchaseActionLabels[action])}</DialogTitle>
          <DialogDescription>
            {t('purchase.details', { number: item.purchaseNumber || item.id })}
          </DialogDescription>
        </DialogHeader>
        {movement && options.isPending ? (
          <p className='px-5 py-4' role='status'>
            {t('common.loading')}
          </p>
        ) : options.error ? (
          <div className='space-y-3 px-5 py-4'>
            <p role='alert' className='text-destructive'>
              {options.error.message}
            </p>
            <Button onClick={() => void options.refetch()}>{t('branch.retry')}</Button>
          </div>
        ) : (
          <WorkflowForm
            action={action}
            itemId={item.id}
            options={options.data ?? null}
            saving={saving}
            setSaving={setSaving}
            onClose={onClose}
            onChanged={onChanged}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function localDate() {
  const today = new Date();
  return new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function movementPayload(
  action: PurchaseDocumentAction,
  options: PurchaseMovementOptions | null,
  values: PurchaseMovementValues
) {
  if (!options) return action === 'cancel' ? { date: values.date, note: values.note.trim() } : {};
  const lines = options.rows
    .map((row, index) => ({
      ...row,
      draft: values.lines[index],
      quantity: Number(values.lines[index].quantity),
      damaged: Number(values.lines[index].damaged),
      cancelled: Number(values.lines[index].cancelled),
      unitPrice: Number(values.lines[index].price)
    }))
    .filter((line) => line.quantity > 0 || line.damaged > 0 || line.cancelled > 0);
  if (!lines.length) return null;

  const all = {
    purchase_item_id: lines.map((line) => line.id)
  };
  const total = lines.reduce(
    (sum, line) =>
      sum + (line.quantity + (action === 'return' ? line.damaged : 0)) * line.unitPrice,
    0
  );
  if (action === 'return') {
    return {
      ...all,
      total,
      return_date: values.date,
      return_note: values.note.trim(),
      payment_type: values.payment,
      refund_mode: values.refund,
      product_id: lines.map((line) => line.product_id),
      product_stock_id: lines.map((line) => Number(line.draft.lotId)),
      stock_return_quantity: lines.map((line) => line.quantity),
      damaged_return_quantity: lines.map((line) => line.damaged),
      return_price: lines.map((line) => line.unitPrice)
    };
  }
  const editable = (field: string) => options.editable?.includes(field);
  return {
    ...all,
    date: values.date,
    receive_quantity: lines.map((line) => line.quantity),
    receive_price: lines.map((line) => line.unitPrice),
    ...(editable('batch') && { batch: lines.map((line) => line.draft.batch.trim() || null) }),
    ...(editable('expiry_date') && { expiry_date: lines.map((line) => line.draft.expiry || null) }),
    ...(editable('expiry_alert_days') && {
      expiry_alert_days: lines.map((line) => Number(line.draft.alert) || null)
    }),
    ...(options.legacy && {
      total,
      payment_type: values.payment,
      product_id: lines.map((line) => line.product_id),
      product_stock_id: lines.map((line) => line.stock_id ?? null),
      ...(editable('damage_now') && { damaged_quantity: lines.map((line) => line.damaged) }),
      ...(editable('cancel_now') && { cancel_quantity: lines.map((line) => line.cancelled) })
    })
  };
}

function WorkflowForm({
  action,
  itemId,
  options,
  saving,
  setSaving,
  onClose,
  onChanged
}: {
  action: PurchaseDocumentAction;
  itemId: number;
  options: PurchaseMovementOptions | null;
  saving: boolean;
  setSaving: (value: boolean) => void;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const uid = useId();
  const [error, setError] = useState('');
  const submission = useRef<{ body: string; key: string } | null>(null);
  const returning = action === 'return';
  const requiresNote = returning || action === 'cancel';
  const defaultValues: PurchaseMovementValues = {
    date: options?.date ?? localDate(),
    note: '',
    payment: options?.methods[0] ?? '',
    refund: 'cash_refund',
    lines:
      options?.rows.map((row) => ({
        lotId: String(row.lots?.[0]?.id ?? ''),
        quantity: '',
        damaged: '',
        cancelled: '',
        price: String(row.price),
        batch: '',
        expiry: '',
        alert: ''
      })) ?? []
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: purchaseMovementSchema },
    onSubmit: async ({ value }) => {
      if (saving) return;
      const payload = movementPayload(action, options, value);
      if (payload === null) {
        setError(t('purchase.flow.selectQuantity'));
        return;
      }
      if (requiresNote && !value.note.trim()) {
        setError(t('purchase.flow.noteRequired'));
        return;
      }
      const body = JSON.stringify(payload);
      if (submission.current?.body !== body)
        submission.current = { body, key: crypto.randomUUID() };
      setSaving(true);
      setError('');
      try {
        const response = await performPurchaseAction(
          itemId,
          action,
          payload,
          submission.current.key
        );
        toast.success(
          t(response.status === 'pending' ? 'purchase.flow.waiting' : 'purchase.flow.saved')
        );
        onChanged();
        onClose();
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : t('common.error'));
      } finally {
        setSaving(false);
      }
    }
  });
  const values = useStore(form.store, (state) => state.values);
  const editable = (field: string) => options?.editable?.includes(field);
  const hasMethods = Boolean(options?.methods.length);
  const submitLabel = action === 'receive' && options && !options.legacy && !options.can_complete
    ? 'purchase.flow.submitForApproval'
    : purchaseActionLabels[action];

  return (
    <form
      className='min-h-0'
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <fieldset
        disabled={saving}
        className='max-h-[65dvh] min-w-0 space-y-4 overflow-auto px-5 py-4'
      >
        {!options && !requiresNote && (
          <p className='text-sm'>
            {t(
              action === 'confirm' ? 'purchase.flow.confirmHint' : 'purchase.flow.cancelMissingHint'
            )}
          </p>
        )}
        {(options || requiresNote) && (
          <div className='grid gap-3 sm:grid-cols-3'>
            <Control name={uid + '-date'} label={t('purchase.field.date')}>
              <Input
                id={uid + '-date'}
                type='date'
                required
                min={options?.purchase_date}
                value={values.date}
                onChange={(event) => form.setFieldValue('date', event.target.value)}
              />
            </Control>
            {hasMethods && (
              <Control name={uid + '-payment'} label={t('liveExpense.payment')}>
                <select
                  id={uid + '-payment'}
                  className={selectClass}
                  value={values.payment}
                  onChange={(event) => form.setFieldValue('payment', event.target.value)}
                >
                  {options?.methods.map((method) => (
                    <option value={method} key={method}>
                      {t(methodLabels[method])}
                    </option>
                  ))}
                </select>
              </Control>
            )}
            {returning && (
              <Control name={uid + '-refund'} label={t('purchase.flow.refundMode')}>
                <select
                  id={uid + '-refund'}
                  className={selectClass}
                  value={values.refund}
                  onChange={(event) =>
                    form.setFieldValue(
                      'refund',
                      event.target.value === 'supplier_credit' ? 'supplier_credit' : 'cash_refund'
                    )
                  }
                >
                  <option value='cash_refund'>{t('purchase.flow.cashRefund')}</option>
                  <option value='supplier_credit'>{t('purchase.flow.supplierCredit')}</option>
                </select>
              </Control>
            )}
            {requiresNote && (
              <div className='sm:col-span-3'>
                <Control name={uid + '-note'} label={t('purchase.field.note')}>
                  <Input
                    id={uid + '-note'}
                    value={values.note}
                    required
                    onChange={(event) => form.setFieldValue('note', event.target.value)}
                  />
                </Control>
              </div>
            )}
          </div>
        )}
        {options?.rows.length === 0 && (
          <p className='text-sm text-muted-foreground'>{t('purchase.flow.noLines')}</p>
        )}
        {options?.rows.map((row, index) => {
          const draft = values.lines[index];
          const lot = row.lots?.find((option) => String(option.id) === draft.lotId);
          const field = uid + '-' + row.id;
          const set = (key: keyof typeof draft, value: string) =>
            form.setFieldValue(
              ('lines[' + index + '].' + key) as `lines[${number}].${keyof typeof draft}`,
              value
            );
          const active = Number(draft.quantity) > 0;
          return (
            <section key={row.id} className='space-y-3 rounded-lg border bg-muted/25 p-3'>
              <div className='flex flex-wrap items-baseline justify-between gap-2'>
                <h3 className='text-sm font-semibold'>{row.product ?? '#' + row.id}</h3>
                {row.remaining != null && (
                  <span className='text-xs text-muted-foreground'>
                    {t('purchase.flow.remaining', { count: row.remaining })}
                  </span>
                )}
              </div>
              {lot && row.lots && (
                <Control name={field + '-lot'} label={t('purchase.flow.lot')}>
                  <select
                    id={field + '-lot'}
                    className={selectClass}
                    value={draft.lotId}
                    onChange={(event) => {
                      const next = event.target.value;
                      form.setFieldValue(
                        'lines',
                        values.lines.map((line, lineIndex) =>
                          index === lineIndex
                            ? { ...line, lotId: next, quantity: '', damaged: '' }
                            : line
                        )
                      );
                    }}
                  >
                    {row.lots.map((stock) => (
                      <option key={stock.id} value={stock.id}>
                        {t('purchase.flow.lotOption', {
                          id: stock.id,
                          available: stock.available,
                          damaged: stock.damaged
                        })}
                      </option>
                    ))}
                  </select>
                </Control>
              )}
              <div className='grid gap-3 sm:grid-cols-3'>
                <NumberControl
                  id={field + '-quantity'}
                  label={t(
                    returning ? 'purchase.flow.returnQuantity' : 'purchase.flow.receiveQuantity'
                  )}
                  value={draft.quantity}
                  max={
                    lot?.available ??
                    (row.remaining == null
                      ? undefined
                      : Math.max(0, row.remaining - Number(draft.cancelled)))
                  }
                  onChange={(value) => set('quantity', value)}
                />
                {(returning || editable('damage_now')) && (
                  <NumberControl
                    id={field + '-damaged'}
                    label={t('purchase.flow.damaged')}
                    value={draft.damaged}
                    max={lot?.damaged ?? Number(draft.quantity)}
                    onChange={(value) => set('damaged', value)}
                  />
                )}
                {editable('cancel_now') && (
                  <NumberControl
                    id={field + '-cancelled'}
                    label={t('purchase.flow.cancelQuantity')}
                    value={draft.cancelled}
                    max={Math.max(0, (row.remaining ?? 0) - Number(draft.quantity))}
                    onChange={(value) => set('cancelled', value)}
                  />
                )}
                <NumberControl
                  id={field + '-price'}
                  label={t('purchase.field.purchasePrice')}
                  value={draft.price}
                  required={active || Number(draft.damaged) > 0}
                  onChange={(value) => set('price', value)}
                />
                {editable('batch') && (row.batch_required || draft.batch) && (
                  <Control name={field + '-batch'} label={t('purchase.flow.batch')}>
                    <Input
                      id={field + '-batch'}
                      required={active && row.batch_required}
                      value={draft.batch}
                      onChange={(event) => set('batch', event.target.value)}
                    />
                  </Control>
                )}
                {editable('expiry_date') && (row.batch_required || draft.expiry) && (
                  <Control name={field + '-expiry'} label={t('purchase.flow.expiry')}>
                    <Input
                      id={field + '-expiry'}
                      type='date'
                      required={active && row.batch_required}
                      value={draft.expiry}
                      onChange={(event) => set('expiry', event.target.value)}
                    />
                  </Control>
                )}
                {editable('expiry_alert_days') && row.batch_required && (
                  <NumberControl
                    id={field + '-alert'}
                    label={t('purchase.flow.alertDays')}
                    value={draft.alert}
                    min={3}
                    max={255}
                    step='1'
                    onChange={(value) => set('alert', value)}
                  />
                )}
              </div>
            </section>
          );
        })}
        {error && (
          <p className='text-sm text-destructive' role='alert'>
            {error}
          </p>
        )}
      </fieldset>
      <DialogFooter className='m-0 rounded-none border-t bg-background px-5 py-3'>
        <Button type='button' variant='outline' disabled={saving} onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button type='submit' disabled={saving || options?.rows.length === 0}>
          {t(saving ? 'common.loading' : submitLabel)}
        </Button>
      </DialogFooter>
    </form>
  );
}

const selectClass = 'h-9 w-full rounded-md border bg-background px-2 text-sm';

function Control({ name, label, children }: { name: string; label: string; children: ReactNode }) {
  return (
    <div className='space-y-1.5'>
      <label className='text-sm font-medium' htmlFor={name}>
        {label}
      </label>
      {children}
    </div>
  );
}

function NumberControl({
  id,
  label,
  value,
  min = 0,
  max,
  step = '0.0001',
  required,
  onChange
}: {
  id: string;
  label: string;
  value: string;
  min?: number;
  max?: number;
  step?: string;
  required?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Control name={id} label={label}>
      <Input
        id={id}
        type='number'
        inputMode='decimal'
        step={step}
        min={min}
        max={max}
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
      />
    </Control>
  );
}
