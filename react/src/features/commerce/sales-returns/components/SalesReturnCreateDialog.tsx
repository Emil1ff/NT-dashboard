import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from '@tanstack/react-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { parseAsInteger, useQueryStates } from 'nuqs';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { useServerList } from '@shared/hooks/useServerList';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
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
import { Textarea } from '@shared/components/ui/Textarea';
import { Spinner } from '@shared/components/ui/Spinner';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { useAppForm } from '@shared/lib/form';
import {
  createSalesReturn,
  getReturnableSales,
  getSalesReturnForm,
  type ReturnableSale,
  type SalesReturnForm
} from '@services/api/salesReturn/salesReturnApi';
import { returnQuantityPattern, salesReturnFormSchema } from '../schemas/salesReturnFormSchema';
import { TouchKeypad } from '@features/commerce/sales/components/CheckoutTouchKeys';

const pickerQueryKeys = {
  page: 'returnInvoicePage',
  perPage: 'returnInvoicePerPage',
  sort: 'returnInvoiceSort',
  joinOperator: 'returnInvoiceJoin'
};
const pickerPagination = {
  returnInvoicePage: parseAsInteger.withDefault(1),
  returnInvoicePerPage: parseAsInteger.withDefault(10)
};

export function SalesReturnCreateTrigger() {
  const { t } = useI18n();
  return (
    <DialogTrigger render={<Button />}>
      <Icons.add data-icon='inline-start' />
      {t('management.action.create')}
    </DialogTrigger>
  );
}

export function SalesReturnCreateDialog({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [, setPagination] = useQueryStates(pickerPagination);
  const saving = useRef(false);

  function close() {
    setOpen(false);
    void setPagination(null);
  }

  function onSaved() {
    close();
    toast.success(t('returnFlow.saved'));
    void queryClient.invalidateQueries({ queryKey: ['sales-returns', selectedBranch.id] });
    void queryClient.invalidateQueries({
      predicate: ({ queryKey }) =>
        queryKey[0] === 'server-list' &&
        queryKey[4] === 'returnable-sales' &&
        queryKey[5] === selectedBranch.id
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setOpen(true);
        else if (!saving.current) close();
      }}
    >
      {children}
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-3xl [&>[data-slot=dialog-close]]:size-8'>
        <ReturnFlow
          open={open}
          branch={selectedBranch.id}
          resetPage={() => void setPagination({ returnInvoicePage: null })}
          onClose={close}
          onSaved={onSaved}
          onSaving={(value) => {
            saving.current = value;
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

// page-convention: interaction-form for searching invoices before creating a return.
function ReturnFlow({
  open,
  branch,
  resetPage,
  onClose,
  onSaved,
  onSaving
}: {
  open: boolean;
  branch: number;
  resetPage: () => void;
  onClose: () => void;
  onSaved: () => void;
  onSaving: (value: boolean) => void;
}) {
  const { t } = useI18n();
  const { can } = useAccess();
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ReturnableSale>();
  const title = useRef<HTMLDivElement>(null);
  const canSearch = can('sales_return_create_list.search');
  const invoiceSearch = canSearch ? search : '';
  const columns = returnableColumns(t, setSelected);
  const sales = useServerList(
    ['returnable-sales', branch, invoiceSearch],
    columns,
    (options) => getReturnableSales(options, invoiceSearch),
    (data) => data.total,
    { pageSize: 10, enabled: open && !selected, queryKeys: pickerQueryKeys }
  );

  useEffect(() => {
    if (selected) title.current?.focus();
  }, [selected]);

  return (
    <>
      <DialogHeader className='shrink-0 border-b px-6 py-5 pr-12'>
        <DialogTitle ref={title} tabIndex={-1} className='outline-none'>
          {t('returnFlow.create')}
        </DialogTitle>
        <DialogDescription>
          {selected ? selected.invoiceNumber || '#' + selected.id : t('returnFlow.selectInvoice')}
        </DialogDescription>
      </DialogHeader>
      {selected ? (
        <ReturnDetails
          key={selected.id}
          invoiceId={selected.id}
          branch={branch}
          onBack={() => {
            setSelected(undefined);
            title.current?.focus();
          }}
          onSaved={onSaved}
          onSaving={onSaving}
        />
      ) : (
        <div className='grid min-h-0 grid-rows-[minmax(0,1fr)_auto]'>
          <div className='flex h-[min(55dvh,28rem)] min-h-0 flex-col gap-4 overflow-auto px-6 py-5'>
            {canSearch && (
              <form
                className='flex flex-wrap gap-2'
                onSubmit={(event) => {
                  event.preventDefault();
                  setSearch(filter.trim());
                  resetPage();
                }}
              >
                <Input
                  className='min-w-28 flex-1'
                  aria-label={t('salesReturns.invoiceNumber')}
                  placeholder={t('salesReturns.invoiceNumber')}
                  inputMode='numeric'
                  pattern='[0-9]*'
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                />
                <Button type='submit' variant='outline'>
                  {t('returnFlow.search')}
                </Button>
              </form>
            )}
            <DataListTable<ReturnableSale>
              ariaLabel={t('returnFlow.selectInvoice')}
              fillRows
              loading={sales.loading}
              error={sales.error}
              onRetry={sales.refresh}
              showViewOptions={false}
              options={{
                data: sales.data?.items ?? [],
                columns,
                mode: 'server',
                shallow: true,
                clearOnDefault: true,
                queryKeys: pickerQueryKeys,
                pageCount: sales.pageCount,
                initialState: {
                  pagination: { pageIndex: 0, pageSize: 10 },
                  columnPinning: { start: [], end: ['actions'] }
                }
              }}
            />
          </div>
          <DialogFooter className='m-0 px-6 py-4'>
            <Button variant='outline' onClick={onClose}>
              {t('common.cancel')}
            </Button>
          </DialogFooter>
        </div>
      )}
    </>
  );
}

function ReturnDetails({
  invoiceId,
  branch,
  onBack,
  onSaved,
  onSaving
}: {
  invoiceId: number;
  branch: number;
  onBack: () => void;
  onSaved: () => void;
  onSaving: (value: boolean) => void;
}) {
  const { t } = useI18n();
  const data = useQuery({
    queryKey: ['sale-return-form', branch, invoiceId],
    queryFn: ({ signal }) => getSalesReturnForm(invoiceId, signal)
  });

  if (data.isSuccess) {
    return (
      <ReturnForm
        id={invoiceId}
        form={data.data}
        onBack={onBack}
        onSaved={onSaved}
        onSaving={onSaving}
      />
    );
  }

  return (
    <div className='grid min-h-0 grid-rows-[minmax(0,1fr)_auto]'>
      <div className='overflow-auto px-6 py-5'>
        {data.isPending ? (
          <div role='status' className='flex items-center gap-2 text-muted-foreground'>
            <Spinner />
            {t('forms.toast.loading')}
          </div>
        ) : (
          <div role='alert' className='flex flex-wrap items-center gap-3 text-destructive'>
            <span>{data.error.message}</span>
            <Button variant='outline' size='sm' onClick={() => void data.refetch()}>
              {t('common.tryAgain')}
            </Button>
          </div>
        )}
      </div>
      <DialogFooter className='m-0 px-6 py-4'>
        <Button variant='outline' onClick={onBack}>
          {t('returnFlow.changeInvoice')}
        </Button>
      </DialogFooter>
    </div>
  );
}

function ReturnForm({
  id,
  form,
  onBack,
  onSaved,
  onSaving
}: {
  id: number;
  form: SalesReturnForm;
  onBack: () => void;
  onSaved: () => void;
  onSaving: (value: boolean) => void;
}) {
  const { t, locale } = useI18n();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeItem, setActiveItem] = useState<number>();
  const saving = useRef(false);
  const lastAttempt = useRef<{ payload: string; key: string } | null>(null);
  const input = useAppForm({
    defaultValues: {
      quantities: {} as Record<string, string>,
      date: form.return_date,
      note: '',
      code: '',
      warehouse: form.warehouses?.some(({ id }) => id === form.warehouse_id)
        ? String(form.warehouse_id)
        : '',
      destination: '',
      card: ''
    },
    validators: { onSubmit: salesReturnFormSchema },
    onSubmit: () => submit()
  });
  const { quantities, date, note, code, warehouse, destination, card } = useStore(
    input.store,
    (state) => state.values
  );
  const items = form.returnable_items ?? [];
  const selected = items.flatMap((item) => {
    const value = quantities[item.invoice_item_id];
    if (!value || Number(value.replace(',', '.')) === 0) return [];
    return [{ item, value: value.replace(',', '.') }];
  });
  const valid =
    selected.length > 0 &&
    selected.every(
      ({ item, value }) =>
        returnQuantityPattern.test(value) &&
        Number(value) > 0 &&
        (item.available_quantity == null || Number(value) <= item.available_quantity)
    );
  const cardOptions =
    form.refund_cards?.filter(
      ({ type }) =>
        (destination === 'gift_card' && type === 'gift') ||
        (destination === 'customer_card' && type !== 'gift')
    ) ?? [];
  const showCode = form.options?.requires_code && form.options.code;
  const canSubmit =
    valid && Boolean(date) && (!form.options?.requires_code || (showCode && code.trim() !== ''));
  const partial = selected.every(({ item }) => item.return_price != null);
  const estimate =
    Math.round(
      selected.reduce(
        (total, { item, value }) =>
          total + Math.round(Number(value) * Number(item.return_price) * 10000) / 10000,
        0
      ) * 100
    ) / 100;
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'AZN' });

  async function submit() {
    if (saving.current || !canSubmit) return;
    saving.current = true;
    onSaving(true);
    setSubmitting(true);
    setError('');
    const payload = {
      invoice_id: id,
      total: 0,
      return_date: date,
      invoice_details_id: selected.map(({ item }) => item.invoice_item_id),
      product_id: selected.map(({ item }) => item.product_id),
      product_stock_id: selected.map(({ item }) => item.product_stock_id),
      product_info_id: selected.map(({ item }) => item.product_info_id),
      return_qty: selected.map(({ value }) => value),
      return_note: form.options?.note ? note : undefined,
      return_security_code: showCode ? code : undefined,
      warehouse_id: warehouse ? Number(warehouse) : undefined,
      refund_destination_type: destination || undefined,
      refund_destination_card_id: card ? Number(card) : undefined
    };
    const signature = JSON.stringify(payload);
    if (lastAttempt.current?.payload !== signature)
      lastAttempt.current = { payload: signature, key: crypto.randomUUID() };
    try {
      await createSalesReturn({ ...payload, request_key: lastAttempt.current.key });
      onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('common.error'));
    } finally {
      saving.current = false;
      onSaving(false);
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void input.handleSubmit();
      }}
      className='grid min-h-0 grid-rows-[minmax(0,1fr)_auto]'
    >
      <div className='space-y-4 overflow-auto p-5'>
        {!items.length && <p className='text-sm text-muted-foreground'>{t('returnFlow.empty')}</p>}
        {form.options?.requires_code && !showCode && (
          <p role='alert' className='text-destructive'>
            {t('common.noAccess')}
          </p>
        )}
        {items.map((item) => (
          <div
            key={item.invoice_item_id}
            className='grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_9rem]'
          >
            <div>
              <p className='font-medium'>
                {item.product_name ?? item.sku ?? `#${item.invoice_item_id}`}
              </p>
              {item.available_quantity != null && (
                <p className='text-sm text-muted-foreground'>
                  {t('returnFlow.available')} {item.available_quantity}
                </p>
              )}
              {item.return_price != null && (
                <p className='text-sm'>{currency.format(item.return_price)}</p>
              )}
            </div>
            <Field>
              <FieldLabel htmlFor={`return-${item.invoice_item_id}`}>
                {t('returnFlow.quantity')}
              </FieldLabel>
              <Input
                id={`return-${item.invoice_item_id}`}
                inputMode='decimal'
                className='h-11'
                onFocus={() => setActiveItem(item.invoice_item_id)}
                value={quantities[item.invoice_item_id] ?? ''}
                onChange={(event) =>
                  input.setFieldValue('quantities', (current) => ({
                    ...current,
                    [item.invoice_item_id]: event.target.value
                  }))
                }
              />
            </Field>
            {activeItem === item.invoice_item_id && (
              <div className='sm:col-span-2'>
                <TouchKeypad
                  value={(quantities[item.invoice_item_id] ?? '').replace(',', '.')}
                  decimals={4}
                  disabled={submitting}
                  onChange={(value) =>
                    input.setFieldValue('quantities', (current) => ({
                      ...current,
                      [item.invoice_item_id]: value
                    }))
                  }
                />
              </div>
            )}
          </div>
        ))}
        <div className='grid gap-3 sm:grid-cols-2'>
          {form.options?.date && (
            <Field>
              <FieldLabel htmlFor='return-date'>{t('salesReturns.date')}</FieldLabel>
              <Input
                id='return-date'
                type='date'
                required
                value={date}
                onChange={(event) => input.setFieldValue('date', event.target.value)}
              />
            </Field>
          )}
          {Boolean(form.warehouses?.length) && (
            <Field>
              <FieldLabel htmlFor='return-warehouse'>
                {t('salesReturns.returnWarehouse')}
              </FieldLabel>
              <select
                id='return-warehouse'
                className='h-10 rounded-md border bg-background px-2'
                value={warehouse}
                onChange={(event) => input.setFieldValue('warehouse', event.target.value)}
              >
                <option value=''>{t('returnFlow.default')}</option>
                {form.warehouses?.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {Boolean(form.refund_destinations?.length) && (
            <Field>
              <FieldLabel htmlFor='return-destination'>{t('returnFlow.refund')}</FieldLabel>
              <select
                id='return-destination'
                className='h-10 rounded-md border bg-background px-2'
                value={destination}
                onChange={(event) => {
                  input.setFieldValue('destination', event.target.value);
                  input.setFieldValue('card', '');
                }}
              >
                <option value=''>{t('returnFlow.default')}</option>
                {form.refund_destinations?.map((type) => (
                  <option key={type} value={type}>
                    {t(`returnFlow.destination.${type}`)}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {cardOptions.length > 0 && (
            <Field>
              <FieldLabel htmlFor='return-card'>{t('returnFlow.card')}</FieldLabel>
              <select
                id='return-card'
                className='h-10 rounded-md border bg-background px-2'
                value={card}
                onChange={(event) => input.setFieldValue('card', event.target.value)}
              >
                <option value=''>{t('returnFlow.default')}</option>
                {cardOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {showCode && (
            <Field>
              <FieldLabel htmlFor='return-code'>{t('returnFlow.code')}</FieldLabel>
              <Input
                id='return-code'
                type='password'
                autoComplete='off'
                required
                value={code}
                onChange={(event) => input.setFieldValue('code', event.target.value)}
              />
            </Field>
          )}
        </div>
        {form.options?.note && (
          <Field>
            <FieldLabel htmlFor='return-note'>{t('cashierShift.note')}</FieldLabel>
            <Textarea
              id='return-note'
              value={note}
              onChange={(event) => input.setFieldValue('note', event.target.value)}
            />
          </Field>
        )}
        {valid && partial && (
          <p className='text-sm tabular-nums'>
            {t('returnFlow.estimate')} {currency.format(estimate)}
          </p>
        )}
        {error && (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        )}
      </div>
      <DialogFooter className='m-0 px-6 py-4'>
        <Button type='button' variant='outline' disabled={submitting} onClick={onBack}>
          {t('returnFlow.changeInvoice')}
        </Button>
        <Button type='submit' disabled={!canSubmit || submitting}>
          {t('returnFlow.create')}
        </Button>
      </DialogFooter>
    </form>
  );
}

function returnableColumns(
  t: ReturnType<typeof useI18n>['t'],
  setSelected: (item: ReturnableSale) => void
): ColumnDef<DataTableFeatures, ReturnableSale>[] {
  return [
    {
      accessorKey: 'id',
      header: ({ column }) => <DataTableColumnHeader column={column} label='ID' />,
      enableHiding: false
    },
    {
      id: 'returnInvoiceNumber',
      accessorKey: 'invoiceNumber',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('salesReturns.invoiceNumber')} />
      ),
      cell: ({ row }) => row.original.invoiceNumber || '—'
    },
    {
      accessorKey: 'customer',
      header: t('salesReturns.customerName'),
      enableSorting: false,
      cell: ({ row }) => row.original.customer || '—'
    },
    {
      id: 'returnInvoiceDate',
      accessorKey: 'date',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('salesReturns.date')} />
      ),
      meta: { label: t('salesReturns.date'), variant: 'dateRange' },
      enableColumnFilter: true,
      cell: ({ row }) => row.original.date || '—'
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      cell: ({ row }) => (
        <Button variant='outline' size='sm' onClick={() => setSelected(row.original)}>
          {t('returnFlow.select')}
        </Button>
      )
    }
  ];
}
