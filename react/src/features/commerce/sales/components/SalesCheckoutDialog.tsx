'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency } from '@core/i18n/i18n';
import { Icons } from '@shared/components/Icons';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@shared/components/ui/Card';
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
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';
import { Separator } from '@shared/components/ui/Separator';
import { Switch } from '@shared/components/ui/Switch';
import { Textarea } from '@shared/components/ui/Textarea';
import type { SaleInput, SaleOptions, SalePaymentType } from '@services/api/sales/salesTypes';
import { isPosConfigured } from '@services/api/pos/posClient';
import { createSalesCartSchema, createSalesPaymentSchema } from '../schemas/salesCheckoutSchema';

const demoProduct = {
  name: 'Xiaomi Redmi Note 13 Pro 8/256GB',
  code: 'DEMO-TECH-003',
  batch: 'DEMO-BATCH-0003',
  stock: 25,
  unit: 'ədəd'
};
const defaultSaleDate = '2026-11-12';

interface SalesCheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: SaleInput) => Promise<void>;
  options: SaleOptions | null;
}

export function SalesCheckoutDialog({ open, onOpenChange, onSave, options }: SalesCheckoutDialogProps) {
  const { locale, t } = useI18n();
  const [step, setStep] = useState<'cart' | 'payment'>('cart');
  const [quantity, setQuantity] = useState(1);
  const [packageCount, setPackageCount] = useState(1);
  const [price, setPrice] = useState(669.99);
  const [discount, setDiscount] = useState(0);
  const [warehouse, setWarehouse] = useState('Mərkəzi anbar');
  const [selectedStockId, setSelectedStockId] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [dueDate, setDueDate] = useState(defaultSaleDate);
  const [status, setStatus] = useState<'completed' | 'draft'>('completed');
  const [delivery, setDelivery] = useState(false);
  const [note, setNote] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentType, setPaymentType] = useState<SalePaymentType>('cash');
  const [paid, setPaid] = useState('');
  const [creditSale, setCreditSale] = useState(false);
  const [printReceipt, setPrintReceipt] = useState(true);
  const [includeTax, setIncludeTax] = useState(true);
  const [saving, setSaving] = useState(false);
  const posMode = isPosConfigured();
  const selectedStock = options?.products.find((item) => item.id === Number(selectedStockId));
  const activeWarehouse = posMode
    ? (options?.warehouses.find((item) => item.name === warehouse) ?? options?.warehouses[0])
    : null;
  const product = selectedStock ? {
    name: selectedStock.name, code: selectedStock.code, batch: '', stock: selectedStock.stock, unit: ''
  } : demoProduct;

  const subtotal = useMemo(() => price * quantity * packageCount, [packageCount, price, quantity]);
  const discountAmount = subtotal * (Math.min(100, Math.max(0, discount)) / 100);
  const total = Math.max(0, subtotal - discountAmount);
  const paidAmount = Number(paid) || 0;
  const remaining = Math.max(0, total - paidAmount);
  const change = Math.max(0, paidAmount - total);

  function goToPayment() {
    if (posMode && (!selectedStock || quantity * packageCount > selectedStock.stock)) {
      toast.error(t('sales.validation.product'));
      return;
    }
    const result = createSalesCartSchema(t).safeParse({ quantity, packageCount, price, discount });
    if (!result.success) {
      toast.error(result.error.issues[0]?.message ?? t('sales.validation.product'));
      return;
    }
    setPaid(total.toFixed(2));
    setStep('payment');
  }

  function pressKey(key: string) {
    if (key === 'clear') return setPaid('');
    if (key === 'backspace') return setPaid((value) => value.slice(0, -1));
    setPaid((value) => {
      if (key === '.' && value.includes('.')) return value;
      if (value.includes('.') && value.split('.')[1].length >= 2) return value;
      return `${value}${key}`.replace(/^0+(?=\d)/, '');
    });
  }

  async function completeSale() {
    if (posMode && (!selectedStock || !selectedCustomerId)) {
      toast.error(!selectedStock ? t('sales.validation.product') : t('sales.customerInfo'));
      return;
    }
    const result = createSalesPaymentSchema(t).safeParse({
      total,
      paid: paidAmount,
      creditSale
    });
    if (!result.success) {
      toast.error(result.error.issues[0]?.message ?? t('sales.validation.payment'));
      return;
    }

    setSaving(true);
    try {
      await onSave({
        customerId: selectedCustomerId ? Number(selectedCustomerId) : undefined,
        warehouseId: selectedStock?.warehouseId,
        productId: selectedStock?.productId,
        productName: selectedStock?.name,
        productStockId: selectedStock?.id,
        productInfoId: selectedStock?.infoId,
        quantity: quantity * packageCount,
        unitPrice: price,
        discountPercent: discount,
        notes: note,
        warehouse,
        date: dueDate,
        customerName: posMode
          ? (options?.customers.find((item) => item.id === Number(selectedCustomerId))?.name ?? '')
          : customerName.trim() || t('sales.retailCustomer'),
        total,
        paid: Math.min(paidAmount, total),
        paymentType,
        status,
        deliveryStatus: delivery ? 'pending' : 'delivered'
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid h-[calc(100dvh-1rem)] max-h-[58rem] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-[min(96vw,90rem)] [&>[data-slot=dialog-close]]:size-8'>
        <DialogHeader className='shrink-0 border-b px-5 py-4 pr-12 sm:px-6'>
          <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6'>
            <div>
              <DialogTitle>{t('sales.checkout.title')}</DialogTitle>
              <DialogDescription>{t('sales.checkout.description')}</DialogDescription>
            </div>
            <div className='flex items-center gap-2' aria-label={t('sales.checkout.progress')}>
              <StepBadge active={step === 'cart'} number={1} label={t('sales.step.cart')} />
              <Separator className='w-6!' />
              <StepBadge active={step === 'payment'} number={2} label={t('sales.step.payment')} />
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className='min-h-0 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:w-3 [&_[data-slot=scroll-area-thumb]]:bg-muted-foreground/45'>
          {step === 'cart' ? (
            <div className='space-y-5 p-4 sm:p-6'>
              <Card className='motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300'>
                <CardHeader className='border-b'>
                  <CardTitle>{t('sales.activeCart')}</CardTitle>
                  <CardDescription>{t('sales.cartSummary', { quantity })}</CardDescription>
                  <CardAction>
                    <Badge variant='secondary'>
                      <Icons.product />
                      {product.stock} {product.unit}
                    </Badge>
                  </CardAction>
                </CardHeader>
                <CardContent className='space-y-5'>
                  {posMode ? (
                    <Field>
                      <FieldLabel>{t('sales.activeCart')}</FieldLabel>
                      <Select value={selectedStockId} onValueChange={(value) => {
                        if (!value) return;
                        const stock = options?.products.find((item) => item.id === Number(value));
                        setSelectedStockId(value);
                        if (stock) setPrice(stock.price);
                      }}>
                        <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                        <SelectContent><SelectGroup>
                          {options?.products.filter((item) => item.warehouseId === activeWarehouse?.id).map((item) => (
                            <SelectItem key={item.id} value={String(item.id)}>
                              {item.name} · {item.code} ({item.stock})
                            </SelectItem>
                          ))}
                        </SelectGroup></SelectContent>
                      </Select>
                    </Field>
                  ) : null}
                  <div className='flex flex-col gap-4 rounded-xl bg-muted/35 p-4 lg:flex-row lg:items-start'>
                    <div className='flex min-w-0 flex-1 gap-3'>
                      <div className='flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                        <Icons.product className='size-5' />
                      </div>
                      <div className='min-w-0'>
                        <p className='font-semibold'>{product.name}</p>
                        <p className='mt-1 text-xs text-muted-foreground'>
                          {t('sales.productCode')}: {product.code} · {t('sales.batch')}:{' '}
                          {product.batch}
                        </p>
                      </div>
                    </div>
                    <div className='grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[43rem]'>
                      <LabeledInput
                        label={t('sales.price')}
                        type='number'
                        min={0}
                        step='0.01'
                        value={price}
                        onChange={(value) => setPrice(Math.max(0, Number(value)))}
                      />
                      <Field>
                        <FieldLabel>{t('sales.quantity')}</FieldLabel>
                        <div className='flex items-center'>
                          <Button
                            type='button'
                            variant='outline'
                            size='icon-sm'
                            className='rounded-r-none'
                            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                          >
                            <Icons.minus />
                          </Button>
                          <Input
                            aria-label={t('sales.quantity')}
                            type='number'
                            min={1}
                            className='rounded-none text-center'
                            value={quantity}
                            onChange={(event) =>
                              setQuantity(Math.max(1, Number(event.target.value)))
                            }
                          />
                          <Button
                            type='button'
                            variant='outline'
                            size='icon-sm'
                            className='rounded-l-none'
                            onClick={() => setQuantity((value) => value + 1)}
                          >
                            <Icons.add />
                          </Button>
                        </div>
                      </Field>
                      <LabeledInput
                        label={t('sales.packageCount')}
                        type='number'
                        min={1}
                        value={packageCount}
                        onChange={(value) => setPackageCount(Math.max(1, Number(value)))}
                      />
                      <LabeledInput
                        label={t('sales.discountPercent')}
                        type='number'
                        min={0}
                        max={100}
                        value={discount}
                        onChange={(value) => setDiscount(Math.min(100, Math.max(0, Number(value))))}
                      />
                    </div>
                  </div>
                  <div className='grid gap-3 rounded-xl border bg-background p-4 sm:grid-cols-3'>
                    <SummaryLine
                      label={t('sales.subtotal')}
                      value={formatCurrency(locale, subtotal)}
                    />
                    <SummaryLine
                      label={t('sales.discount')}
                      value={`− ${formatCurrency(locale, discountAmount)}`}
                    />
                    <SummaryLine
                      emphasized
                      label={t('sales.total')}
                      value={formatCurrency(locale, total)}
                    />
                  </div>
                </CardContent>
              </Card>

              <div className='grid gap-4 xl:grid-cols-2'>
                <Card className='motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:delay-75 motion-safe:duration-300'>
                  <CardHeader>
                    <CardTitle>{t('sales.invoiceInfo')}</CardTitle>
                    <CardDescription>{t('sales.invoiceInfoDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className='grid gap-4 sm:grid-cols-2'>
                    <Field>
                      <FieldLabel>{t('sales.warehouse')}</FieldLabel>
                      <Select
                        value={activeWarehouse?.name ?? warehouse}
                        onValueChange={(value) => { if (value) { setWarehouse(value); setSelectedStockId(''); } }}
                      >
                        <SelectTrigger className='w-full'>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {posMode ? options?.warehouses.map((item) => (
                              <SelectItem key={item.id} value={item.name}>{item.name}</SelectItem>
                            )) : <>
                              <SelectItem value='Mərkəzi anbar'>Mərkəzi anbar</SelectItem>
                              <SelectItem value='Nərimanov mağazası'>Nərimanov mağazası</SelectItem>
                            </>}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    <LabeledInput
                      label={t('sales.dueDate')}
                      type='date'
                      value={dueDate}
                      onChange={setDueDate}
                    />
                    <Field>
                      <FieldLabel>{t('sales.saleStatus')}</FieldLabel>
                      <Select
                        value={status}
                        onValueChange={(value) =>
                          value && setStatus(value as 'completed' | 'draft')
                        }
                      >
                        <SelectTrigger className='w-full'>
                          <SelectValue>{t(`sales.status.${status}`)}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectItem value='completed'>{t('sales.status.completed')}</SelectItem>
                            <SelectItem value='draft'>{t('sales.status.draft')}</SelectItem>
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    <div className='flex items-end pb-1'>
                      <label className='flex cursor-pointer items-center gap-3 text-sm font-medium'>
                        <Switch checked={delivery} onCheckedChange={setDelivery} />
                        {t('sales.deliver')}
                      </label>
                    </div>
                    <Field className='sm:col-span-2'>
                      <FieldLabel htmlFor='sale-note'>{t('sales.note')}</FieldLabel>
                      <Textarea
                        id='sale-note'
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                      />
                    </Field>
                  </CardContent>
                </Card>

                <Card className='motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:delay-100 motion-safe:duration-300'>
                  <CardHeader>
                    <CardTitle>{t('sales.customerInfo')}</CardTitle>
                    <CardDescription>{t('sales.customerInfoDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className='grid gap-4 sm:grid-cols-2'>
                    {posMode ? (
                      <Field className='sm:col-span-2'>
                        <FieldLabel>{t('sales.customerInfo')}</FieldLabel>
                        <Select value={selectedCustomerId} onValueChange={(value) => value && setSelectedCustomerId(value)}>
                          <SelectTrigger className='w-full'><SelectValue /></SelectTrigger>
                          <SelectContent><SelectGroup>
                            {options?.customers.map((item) => (
                              <SelectItem key={item.id} value={String(item.id)}>{item.name}</SelectItem>
                            ))}
                          </SelectGroup></SelectContent>
                        </Select>
                      </Field>
                    ) : <>
                    <LabeledInput
                      label={t('customer.field.firstName')}
                      value={customerName}
                      onChange={setCustomerName}
                    />
                    <LabeledInput
                      label={t('customer.field.phone')}
                      type='tel'
                      value={customerPhone}
                      onChange={setCustomerPhone}
                    />
                    <LabeledInput
                      label={t('customer.field.email')}
                      type='email'
                      value={customerEmail}
                      onChange={setCustomerEmail}
                    />
                    <LabeledInput
                      label={t('customer.field.addressLine1')}
                      value={customerAddress}
                      onChange={setCustomerAddress}
                    />
                    </>}
                    {delivery ? (
                      <LabeledInput
                        className='sm:col-span-2'
                        label={t('sales.deliveryAddress')}
                        value={deliveryAddress}
                        onChange={setDeliveryAddress}
                      />
                    ) : null}
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            <div className='grid min-h-full gap-4 p-4 sm:p-6 lg:grid-cols-5'>
              <Card className='lg:col-span-2'>
                <CardHeader>
                  <CardTitle>{t('sales.amountReceived')}</CardTitle>
                  <CardDescription>{t('sales.keypadDescription')}</CardDescription>
                </CardHeader>
                <CardContent className='space-y-4'>
                  <div className='rounded-xl bg-muted/45 p-4 text-right'>
                    <p className='text-xs text-muted-foreground'>{t('sales.amountReceived')}</p>
                    <p className='mt-1 text-3xl font-semibold tabular-nums'>
                      {formatCurrency(locale, paidAmount)}
                    </p>
                  </div>
                  <div className='grid grid-cols-3 gap-2'>
                    {['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0'].map((key) => (
                      <Button
                        key={key}
                        type='button'
                        variant='outline'
                        className='h-14 text-lg'
                        onClick={() => pressKey(key)}
                      >
                        {key}
                      </Button>
                    ))}
                    <Button
                      type='button'
                      variant='secondary'
                      className='h-14'
                      aria-label={t('sales.backspace')}
                      onClick={() => pressKey('backspace')}
                    >
                      <Icons.chevronLeft />
                    </Button>
                  </div>
                  <Button
                    type='button'
                    variant='ghost'
                    className='w-full'
                    onClick={() => pressKey('clear')}
                  >
                    {t('common.clear')}
                  </Button>
                </CardContent>
              </Card>

              <div className='space-y-4 lg:col-span-3'>
                <Card>
                  <CardHeader>
                    <CardTitle>{t('sales.amountDue')}</CardTitle>
                    <CardAction>
                      <span className='text-2xl font-semibold tabular-nums'>
                        {formatCurrency(locale, total)}
                      </span>
                    </CardAction>
                  </CardHeader>
                  <CardContent className='grid gap-3 sm:grid-cols-3'>
                    {(['cash', 'card', 'bank'] as const).map((type) => (
                      <button
                        key={type}
                        type='button'
                        data-active={paymentType === type}
                        className='flex items-center gap-3 rounded-xl border p-4 text-left outline-none transition-[background-color,border-color,box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 data-[active=true]:border-primary data-[active=true]:bg-primary/5 data-[active=true]:shadow-sm motion-reduce:translate-none'
                        onClick={() => setPaymentType(type)}
                      >
                        <span className='flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary'>
                          {type === 'cash' ? (
                            <Icons.billing />
                          ) : type === 'card' ? (
                            <Icons.creditCard />
                          ) : (
                            <Icons.accounting />
                          )}
                        </span>
                        <span className='font-medium'>{t(`sales.payment.${type}`)}</span>
                      </button>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>{t('sales.paymentOptions')}</CardTitle>
                  </CardHeader>
                  <CardContent className='space-y-4'>
                    <div className='grid gap-3 sm:grid-cols-3'>
                      {[
                        ['sales.giftCard', Icons.billing],
                        ['sales.customerCard', Icons.creditCard],
                        ['sales.coupon', Icons.marketing]
                      ].map(([label, Icon]) => (
                        <div
                          key={String(label)}
                          className='flex items-center gap-3 rounded-xl border p-3'
                        >
                          <Icon className='size-4 text-primary' />
                          <span className='text-sm font-medium'>
                            {t(label as 'sales.giftCard')}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className='flex flex-col gap-3 rounded-xl bg-muted/35 p-4 sm:flex-row sm:items-center sm:justify-between'>
                      <div>
                        <p className='font-medium'>{t('sales.creditSale')}</p>
                        <p className='text-xs text-muted-foreground'>
                          {t('sales.creditSaleDescription')}
                        </p>
                      </div>
                      <Switch checked={creditSale} onCheckedChange={setCreditSale} />
                    </div>
                    <div className='grid gap-3 sm:grid-cols-2'>
                      <label className='flex cursor-pointer items-center justify-between rounded-xl border p-4 text-sm font-medium'>
                        {t('sales.printReceipt')}
                        <Switch checked={printReceipt} onCheckedChange={setPrintReceipt} />
                      </label>
                      <label className='flex cursor-pointer items-center justify-between rounded-xl border p-4 text-sm font-medium'>
                        {t('sales.includeTax')}
                        <Switch checked={includeTax} onCheckedChange={setIncludeTax} />
                      </label>
                    </div>
                  </CardContent>
                </Card>

                <div className='grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-3'>
                  <SummaryLine label={t('sales.amountDue')} value={formatCurrency(locale, total)} />
                  <SummaryLine
                    label={t('sales.remaining')}
                    value={formatCurrency(locale, remaining)}
                  />
                  <SummaryLine
                    emphasized
                    label={t('sales.change')}
                    value={formatCurrency(locale, change)}
                  />
                </div>
              </div>
            </div>
          )}
        </ScrollArea>

        <DialogFooter className='mx-0 mb-0 shrink-0 items-center rounded-b-xl px-4 py-3 sm:px-6'>
          <div className='mr-auto hidden text-sm sm:block'>
            <span className='text-muted-foreground'>{t('sales.total')}: </span>
            <span className='font-semibold tabular-nums'>{formatCurrency(locale, total)}</span>
          </div>
          <Button
            type='button'
            variant='outline'
            size='lg'
            onClick={() => (step === 'payment' ? setStep('cart') : onOpenChange(false))}
          >
            {step === 'payment' ? t('common.previous') : t('common.cancel')}
          </Button>
          <Button
            type='button'
            size='lg'
            disabled={saving}
            onClick={() => (step === 'cart' ? goToPayment() : void completeSale())}
          >
            {step === 'cart' ? t('sales.continueToPayment') : t('sales.completeSale')}
            <Icons.arrowRight data-icon='inline-end' />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StepBadge({ active, number, label }: { active: boolean; number: number; label: string }) {
  return (
    <div className='flex items-center gap-2' data-active={active}>
      <span
        className='flex size-7 items-center justify-center rounded-full bg-muted text-xs font-semibold data-[active=true]:bg-primary data-[active=true]:text-primary-foreground'
        data-active={active}
      >
        {number}
      </span>
      <span className='hidden text-sm font-medium sm:inline'>{label}</span>
    </div>
  );
}

function LabeledInput({
  label,
  onChange,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'onChange'> & {
  label: string;
  className?: string;
  onChange: (value: string) => void;
}) {
  const id = `sale-${label.toLowerCase().replaceAll(' ', '-')}`;
  return (
    <Field className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} {...props} onChange={(event) => onChange(event.target.value)} />
    </Field>
  );
}

function SummaryLine({
  label,
  value,
  emphasized = false
}: {
  label: string;
  value: string;
  emphasized?: boolean;
}) {
  return (
    <div className='flex items-center justify-between gap-3 sm:block'>
      <p className='text-xs text-muted-foreground'>{label}</p>
      <p
        className={
          emphasized
            ? 'mt-1 text-lg font-semibold tabular-nums text-primary'
            : 'mt-1 font-medium tabular-nums'
        }
      >
        {value}
      </p>
    </div>
  );
}
