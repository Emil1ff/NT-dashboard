'use client';

import { useMemo, useRef, useState } from 'react';
import { useStore } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { formatCurrency } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
import { locationPage } from '@services/api/pos/posLocations';
import { loadWarehousePage } from '@services/api/warehouse/warehouseApi';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { FieldGroup, FieldLegend, FieldSet } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow
} from '@shared/components/ui/Table';
import { useAppForm } from '@shared/lib/form';
import { getPurchaseProducts, getPurchaseSuppliers } from '@services/api/purchase/purchaseApi';
import type {
  PurchaseInput,
  PurchaseOptions,
  PurchaseProductLine,
  PurchaseSupplierOption
} from '@services/api/purchase/purchaseTypes';
import { createPurchaseSchema, type PurchaseFormValues } from '../schemas/purchaseSchema';

const defaultValues: PurchaseFormValues = {
  supplierId: '',
  warehouse: '',
  date: new Date().toISOString().slice(0, 10),
  company: '',
  addressLine1: '',
  addressLine2: '',
  country: '',
  region: '',
  city: '',
  postalCode: '',
  shortAddress: '',
  note: '',
  purchaseType: 'full',
  purchaseFlow: 'order',
  paidAmount: '0',
  paymentMethod: 'cash'
};

const locationLoaders = {
  country: locationPage('countries', 'text'),
  region: locationPage('states', 'text'),
  city: locationPage('cities', 'text')
};

export function PurchaseFormDialog({
  open,
  onOpenChange,
  onSave,
  options,
  optionsLoading,
  optionsError,
  onRetryOptions
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: PurchaseInput, submissionKey: string) => Promise<void>;
  options: PurchaseOptions | null;
  optionsLoading: boolean;
  optionsError: string;
  onRetryOptions: () => void;
}) {
  const { locale, t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const [selection, setSelection] = useState('');
  const [catalogText, setCatalogText] = useState('');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogPage, setCatalogPage] = useState(1);
  const [lines, setLines] = useState<PurchaseProductLine[]>([]);
  const [saving, setSaving] = useState(false);
  const submission = useRef<{ fingerprint: string; key: string } | null>(null);
  const { can } = useAccess();
  const canSearchSuppliers = can('suppliers.fields.search.view');
  const [supplierTerm, setSupplierTerm] = useState('');
  const [supplierQuery, setSupplierQuery] = useState({ search: '', page: 1, descending: false });
  const [selectedSupplier, setSelectedSupplier] = useState<PurchaseSupplierOption>();
  const supplierSearch = canSearchSuppliers ? supplierQuery.search : '';
  const isInitialPage =
    supplierSearch === '' && supplierQuery.page === 1 && !supplierQuery.descending;
  const suppliers = useQuery({
    queryKey: [
      'purchase-suppliers',
      selectedBranch.id,
      supplierSearch,
      supplierQuery.page,
      supplierQuery.descending
    ],
    queryFn: ({ signal }) =>
      getPurchaseSuppliers({
        signal,
        page: supplierQuery.page,
        query: {
          list_sort: JSON.stringify([{ id: 'firstName', desc: supplierQuery.descending }]),
          list_filters: supplierSearch
            ? JSON.stringify(
                ['firstName', 'lastName'].map((id) => ({
                  id,
                  operator: 'iLike',
                  value: supplierSearch
                }))
              )
            : undefined,
          list_join: supplierSearch ? 'or' : undefined
        }
      }),
    enabled: open && Boolean(options) && !isInitialPage,
    retry: false
  });
  const currentSuppliers = isInitialPage
    ? (options?.suppliers ?? [])
    : (suppliers.data?.items ?? []);
  const supplierOptions =
    selectedSupplier && !currentSuppliers.some((item) => item.value === selectedSupplier.value)
      ? [selectedSupplier, ...currentSuppliers]
      : currentSuppliers;
  const supplierLastPage = isInitialPage
    ? (options?.supplierLastPage ?? 1)
    : (suppliers.data?.lastPage ?? 1);
  const optionsReady = Boolean(options?.suppliers.length);
  const products = useQuery({
    queryKey: ['purchase-product-options', selectedBranch.id, catalogSearch, catalogPage],
    queryFn: ({ signal }) => getPurchaseProducts(catalogSearch, catalogPage, signal),
    enabled: open && optionsReady,
    retry: false
  });
  const total = useMemo(
    () => lines.reduce((sum, line) => sum + line.orderQuantity * line.purchasePrice, 0),
    [lines]
  );

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createPurchaseSchema(t) },
    onSubmit: async ({ value }) => {
      if (saving) return;
      if (lines.length === 0) {
        toast.error(t('purchase.validation.productRequired'));
        return;
      }
      const supplier = supplierOptions.find((item) => item.value === value.supplierId);
      if (!supplier || !options) return;
      const workflow = options.workflow;
      const paidAmount = Number(value.paidAmount.replace(',', '.'));
      if (
        workflow.payment_mode &&
        value.purchaseType === 'partial' &&
        (!Number.isFinite(paidAmount) || paidAmount < 0 || paidAmount > total)
      ) {
        toast.error(t('purchase.flow.invalidAdvance'));
        return;
      }
      const payload: PurchaseInput = {
        ...value,
        company: value.company || supplier.company,
        supplierName: supplier.label,
        purchaseFlow: workflow.direct ? value.purchaseFlow : 'order',
        purchaseType: workflow.payment_mode ? value.purchaseType : undefined,
        paidAmount:
          workflow.paid_amount && value.purchaseType === 'partial' ? paidAmount : undefined,
        paymentMethod: workflow.paid_amount ? value.paymentMethod : undefined,
        products: lines
      };
      const fingerprint = JSON.stringify(payload);
      if (submission.current?.fingerprint !== fingerprint) {
        submission.current = { fingerprint, key: crypto.randomUUID() };
      }

      setSaving(true);
      try {
        await onSave(payload, submission.current.key);
      } catch (reason) {
        toast.error(reason instanceof Error ? reason.message : t('common.error'));
      } finally {
        setSaving(false);
      }
    }
  });
  const formValues = useStore(form.store, (state) => state.values);

  function addProduct() {
    const product = products.data?.items.find((item) => item.selectionKey === selection);
    if (!product) return;
    if (lines.some((line) => line.selectionKey === product.selectionKey)) {
      toast.info(t('purchase.form.productExists'));
      return;
    }
    setLines((current) => [
      ...current,
      {
        productId: product.id,
        selectionKey: product.selectionKey,
        variantId: product.variantId,
        infoId: product.infoId,
        sku: product.sku,
        name: product.name,
        orderQuantity: 1,
        packageCount: product.packageCount,
        purchasePrice: product.purchasePrice,
        salePrice: product.salePrice,
        note: '',
        batchRequired: product.batchRequired,
        batch: '',
        expiry: ''
      }
    ]);
    setSelection('');
  }

  function findProducts() {
    setCatalogSearch(catalogText.trim());
    setCatalogPage(1);
    setSelection('');
  }

  function updateLine(
    id: string,
    field: keyof Pick<
      PurchaseProductLine,
      'orderQuantity' | 'purchasePrice' | 'salePrice' | 'note' | 'batch' | 'expiry'
    >,
    value: string
  ) {
    setLines((current) =>
      current.map((line) =>
        line.selectionKey === id
          ? {
              ...line,
              [field]:
                field === 'note' || field === 'batch' || field === 'expiry'
                  ? value
                  : field === 'salePrice' && !value
                    ? undefined
                    : Math.max(field === 'orderQuantity' ? 0.0001 : 0, Number(value))
            }
          : line
      )
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <DialogContent className='grid h-[calc(100dvh-2rem)] max-h-[56rem] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-6xl [&>[data-slot=dialog-close]]:size-8'>
        <DialogHeader className='shrink-0 border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('purchase.form.title')}</DialogTitle>
          <DialogDescription>{t('purchase.form.description')}</DialogDescription>
        </DialogHeader>

        <ScrollArea className='min-h-0 flex-1 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:w-3 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:bg-muted/80 [&_[data-slot=scroll-area-thumb]]:bg-muted-foreground/55'>
          <form
            id='purchase-form'
            className='px-6 py-5'
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void form.handleSubmit();
            }}
          >
            <FieldGroup className='gap-7'>
              {optionsLoading ? (
                <p role='status' className='text-sm text-muted-foreground'>
                  {t('forms.toast.loading')}
                </p>
              ) : optionsError ? (
                <div
                  role='alert'
                  className='flex flex-wrap items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive'
                >
                  <span>{optionsError || t('forms.toast.loadFailed')}</span>
                  <Button type='button' size='sm' variant='outline' onClick={onRetryOptions}>
                    {t('customer.toolbar.refresh')}
                  </Button>
                </div>
              ) : !optionsReady ? (
                <p role='status' className='rounded-lg border p-3 text-sm text-muted-foreground'>
                  {t('table.empty.noData.title')}
                </p>
              ) : null}
              <FieldSet className='motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300'>
                <FieldLegend>{t('purchase.form.section.supplier')}</FieldLegend>
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
                  <div className='space-y-2'>
                    {canSearchSuppliers && (
                      <div className='flex gap-1'>
                        <Input
                          value={supplierTerm}
                          maxLength={120}
                          aria-label={t('purchase.placeholder.supplier')}
                          placeholder={t('purchase.placeholder.supplier')}
                          onChange={(event) => setSupplierTerm(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key !== 'Enter') return;
                            event.preventDefault();
                            setSupplierQuery({
                              ...supplierQuery,
                              page: 1,
                              search: supplierTerm.trim()
                            });
                          }}
                        />
                        <Button
                          type='button'
                          variant='outline'
                          size='icon'
                          aria-label={t('common.search')}
                          onClick={() =>
                            setSupplierQuery({
                              ...supplierQuery,
                              page: 1,
                              search: supplierTerm.trim()
                            })
                          }
                        >
                          <Icons.search />
                        </Button>
                      </div>
                    )}
                    <form.AppField
                      name='supplierId'
                      children={(field) => (
                        <field.SelectField
                          label={t('purchase.field.supplier')}
                          required
                          options={supplierOptions}
                          onValueChange={(value) =>
                            setSelectedSupplier(
                              supplierOptions.find((item) => item.value === value)
                            )
                          }
                          placeholder={
                            suppliers.isFetching
                              ? t('common.loading')
                              : t('purchase.placeholder.supplier')
                          }
                        />
                      )}
                    />
                    {options && (
                      <div className='flex flex-wrap items-center gap-1'>
                        <Button
                          type='button'
                          variant='outline'
                          size='icon-sm'
                          aria-label={t(supplierQuery.descending ? 'table.asc' : 'table.desc')}
                          onClick={() =>
                            setSupplierQuery({
                              ...supplierQuery,
                              page: 1,
                              descending: !supplierQuery.descending
                            })
                          }
                        >
                          <Icons.chevronsUpDown />
                        </Button>
                        {(supplierLastPage > 1 || supplierQuery.page > 1) && (
                          <>
                            <Button
                              type='button'
                              variant='outline'
                              size='icon-sm'
                              aria-label={t('table.previousPage')}
                              disabled={suppliers.isFetching || supplierQuery.page <= 1}
                              onClick={() =>
                                setSupplierQuery({ ...supplierQuery, page: supplierQuery.page - 1 })
                              }
                            >
                              <Icons.chevronLeft />
                            </Button>
                            <span className='px-2 text-sm'>{supplierQuery.page}</span>
                            <Button
                              type='button'
                              variant='outline'
                              size='icon-sm'
                              aria-label={t('table.nextPage')}
                              disabled={
                                suppliers.isFetching || supplierQuery.page >= supplierLastPage
                              }
                              onClick={() =>
                                setSupplierQuery({ ...supplierQuery, page: supplierQuery.page + 1 })
                              }
                            >
                              <Icons.chevronRight />
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                    {suppliers.error && (
                      <p role='alert' className='text-sm text-destructive'>
                        {suppliers.error.message}
                      </p>
                    )}
                  </div>
                  <form.AppField
                    name='warehouse'
                    children={(field) => (
                      <field.ComboboxField
                        label={t('purchase.field.warehouse')}
                        required
                        loadPage={loadWarehousePage}
                        lookupKey={['purchase-options', selectedBranch.id, 'warehouses']}
                        placeholder={t('purchase.placeholder.warehouse')}
                      />
                    )}
                  />
                  <form.AppField
                    name='date'
                    children={(field) => (
                      <field.TextField label={t('purchase.field.date')} required type='date' />
                    )}
                  />
                  <form.AppField
                    name='company'
                    children={(field) => <field.TextField label={t('customer.field.company')} />}
                  />
                  <form.AppField
                    name='addressLine1'
                    children={(field) => (
                      <field.TextField label={t('customer.field.addressLine1')} />
                    )}
                  />
                  <form.AppField
                    name='addressLine2'
                    children={(field) => (
                      <field.TextField label={t('customer.field.addressLine2')} />
                    )}
                  />
                  <form.AppField
                    name='country'
                    children={(field) => (
                      <field.ComboboxField
                        label={t('customer.field.country')}
                        loadPage={locationLoaders.country}
                        lookupKey={['purchase-options', selectedBranch.id, 'countries']}
                        clearable
                        placeholder={t('customer.placeholder.select')}
                      />
                    )}
                  />
                  <form.AppField
                    name='region'
                    children={(field) => (
                      <field.ComboboxField
                        label={t('customer.field.region')}
                        loadPage={locationLoaders.region}
                        lookupKey={['purchase-options', selectedBranch.id, 'states']}
                        clearable
                        placeholder={t('customer.placeholder.select')}
                      />
                    )}
                  />
                  <form.AppField
                    name='city'
                    children={(field) => (
                      <field.ComboboxField
                        label={t('customer.field.city')}
                        loadPage={locationLoaders.city}
                        lookupKey={['purchase-options', selectedBranch.id, 'cities']}
                        clearable
                        placeholder={t('customer.placeholder.select')}
                      />
                    )}
                  />
                  <form.AppField
                    name='postalCode'
                    children={(field) => <field.TextField label={t('customer.field.postalCode')} />}
                  />
                  <div className='md:col-span-2 xl:col-span-3'>
                    <form.AppField
                      name='shortAddress'
                      children={(field) => (
                        <field.TextareaField
                          label={t('customer.field.shortAddress')}
                          rows={2}
                          maxLength={500}
                          showCount
                        />
                      )}
                    />
                  </div>
                  <div className='md:col-span-2 xl:col-span-3'>
                    <form.AppField
                      name='note'
                      children={(field) => (
                        <field.TextareaField
                          label={t('purchase.field.note')}
                          rows={2}
                          maxLength={500}
                          showCount
                        />
                      )}
                    />
                  </div>
                  {options?.workflow.direct && (
                    <form.AppField
                      name='purchaseFlow'
                      children={(field) => (
                        <field.RadioGroupField
                          label={t('purchase.flow.kind')}
                          options={[
                            { value: 'order', label: t('purchase.flow.order') },
                            { value: 'direct', label: t('purchase.flow.direct') }
                          ]}
                        />
                      )}
                    />
                  )}
                  {options?.workflow.payment_mode && options.workflow.paid_amount && (
                    <form.AppField
                      name='purchaseType'
                      children={(field) => (
                        <field.RadioGroupField
                          label={t('purchase.field.type')}
                          options={[
                            { value: 'full', label: t('purchase.type.full') },
                            { value: 'partial', label: t('purchase.type.partial') }
                          ]}
                        />
                      )}
                    />
                  )}
                  {options?.workflow.paid_amount && (
                    <form.AppField
                      name='paymentMethod'
                      children={(field) => (
                        <field.RadioGroupField
                          label={t('liveExpense.payment')}
                          options={[
                            { value: 'cash', label: t('liveExpense.cash') },
                            { value: 'bank', label: t('liveExpense.bank') },
                            { value: 'online', label: t('liveExpense.online') }
                          ]}
                        />
                      )}
                    />
                  )}
                  {options?.workflow.paid_amount && formValues.purchaseType === 'partial' && (
                    <div className='space-y-1.5'>
                      <label className='text-sm font-medium' htmlFor='purchase-advance'>
                        {t('purchase.flow.advance')}
                      </label>
                      <Input
                        id='purchase-advance'
                        type='number'
                        inputMode='decimal'
                        min='0'
                        max={total}
                        step='0.01'
                        value={formValues.paidAmount}
                        onChange={(event) => form.setFieldValue('paidAmount', event.target.value)}
                      />
                    </div>
                  )}
                </div>
              </FieldSet>

              <FieldSet className='motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:delay-75 motion-safe:duration-300'>
                <FieldLegend>{t('purchase.form.section.products')}</FieldLegend>
                <div className='flex flex-wrap items-center gap-2'>
                  <Input
                    className='min-w-48 flex-1'
                    aria-label={t('purchase.form.productSearch')}
                    placeholder={t('purchase.form.productSearch')}
                    value={catalogText}
                    maxLength={100}
                    onChange={(event) => setCatalogText(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        findProducts();
                      }
                    }}
                  />
                  <Button
                    type='button'
                    variant='outline'
                    disabled={!optionsReady}
                    onClick={findProducts}
                  >
                    {t('returnFlow.search')}
                  </Button>
                  <Button
                    type='button'
                    variant='outline'
                    aria-label={t('purchase.flow.previousPage')}
                    disabled={catalogPage <= 1 || products.isFetching}
                    onClick={() => {
                      setCatalogPage(catalogPage - 1);
                      setSelection('');
                    }}
                  >
                    ←
                  </Button>
                  <Button
                    type='button'
                    variant='outline'
                    aria-label={t('purchase.flow.nextPage')}
                    disabled={!products.data?.nextPage || products.isFetching}
                    onClick={() => {
                      setCatalogPage(catalogPage + 1);
                      setSelection('');
                    }}
                  >
                    →
                  </Button>
                </div>
                {products.error && (
                  <div className='flex items-center gap-2' role='alert'>
                    <p className='text-sm text-destructive'>{products.error.message}</p>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      onClick={() => void products.refetch()}
                    >
                      {t('branch.retry')}
                    </Button>
                  </div>
                )}
                <div className='flex flex-col gap-2 sm:flex-row'>
                  <Select
                    value={selection}
                    disabled={!optionsReady || !products.data?.items.length || products.isFetching}
                    onValueChange={(value) => setSelection(value ?? '')}
                  >
                    <SelectTrigger className='w-full' aria-label={t('purchase.form.productSearch')}>
                      <SelectValue
                        placeholder={t(
                          products.isFetching ? 'common.loading' : 'purchase.form.productSearch'
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent align='start' alignItemWithTrigger={false}>
                      <SelectGroup>
                        {products.data?.items.map((product) => (
                          <SelectItem key={product.selectionKey} value={product.selectionKey}>
                            {product.name}
                            {product.sku && ' · ' + product.sku}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <Button
                    type='button'
                    variant='outline'
                    onClick={addProduct}
                    disabled={!selection}
                  >
                    <Icons.add data-icon='inline-start' />
                    {t('purchase.form.addProduct')}
                  </Button>
                </div>

                <div className='overflow-hidden rounded-xl border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className='min-w-44'>{t('purchase.field.product')}</TableHead>
                        <TableHead>{t('purchase.field.quantity')}</TableHead>
                        <TableHead>{t('purchase.field.packageCount')}</TableHead>
                        <TableHead>{t('purchase.field.purchasePrice')}</TableHead>
                        <TableHead>{t('purchase.field.salePrice')}</TableHead>
                        <TableHead className='min-w-40'>{t('purchase.field.note')}</TableHead>
                        <TableHead className='w-12 text-right'>
                          {t('product.action.actions')}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lines.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className='h-24 text-center text-muted-foreground'>
                            {t('purchase.form.noProducts')}
                          </TableCell>
                        </TableRow>
                      ) : (
                        lines.map((line) => (
                          <TableRow key={line.selectionKey}>
                            <TableCell>
                              <p className='font-medium whitespace-normal'>{line.name}</p>
                              <p className='text-xs text-muted-foreground'>{line.sku}</p>
                              {formValues.purchaseFlow === 'direct' && line.batchRequired && (
                                <div className='mt-2 grid gap-2'>
                                  <Input
                                    aria-label={t('purchase.flow.batch') + ' ' + line.name}
                                    placeholder={t('purchase.flow.batch')}
                                    required
                                    value={line.batch}
                                    onChange={(event) =>
                                      updateLine(line.selectionKey, 'batch', event.target.value)
                                    }
                                  />
                                  <Input
                                    aria-label={t('purchase.flow.expiry') + ' ' + line.name}
                                    type='date'
                                    required
                                    value={line.expiry}
                                    onChange={(event) =>
                                      updateLine(line.selectionKey, 'expiry', event.target.value)
                                    }
                                  />
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              <Input
                                className='w-24'
                                type='number'
                                min={0.0001}
                                step={0.0001}
                                value={line.orderQuantity}
                                onChange={(event) =>
                                  updateLine(line.selectionKey, 'orderQuantity', event.target.value)
                                }
                                aria-label={t('purchase.field.quantity')}
                              />
                            </TableCell>
                            <TableCell>
                              <span className='tabular-nums'>{line.packageCount ?? '—'}</span>
                            </TableCell>
                            <TableCell>
                              <Input
                                className='w-28'
                                type='number'
                                min={0}
                                step={0.01}
                                value={line.purchasePrice}
                                onChange={(event) =>
                                  updateLine(line.selectionKey, 'purchasePrice', event.target.value)
                                }
                                aria-label={t('purchase.field.purchasePrice')}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                className='w-28'
                                type='number'
                                min={0}
                                step={0.01}
                                value={line.salePrice ?? ''}
                                onChange={(event) =>
                                  updateLine(line.selectionKey, 'salePrice', event.target.value)
                                }
                                aria-label={t('purchase.field.salePrice')}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                value={line.note}
                                onChange={(event) =>
                                  updateLine(line.selectionKey, 'note', event.target.value)
                                }
                                aria-label={t('purchase.field.note')}
                              />
                            </TableCell>
                            <TableCell className='text-right'>
                              <Button
                                type='button'
                                size='icon'
                                variant='ghost'
                                onClick={() =>
                                  setLines((current) =>
                                    current.filter(
                                      (item) => item.selectionKey !== line.selectionKey
                                    )
                                  )
                                }
                                aria-label={t('purchase.form.removeProduct', { name: line.name })}
                              >
                                <Icons.trash className='size-4 text-destructive' />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                    <TableFooter>
                      <TableRow>
                        <TableCell colSpan={5} className='text-right'>
                          {t('purchase.field.total')}
                        </TableCell>
                        <TableCell colSpan={2} className='font-semibold tabular-nums'>
                          {formatCurrency(locale, total)}
                        </TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>
              </FieldSet>
            </FieldGroup>
          </form>
        </ScrollArea>

        <DialogFooter className='mx-0 mb-0 shrink-0 rounded-b-xl px-6 py-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-300'>
          <Button type='button' variant='outline' size='lg' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton
              form='purchase-form'
              size='lg'
              disabled={saving || optionsLoading || Boolean(optionsError) || !optionsReady}
            >
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
