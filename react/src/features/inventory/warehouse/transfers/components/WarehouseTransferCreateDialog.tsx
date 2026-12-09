'use client';

import { useRef, useState } from 'react';
import { useStore } from '@tanstack/react-form';
import { useAppForm } from '@shared/lib/form';
import {
  warehouseTransferSchema,
  type WarehouseTransferDraft
} from '../schemas/warehouseTransferSchema';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { Icons } from '@shared/components/Icons';
import { LookupCombobox } from '@shared/components/forms/LookupCombobox';
import { useDebounce } from '@shared/hooks/useDebounce';
import { Button } from '@shared/components/ui/Button';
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
import { Textarea } from '@shared/components/ui/Textarea';
import {
  createWarehouseTransfer,
  getTransferStocks,
  getTransferWarehouses
} from '@services/api/warehouse/transfers/warehouseTransferApi';
import {
  warehouseTransferKinds,
  type TransferStock,
  type WarehouseTransfer,
  type WarehouseTransferKind
} from '@services/api/warehouse/transfers/warehouseTransferTypes';

function today() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function WarehouseTransferCreateDialog({
  branchId,
  onClose,
  onCreated
}: {
  branchId: number | null;
  onClose: () => void;
  onCreated: (transfer: WarehouseTransfer) => void;
}) {
  const { locale, t } = useI18n();
  const formatQuantity = new Intl.NumberFormat(locale, { maximumFractionDigits: 4 });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const submission = useRef<{ signature: string; key: string } | null>(null);
  const defaultValues: WarehouseTransferDraft = {
    type: 'direct',
    date: today(),
    notes: '',
    source: '',
    destination: '',
    items: []
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: warehouseTransferSchema },
    onSubmitInvalid: () => setError(t('warehouse.transfer.invalidQuantity')),
    onSubmit: ({ value }) => submit(value)
  });
  const { type, date, notes, source, destination, items } = useStore(
    form.store,
    (state) => state.values
  );
  const searchTerm = useDebounce(search.trim(), 250);
  const warehouses = useQuery({
    queryKey: ['warehouse-transfer-warehouses', branchId],
    queryFn: ({ signal }) => getTransferWarehouses(signal),
    retry: false
  });
  const warehouseOptions = warehouses.data ?? [];
  const sources = warehouseOptions.filter(
    (warehouse) => type === 'request' || warehouse.directSource
  );
  const destinations = warehouseOptions.filter(
    (warehouse) =>
      String(warehouse.id) !== source && (type === 'request' || warehouse.directDestination)
  );
  const sourceAllowed = sources.some((warehouse) => String(warehouse.id) === source);
  const destinationAllowed = destinations.some((warehouse) => String(warehouse.id) === destination);
  const stocks = useQuery({
    queryKey: ['warehouse-transfer-stocks', branchId, type, source, searchTerm, page],
    queryFn: ({ signal }) => getTransferStocks(type, source, searchTerm, page, signal),
    enabled: sourceAllowed && search.trim() === searchTerm,
    retry: false
  });
  const loadingStocks = search.trim() !== searchTerm || stocks.isPending;

  function selectSource(value: string) {
    form.setFieldValue('source', value);
    form.setFieldValue('items', []);
    setSearch('');
    setPage(1);
    setError('');
    if (value === destination) form.setFieldValue('destination', '');
  }

  function changeType(next: WarehouseTransferKind) {
    form.setFieldValue('type', next);
    selectSource('');
    form.setFieldValue('destination', '');
  }

  function addStock(stock: TransferStock) {
    form.setFieldValue('items', (current) =>
      current.some((item) => item.stock.id === stock.id)
        ? current
        : [...current, { stock, quantity: String(Math.min(1, stock.availableQuantity)) }]
    );
  }

  async function submit(value: WarehouseTransferDraft) {
    if (inFlight.current || !sourceAllowed || !destinationAllowed) return;
    const input = {
      type: value.type,
      date: value.date,
      notes: value.notes.trim(),
      sourceId: Number(value.source),
      destinationId: Number(value.destination),
      items: value.items.map((item) => ({
        ...item,
        quantity: item.quantity.trim().replace(',', '.')
      }))
    };
    const signature = JSON.stringify(input);
    if (submission.current?.signature !== signature) {
      submission.current = { signature, key: crypto.randomUUID() };
    }

    inFlight.current = true;
    setSaving(true);
    setError('');
    try {
      const transfer = await createWarehouseTransfer(input, submission.current.key);
      toast.success(t('warehouse.transfer.created'));
      onCreated(transfer);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('common.error'));
    } finally {
      inFlight.current = false;
      setSaving(false);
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
          <DialogTitle>{t('warehouse.transfer.create')}</DialogTitle>
          <DialogDescription>{t('warehouse.transfer.createDescription')}</DialogDescription>
        </DialogHeader>
        <form
          id='warehouse-transfer-create'
          className='min-h-0 overflow-y-auto p-5'
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <fieldset disabled={saving} className='space-y-5'>
            <div className='grid gap-4 sm:grid-cols-2'>
              <Field>
                <FieldLabel id='transfer-type-label'>{t('warehouse.transfer.type')}</FieldLabel>
                <div
                  aria-labelledby='transfer-type-label'
                  role='group'
                  className='flex flex-wrap gap-2'
                >
                  {warehouseTransferKinds.map((value) => (
                    <Button
                      key={value}
                      type='button'
                      aria-pressed={type === value}
                      variant={type === value ? 'default' : 'outline'}
                      onClick={() => changeType(value)}
                    >
                      {t(`warehouse.transfer.kind.${value}`)}
                    </Button>
                  ))}
                </div>
              </Field>
              <Field>
                <FieldLabel htmlFor='transfer-date'>{t('warehouse.transfer.date')}</FieldLabel>
                <Input
                  id='transfer-date'
                  type='date'
                  value={date}
                  onChange={(event) => form.setFieldValue('date', event.target.value)}
                  required
                />
              </Field>
              {warehouses.isPending ? <p role='status'>{t('common.loading')}</p> : null}
              {warehouses.error ? (
                <div role='alert' className='space-y-2 text-destructive sm:col-span-2'>
                  <p>{warehouses.error.message}</p>
                  <Button type='button' variant='outline' onClick={() => void warehouses.refetch()}>
                    {t('common.tryAgain')}
                  </Button>
                </div>
              ) : null}
              {warehouses.isSuccess ? (
                <>
                  <Field>
                    <FieldLabel htmlFor='transfer-source'>
                      {t('warehouse.transfer.source')}
                    </FieldLabel>
                    <LookupCombobox
                      id='transfer-source'
                      value={source}
                      onValueChange={selectSource}
                      options={sources.map((warehouse) => ({
                        value: String(warehouse.id),
                        label: warehouse.name
                      }))}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor='transfer-destination'>
                      {t('warehouse.transfer.destination')}
                    </FieldLabel>
                    <LookupCombobox
                      id='transfer-destination'
                      value={destination}
                      onValueChange={(value) => form.setFieldValue('destination', value)}
                      options={destinations.map((warehouse) => ({
                        value: String(warehouse.id),
                        label: warehouse.name
                      }))}
                    />
                  </Field>
                </>
              ) : null}
            </div>
            <div className='grid gap-4 md:grid-cols-2'>
              <section
                aria-labelledby='transfer-stocks-heading'
                className='min-w-0 space-y-3 rounded-lg border p-3'
              >
                <h3 id='transfer-stocks-heading' className='font-medium'>
                  {t('warehouse.transfer.availableStock')}
                </h3>
                {sourceAllowed ? (
                  <>
                    <Input
                      type='search'
                      aria-label={t('warehouse.transfer.stockSearch')}
                      placeholder={t('warehouse.transfer.stockSearch')}
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        setPage(1);
                      }}
                    />
                    {loadingStocks ? (
                      <p role='status' className='text-muted-foreground'>
                        {t('common.loading')}
                      </p>
                    ) : null}
                    {stocks.error ? (
                      <div role='alert' className='space-y-2 text-destructive'>
                        <p>{stocks.error.message}</p>
                        <Button
                          type='button'
                          variant='outline'
                          onClick={() => void stocks.refetch()}
                        >
                          {t('common.tryAgain')}
                        </Button>
                      </div>
                    ) : null}
                    {!loadingStocks && stocks.isSuccess ? (
                      <>
                        <ul className='max-h-52 space-y-1 overflow-y-auto'>
                          {stocks.data.items.map((stock) => (
                            <li key={stock.id}>
                              <Button
                                type='button'
                                variant='ghost'
                                className='h-auto w-full justify-between gap-3 whitespace-normal py-2 text-left'
                                disabled={items.some((item) => item.stock.id === stock.id)}
                                onClick={() => addStock(stock)}
                              >
                                <span className='min-w-0'>
                                  <span className='block'>{stock.productName}</span>
                                  <span className='block break-words text-xs text-muted-foreground'>
                                    {stock.label}
                                  </span>
                                </span>
                                <span className='shrink-0 tabular-nums'>
                                  {formatQuantity.format(stock.availableQuantity)}
                                </span>
                              </Button>
                            </li>
                          ))}
                        </ul>
                        {!stocks.data.items.length ? (
                          <p className='text-muted-foreground'>{t('common.noResults')}</p>
                        ) : null}
                        {stocks.data.lastPage > 1 ? (
                          <div className='flex items-center justify-between'>
                            <Button
                              type='button'
                              variant='outline'
                              size='sm'
                              disabled={page === 1 || stocks.isFetching}
                              onClick={() => setPage(page - 1)}
                            >
                              {t('warehouse.transfer.previousPage')}
                            </Button>
                            <span className='tabular-nums'>
                              {page} / {stocks.data.lastPage}
                            </span>
                            <Button
                              type='button'
                              variant='outline'
                              size='sm'
                              disabled={page >= stocks.data.lastPage || stocks.isFetching}
                              onClick={() => setPage(page + 1)}
                            >
                              {t('warehouse.transfer.nextPage')}
                            </Button>
                          </div>
                        ) : null}
                      </>
                    ) : null}
                  </>
                ) : (
                  <p className='text-muted-foreground'>{t('warehouse.transfer.selectSource')}</p>
                )}
              </section>
              <section
                aria-labelledby='transfer-lines-heading'
                className='min-w-0 space-y-3 rounded-lg border p-3'
              >
                <h3 id='transfer-lines-heading' className='font-medium'>
                  {t('warehouse.transfer.items')}
                </h3>
                {items.length === 0 ? (
                  <p className='text-muted-foreground'>{t('warehouse.transfer.selectStock')}</p>
                ) : null}
                {items.map(({ stock, quantity }) => (
                  <div
                    key={stock.id}
                    className='grid grid-cols-[1fr_5.5rem_auto] items-center gap-2 border-t pt-2'
                  >
                    <div className='min-w-0'>
                      <p className='text-sm font-medium'>{stock.productName}</p>
                      <p className='break-words text-xs text-muted-foreground'>{stock.label}</p>
                    </div>
                    <Input
                      inputMode='decimal'
                      aria-label={t('warehouse.transfer.lineQuantity', { name: stock.productName })}
                      value={quantity}
                      onChange={(event) =>
                        form.setFieldValue('items', (current) =>
                          current.map((item) =>
                            item.stock.id === stock.id
                              ? { ...item, quantity: event.target.value }
                              : item
                          )
                        )
                      }
                      required
                    />
                    <Button
                      type='button'
                      size='icon-sm'
                      variant='outline'
                      aria-label={t('warehouse.transfer.removeLine', { name: stock.productName })}
                      onClick={() =>
                        form.setFieldValue('items', (current) =>
                          current.filter((item) => item.stock.id !== stock.id)
                        )
                      }
                    >
                      <Icons.trash />
                    </Button>
                  </div>
                ))}
              </section>
            </div>
            <Field>
              <FieldLabel htmlFor='transfer-notes'>{t('purchase.field.note')}</FieldLabel>
              <Textarea
                id='transfer-notes'
                rows={2}
                value={notes}
                onChange={(event) => form.setFieldValue('notes', event.target.value)}
              />
            </Field>
            {error ? (
              <p role='alert' className='text-destructive'>
                {error}
              </p>
            ) : null}
          </fieldset>
        </form>
        <DialogFooter className='m-0 px-5 py-3'>
          <Button variant='outline' disabled={saving} onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            type='submit'
            form='warehouse-transfer-create'
            disabled={saving || !sourceAllowed || !destinationAllowed || !items.length}
          >
            {saving ? t('common.loading') : t('warehouse.transfer.create')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
