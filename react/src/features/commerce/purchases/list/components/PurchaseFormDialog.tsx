'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { formatCurrency } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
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
import type {
  PurchaseInput,
  PurchaseOptions,
  PurchaseProductLine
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
  purchaseType: 'full'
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
  onSave: (values: PurchaseInput) => Promise<void>;
  options: PurchaseOptions | null;
  optionsLoading: boolean;
  optionsError: string;
  onRetryOptions: () => void;
}) {
  const { locale, t } = useI18n();
  const [productId, setProductId] = useState('');
  const [lines, setLines] = useState<PurchaseProductLine[]>([]);
  const [saving, setSaving] = useState(false);
  const optionsReady = Boolean(
    options?.suppliers.length && options.warehouses.length && options.products.length
  );
  const total = useMemo(
    () => lines.reduce((sum, line) => sum + line.orderQuantity * line.purchasePrice, 0),
    [lines]
  );

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createPurchaseSchema(t) },
    onSubmit: async ({ value }) => {
      if (lines.length === 0) {
        toast.error(t('purchase.validation.productRequired'));
        return;
      }
      const supplier = options?.suppliers.find((item) => item.value === value.supplierId);
      if (!supplier) return;

      setSaving(true);
      try {
        await onSave({
          ...value,
          company: value.company || supplier.company,
          supplierName: supplier.label,
          products: lines
        });
      } finally {
        setSaving(false);
      }
    }
  });

  function addProduct() {
    const product = options?.products.find((item) => String(item.id) === productId);
    if (!product) return;
    if (lines.some((line) => line.productId === product.id)) {
      toast.info(t('purchase.form.productExists'));
      return;
    }
    setLines((current) => [
      ...current,
      {
        productId: product.id,
        sku: product.sku,
        name: product.name,
        orderQuantity: 1,
        packageCount: product.packageCount,
        purchasePrice: product.purchasePrice,
        salePrice: product.salePrice,
        note: ''
      }
    ]);
    setProductId('');
  }

  function updateLine(
    id: number,
    field: keyof Pick<
      PurchaseProductLine,
      'orderQuantity' | 'packageCount' | 'purchasePrice' | 'salePrice' | 'note'
    >,
    value: string
  ) {
    setLines((current) =>
      current.map((line) =>
        line.productId === id
          ? {
              ...line,
              [field]:
                field === 'note'
                  ? value
                  : Math.max(field === 'orderQuantity' ? 1 : 0, Number(value))
            }
          : line
      )
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
                  <form.AppField
                    name='supplierId'
                    children={(field) => (
                      <field.SelectField
                        label={t('purchase.field.supplier')}
                        required
                        options={
                          options?.suppliers.map(({ value, label }) => ({ value, label })) ?? []
                        }
                        placeholder={t('purchase.placeholder.supplier')}
                      />
                    )}
                  />
                  <form.AppField
                    name='warehouse'
                    children={(field) => (
                      <field.SelectField
                        label={t('purchase.field.warehouse')}
                        required
                        options={options?.warehouses ?? []}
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
                      <field.SelectField
                        label={t('customer.field.country')}
                        options={options?.countries ?? []}
                        placeholder={t('customer.placeholder.select')}
                      />
                    )}
                  />
                  <form.AppField
                    name='region'
                    children={(field) => (
                      <field.SelectField
                        label={t('customer.field.region')}
                        options={options?.regions ?? []}
                        placeholder={t('customer.placeholder.select')}
                      />
                    )}
                  />
                  <form.AppField
                    name='city'
                    children={(field) => (
                      <field.SelectField
                        label={t('customer.field.city')}
                        options={options?.cities ?? []}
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
                </div>
              </FieldSet>

              <FieldSet className='motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:delay-75 motion-safe:duration-300'>
                <FieldLegend>{t('purchase.form.section.products')}</FieldLegend>
                <div className='flex flex-col gap-2 sm:flex-row'>
                  <Select
                    value={productId}
                    disabled={!optionsReady}
                    onValueChange={(value) => setProductId(value ?? '')}
                  >
                    <SelectTrigger className='w-full' aria-label={t('purchase.form.productSearch')}>
                      <SelectValue placeholder={t('purchase.form.productSearch')} />
                    </SelectTrigger>
                    <SelectContent align='start' alignItemWithTrigger={false}>
                      <SelectGroup>
                        {options?.products.map((product) => (
                          <SelectItem key={product.id} value={String(product.id)}>
                            {product.name} · {product.sku}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <Button
                    type='button'
                    variant='outline'
                    onClick={addProduct}
                    disabled={!productId}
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
                          <TableRow key={line.productId}>
                            <TableCell>
                              <p className='font-medium whitespace-normal'>{line.name}</p>
                              <p className='text-xs text-muted-foreground'>{line.sku}</p>
                            </TableCell>
                            <TableCell>
                              <Input
                                className='w-24'
                                type='number'
                                min={1}
                                value={line.orderQuantity}
                                onChange={(event) =>
                                  updateLine(line.productId, 'orderQuantity', event.target.value)
                                }
                                aria-label={t('purchase.field.quantity')}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                className='w-24'
                                type='number'
                                min={0}
                                value={line.packageCount}
                                onChange={(event) =>
                                  updateLine(line.productId, 'packageCount', event.target.value)
                                }
                                aria-label={t('purchase.field.packageCount')}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                className='w-28'
                                type='number'
                                min={0}
                                step={0.01}
                                value={line.purchasePrice}
                                onChange={(event) =>
                                  updateLine(line.productId, 'purchasePrice', event.target.value)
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
                                value={line.salePrice}
                                onChange={(event) =>
                                  updateLine(line.productId, 'salePrice', event.target.value)
                                }
                                aria-label={t('purchase.field.salePrice')}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                value={line.note}
                                onChange={(event) =>
                                  updateLine(line.productId, 'note', event.target.value)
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
                                    current.filter((item) => item.productId !== line.productId)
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
