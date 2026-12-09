'use client';

import { useRef, useState } from 'react';
import { useStore } from '@tanstack/react-form';
import { useAppForm } from '@shared/lib/form';
import { warehouseTransferReceiptSchema } from '../schemas/warehouseTransferSchema';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
import { ApiRecordDetailDialog } from '@shared/components/ApiRecordDetailDialog';
import { getSaleDetail } from '@services/api/sales/salesApi';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import {
  getWarehouseTransfer,
  receiveWarehouseTransfer,
  runWarehouseTransferAction
} from '@services/api/warehouse/transfers/warehouseTransferApi';
import type {
  WarehouseTransferAction,
  WarehouseTransferDetail,
  WarehouseTransferLine
} from '@services/api/warehouse/transfers/warehouseTransferTypes';

const transitionActions = ['send', 'receive', 'confirm', 'cancel'] as const;
const toReceive = (line: WarehouseTransferLine) =>
  Math.max(0, Math.round((line.quantity - line.received - line.returned) * 10_000) / 10_000);

export function WarehouseTransferDetailDialog({
  branchId,
  transferId,
  onClose,
  onChanged
}: {
  branchId: number | null;
  transferId: number;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { locale, t } = useI18n();
  const { access, can } = useAccess();
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [action, setAction] = useState<WarehouseTransferAction>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const receipt = useRef<{ signature: string; key: string } | null>(null);
  const form = useAppForm({
    defaultValues: { quantities: {} as Record<number, string> },
    validators: { onSubmit: warehouseTransferReceiptSchema },
    onSubmitInvalid: () => setError(t('warehouse.transfer.invalidReceipt')),
    onSubmit: ({ value }) => submit(value.quantities)
  });
  const quantities = useStore(form.store, (state) => state.values.quantities);
  const detail = useQuery({
    queryKey: ['warehouse-transfer-detail', branchId, transferId],
    queryFn: ({ signal }) => getWarehouseTransfer(transferId, signal),
    retry: false
  });
  const transfer = detail.isError ? undefined : detail.data;
  const invoiceId = can('invoice_detail.view') ? transfer?.linkedInvoiceId : undefined;
  const invoice = useQuery({
    queryKey: ['warehouse-transfer-linked-invoice', branchId, invoiceId, access.permissions],
    queryFn: () => getSaleDetail(invoiceId!).then(({ delivery_actions: _actions, ...record }) => record),
    enabled: invoiceOpen && invoiceId !== undefined,
    retry: false
  });
  const quantityFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 4 });
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  function formatAt(value: string) {
    return value ? dateFormat.format(new Date(value)) : '';
  }

  function chooseAction(next?: WarehouseTransferAction) {
    setError('');
    if (next === 'receive' && transfer) {
      form.setFieldValue(
        'quantities',
        Object.fromEntries(transfer.items.map((line) => [line.id, String(toReceive(line))]))
      );
    } else {
      form.setFieldValue('quantities', {});
    }
    setAction(next);
  }

  async function submit(valuesById: Record<number, string>) {
    if (
      !transfer ||
      !action ||
      !transfer.abilities[action] ||
      inFlight.current ||
      detail.isFetching
    )
      return;

    let receiptQuantities: Record<number, string> | undefined;
    if (action === 'receive' && transfer.supportsPartialReceipt) {
      const values = transfer.items.map((line) => ({
        line,
        quantity: (valuesById[line.id] ?? '').trim().replace(',', '.')
      }));
      if (
        values.some(({ line, quantity }) => Number(quantity) > toReceive(line)) ||
        !values.some(({ quantity }) => Number(quantity) > 0)
      ) {
        setError(t('warehouse.transfer.invalidReceipt'));
        return;
      }
      receiptQuantities = Object.fromEntries(
        values.map(({ line, quantity }) => [line.id, quantity])
      );
    }

    setError('');
    inFlight.current = true;
    setBusy(true);
    try {
      if (action === 'receive') {
        const signature = JSON.stringify(receiptQuantities ?? null);
        if (receipt.current?.signature !== signature) {
          receipt.current = { signature, key: crypto.randomUUID() };
        }
        await receiveWarehouseTransfer(transferId, {
          operationKey: receipt.current.key,
          quantities: receiptQuantities
        });
        receipt.current = null;
      } else {
        await runWarehouseTransferAction(transferId, action);
      }
      toast.success(t('warehouse.transfer.actionSaved'));
      setAction(undefined);
      onChanged();
      await detail.refetch();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('common.error'));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !inFlight.current) onClose();
      }}
    >
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-4xl'>
        <DialogHeader className='border-b px-5 py-4 pr-12'>
          <DialogTitle>{t('warehouse.transfer.detail', { id: transferId })}</DialogTitle>
          <DialogDescription>{t('warehouse.transfer.detailDescription')}</DialogDescription>
        </DialogHeader>
        <form
          id='warehouse-transfer-detail'
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
          className='min-h-0 space-y-4 overflow-y-auto p-5'
        >
          {detail.isPending ? <p role='status'>{t('common.loading')}</p> : null}
          {detail.error ? (
            <div role='alert' className='space-y-2 text-destructive'>
              <p>{detail.error.message}</p>
              <Button type='button' variant='outline' onClick={() => void detail.refetch()}>
                {t('common.tryAgain')}
              </Button>
            </div>
          ) : null}
          {transfer ? (
            <>
              <dl className='grid grid-cols-2 gap-4 rounded-lg border p-4 sm:grid-cols-3'>
                <TransferFact
                  label={t('warehouse.transfer.source')}
                  value={transfer.sourceWarehouse}
                />
                <TransferFact
                  label={t('warehouse.transfer.destination')}
                  value={transfer.destinationWarehouse}
                />
                <TransferFact label={t('warehouse.transfer.date')} value={transfer.date} />
                <TransferFact
                  label={t('warehouse.transfer.createdBy')}
                  value={transfer.createdBy}
                />
                <TransferFact
                  label={t('warehouse.transfer.type')}
                  value={transfer.type && t(`warehouse.transfer.kind.${transfer.type}`)}
                />
                <div>
                  <dt className='mb-1 text-xs text-muted-foreground'>
                    {t('customer.field.status')}
                  </dt>
                  <dd>
                    {transfer.status ? (
                      <Badge variant='secondary'>
                        {t(`warehouse.transfer.status.${transfer.status}`)}
                      </Badge>
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
                {transfer.milestones.map((entry) => (
                  <TransferFact
                    key={entry.action}
                    label={t(`warehouse.transfer.status.${entry.action}`)}
                    value={[entry.by, formatAt(entry.at)].filter(Boolean).join(' · ')}
                  />
                ))}
                {transfer.notes ? (
                  <div className='col-span-full whitespace-pre-wrap break-words'>
                    <TransferFact label={t('purchase.field.note')} value={transfer.notes} />
                  </div>
                ) : null}
              </dl>
              <TransferLines
                transfer={transfer}
                format={quantityFormat}
                quantities={quantities}
                editReceipt={
                  action === 'receive' &&
                  transfer.supportsPartialReceipt &&
                  transfer.abilities.receive === true
                }
                busy={busy}
                onQuantity={(id, value) =>
                  form.setFieldValue('quantities', (current) => ({ ...current, [id]: value }))
                }
              />
              {action && transfer.abilities[action] ? (
                <p role='status' className='rounded-lg border bg-muted/30 p-3'>
                  {t(`warehouse.transfer.confirmation.${action}`)}
                </p>
              ) : null}
              {error ? (
                <p role='alert' className='text-destructive'>
                  {error}
                </p>
              ) : null}
              {transfer.history.length ? (
                <section className='rounded-lg border p-4'>
                  <h3 className='mb-2 font-medium'>{t('warehouse.transfer.history')}</h3>
                  <ol className='divide-y'>
                    {transfer.history.map((entry) => (
                      <li key={entry.id} className='space-y-1 py-2'>
                        <div className='flex flex-wrap justify-between gap-2'>
                          <span className='font-medium'>
                            {entry.status ? t(`warehouse.transfer.status.${entry.status}`) : '—'}
                          </span>
                          <span className='text-xs text-muted-foreground'>
                            {[entry.by, formatAt(entry.at)].filter(Boolean).join(' · ')}
                          </span>
                        </div>
                        {entry.note ? <p className='break-words text-sm'>{entry.note}</p> : null}
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}
            </>
          ) : null}
        </form>
        {invoiceOpen && invoiceId !== undefined && (
          <ApiRecordDetailDialog
            open
            onOpenChange={setInvoiceOpen}
            title={t('warehouse.transfer.linkedInvoice')}
            record={invoice.data}
            loading={invoice.isPending}
            error={invoice.error?.message}
          />
        )}
        <DialogFooter className='m-0 flex-wrap px-5 py-3'>
          {action && transfer?.abilities[action] ? (
            <>
              <Button
                type='button'
                variant='outline'
                disabled={busy}
                onClick={() => chooseAction()}
              >
                {t('common.cancel')}
              </Button>
              <Button
                type='submit'
                form='warehouse-transfer-detail'
                variant={action === 'cancel' ? 'destructive' : 'default'}
                disabled={busy || detail.isFetching}
              >
                {busy ? t('common.loading') : t(`warehouse.transfer.action.${action}`)}
              </Button>
            </>
          ) : (
            <>
              <Button type='button' variant='outline' disabled={busy} onClick={onClose}>
                {t('common.close')}
              </Button>
              {invoiceId !== undefined && (
                <Button type='button' variant='outline' disabled={busy} onClick={() => setInvoiceOpen(true)}>
                  {t('warehouse.transfer.linkedInvoice')}
                </Button>
              )}
              {transitionActions
                .filter((value) => transfer?.abilities[value])
                .map((value) => (
                  <Button
                    key={value}
                    type='button'
                    variant={value === 'cancel' ? 'destructive' : 'outline'}
                    disabled={busy || detail.isFetching}
                    onClick={() => chooseAction(value)}
                  >
                    {t(`warehouse.transfer.action.${value}`)}
                  </Button>
                ))}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TransferFact({ label, value }: { label: string; value?: string }) {
  return (
    <div className='min-w-0'>
      <dt className='mb-1 text-xs text-muted-foreground'>{label}</dt>
      <dd className='break-words font-medium'>{value || '—'}</dd>
    </div>
  );
}

function TransferLines({
  transfer,
  format,
  quantities,
  editReceipt,
  busy,
  onQuantity
}: {
  transfer: WarehouseTransferDetail;
  format: Intl.NumberFormat;
  quantities: Record<number, string>;
  editReceipt: boolean;
  busy: boolean;
  onQuantity: (id: number, value: string) => void;
}) {
  const { t } = useI18n();
  return (
    <section className='space-y-3' aria-labelledby='transfer-detail-items'>
      <h3 id='transfer-detail-items' className='font-medium'>
        {t('warehouse.transfer.items')}
      </h3>
      <div className='overflow-x-auto rounded-lg border'>
        <table className='w-full text-left text-sm'>
          <thead className='bg-muted/50 text-xs text-muted-foreground'>
            <tr>
              <th scope='col' className='p-3'>
                {t('warehouse.transfer.product')}
              </th>
              {(['quantity', 'received', 'returned', 'outstanding'] as const).map((key) => (
                <th scope='col' key={key} className='p-3 text-right'>
                  {t(`warehouse.transfer.item.${key}`)}
                </th>
              ))}
              {editReceipt ? (
                <th scope='col' className='min-w-28 p-3'>
                  {t('warehouse.transfer.item.receiveNow')}
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {transfer.items.map((line) => (
              <tr key={line.id} className='border-t tabular-nums'>
                <th scope='row' className='p-3 text-left font-medium'>
                  <div>{line.productName || '#' + line.productId}</div>
                  {line.stockLabel ? (
                    <div className='text-xs font-normal text-muted-foreground'>
                      {line.stockLabel}
                    </div>
                  ) : null}
                </th>
                {[line.quantity, line.received, line.returned, toReceive(line)].map(
                  (quantity, index) => (
                    <td key={index} className='p-3 text-right'>
                      {format.format(quantity)}
                    </td>
                  )
                )}
                {editReceipt ? (
                  <td className='p-2'>
                    <Input
                      value={quantities[line.id] ?? ''}
                      inputMode='decimal'
                      aria-label={t('warehouse.transfer.lineQuantity', {
                        name: line.productName || '#' + line.productId
                      })}
                      onChange={(event) => onQuantity(line.id, event.target.value)}
                      disabled={busy || !toReceive(line)}
                    />
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
        {!transfer.items.length ? (
          <p className='p-3 text-muted-foreground'>{t('common.noResults')}</p>
        ) : null}
      </div>
    </section>
  );
}
