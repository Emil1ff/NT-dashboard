'use client';

// page-convention: interaction-form -- POS search and cart controls submit through an explicit checkout action.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency } from '@core/i18n/i18n';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@shared/components/ui/Card';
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
import { Spinner } from '@shared/components/ui/Spinner';
import { Switch } from '@shared/components/ui/Switch';
import { Textarea } from '@shared/components/ui/Textarea';
import { createSale, getSaleOptions } from '@services/api/sales/salesApi';
import type {
  SaleInput,
  SaleLineInput,
  SaleOptions,
  SalePaymentType
} from '@services/api/sales/salesTypes';

type SaleProduct = SaleOptions['products'][number];
type CartLine = SaleLineInput & { stock: number };

const today = new Date().toISOString().slice(0, 10);

export function SalesCheckoutPage() {
  const navigate = useNavigate();
  const { can } = useAccess();
  const { locale, t } = useI18n();
  const canManageItems = can('invoice_create_edit.fields.items.update');
  const canEditQuantity = can('invoice_create_edit.fields.quantity.update');
  const canEditPrice = can('invoice_create_edit.fields.selling_price.update');
  const canEditDiscount = can('invoice_create_edit.fields.discount.update');
  const canApplyLineDiscount = canEditDiscount && can('invoice_create_edit.discount.line.apply');
  const canApplyGlobalDiscount =
    canEditDiscount && can('invoice_create_edit.discount.global.apply');
  const canEditWarehouse = can('invoice_create_edit.fields.warehouse_id.update');
  const canEditCustomer = can('invoice_create_edit.fields.customer_id.update');
  const canEditDate = can('invoice_create_edit.fields.date.update');
  const canEditDueDate = can('invoice_create_edit.fields.due_date.update');
  const canEditNotes = can('invoice_create_edit.fields.notes.update');
  const canEditDelivery = can('invoice_create_edit.fields.delivery_status.update');
  const canEditPaymentType = can('invoice_create_edit.fields.payment_type.update');
  const canEditPaid = can('invoice_create_edit.fields.total_paid.update');
  const canCreateCreditSale = can('invoice_create_edit.credit_sale.create');
  const paymentTypes = (['cash', 'card', 'bank'] as const).filter((type) => {
    if (type === 'cash') return can('invoice_create_edit.payment.cash.use');
    if (type === 'card') return can('invoice_create_edit.payment.card_to_card.use');
    return can('invoice_create_edit.payment.bank.use');
  });
  const searchRef = useRef<HTMLInputElement>(null);
  const [options, setOptions] = useState<SaleOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [date, setDate] = useState(today);
  const [dueDate, setDueDate] = useState('');
  const [paymentType, setPaymentType] = useState<SalePaymentType>(paymentTypes[0] ?? 'cash');
  const [paid, setPaid] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [creditSale, setCreditSale] = useState(false);
  const [delivery, setDelivery] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadOptions = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const loaded = await getSaleOptions();
      setOptions(loaded);
      setWarehouseId((current) => current || String(loaded.warehouses[0]?.id ?? ''));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : String(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Hydrate the branch-scoped checkout catalog on entry.
    void loadOptions();
  }, [loadOptions]);

  const products = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase(locale);
    return (options?.products ?? []).filter((product) => {
      if (String(product.warehouseId) !== warehouseId) return false;
      if (!normalized) return true;
      return `${product.name} ${product.code}`.toLocaleLowerCase(locale).includes(normalized);
    });
  }, [locale, options?.products, query, warehouseId]);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity * (1 - item.discountPercent / 100),
    0
  );
  const discountAmount = subtotal * (Math.min(100, Math.max(0, discountPercent)) / 100);
  const total = Math.max(0, subtotal - discountAmount);
  const paidAmount = Math.max(0, Number(paid) || 0);
  const debt = Math.max(0, total - paidAmount);
  const change = Math.max(0, paidAmount - total);
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  function addProduct(product: SaleProduct) {
    if (!canManageItems) return;
    const productInfoId = product.infoId;
    if (!productInfoId) {
      toast.error(t('sales.validation.product'));
      return;
    }
    setCart((current) => {
      const existing = current.find((item) => item.productStockId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast.error(t('sales.checkout.stockLimit'));
          return current;
        }
        return current.map((item) =>
          item.productStockId === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...current,
        {
          productStockId: product.id,
          productInfoId,
          productId: product.productId,
          productName: product.name,
          code: product.code,
          quantity: 1,
          unitPrice: product.price,
          discountPercent: 0,
          stock: product.stock
        }
      ];
    });
  }

  function updateLine(id: number, patch: Partial<CartLine>) {
    setCart((current) =>
      current.map((item) => {
        if (item.productStockId !== id) return item;
        const next = { ...item, ...patch };
        return {
          ...next,
          quantity: Math.min(item.stock, Math.max(0.0001, Number(next.quantity) || 0.0001)),
          unitPrice: Math.max(0, Number(next.unitPrice) || 0),
          discountPercent: Math.min(100, Math.max(0, Number(next.discountPercent) || 0))
        };
      })
    );
  }

  function removeLine(id: number) {
    setCart((current) => current.filter((item) => item.productStockId !== id));
  }

  function handleSearchSubmit(event: React.FormEvent) {
    event.preventDefault();
    const normalized = query.trim().toLocaleLowerCase(locale);
    const exact = products.find((product) => product.code.toLocaleLowerCase(locale) === normalized);
    if (exact) {
      addProduct(exact);
      setQuery('');
      searchRef.current?.focus();
    }
  }

  async function completeSale() {
    if (
      !canManageItems ||
      !canEditWarehouse ||
      !canEditCustomer ||
      !canEditDate ||
      !canEditPaymentType ||
      !canEditPaid
    ) {
      toast.error(t('common.noAccess'));
      return;
    }
    if (!customerId) {
      toast.error(t('sales.checkout.customerRequired'));
      return;
    }
    if (
      !warehouseId ||
      cart.length === 0 ||
      cart.some((item) => item.unitPrice <= 0) ||
      !paymentTypes.includes(paymentType)
    ) {
      toast.error(t('sales.validation.product'));
      return;
    }
    if (!creditSale && paidAmount < total) {
      toast.error(t('sales.validation.payment'));
      return;
    }

    const payload: SaleInput = {
      customerId: Number(customerId),
      warehouseId: Number(warehouseId),
      items: cart,
      discountPercent: canApplyGlobalDiscount ? discountPercent : 0,
      notes: canEditNotes ? notes : undefined,
      date,
      dueDate: creditSale && canEditDueDate ? dueDate : undefined,
      total,
      paid: Math.min(paidAmount, total),
      paymentType,
      status: 'completed',
      deliveryStatus: canEditDelivery && delivery ? 'delivered' : 'pending'
    };

    setSaving(true);
    try {
      await createSale(payload);
      toast.success(t('sales.created'));
      navigate('/dashboard/accounting/sales', { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  if (!can('invoice_create_edit.create')) {
    return (
      <PageContainer pageTitle={t('sales.checkout.title')} access={false}>
        {null}
      </PageContainer>
    );
  }

  return (
    <PageContainer
      pageTitle={t('sales.checkout.title')}
      pageDescription={t('sales.checkout.description')}
      scrollMode='contained'
      pageHeaderAction={
        <Button variant='outline' onClick={() => navigate('/dashboard/accounting/sales')}>
          <Icons.chevronLeft data-icon='inline-start' />
          {t('sales.checkout.backToList')}
        </Button>
      }
    >
      {loading ? (
        <div className='grid flex-1 place-items-center' role='status'>
          <div className='flex items-center gap-3 text-sm text-muted-foreground'>
            <Spinner className='size-5' />
            {t('common.loading')}
          </div>
        </div>
      ) : loadError ? (
        <div className='grid flex-1 place-items-center'>
          <div className='max-w-md space-y-4 text-center'>
            <p role='alert' className='text-sm text-destructive'>
              {loadError}
            </p>
            <Button variant='outline' onClick={() => void loadOptions()}>
              <Icons.refresh data-icon='inline-start' />
              {t('common.tryAgain')}
            </Button>
          </div>
        </div>
      ) : (
        <div className='grid min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(24rem,0.75fr)]'>
          <Card className='min-h-0'>
            <CardHeader className='border-b'>
              <CardTitle>{t('sales.checkout.products')}</CardTitle>
              <CardDescription>{t('sales.checkout.searchHint')}</CardDescription>
              <CardAction>
                <Badge variant='secondary'>{products.length}</Badge>
              </CardAction>
            </CardHeader>
            <CardContent className='flex min-h-0 flex-1 flex-col gap-4'>
              <div className='grid gap-3 lg:grid-cols-[minmax(0,1fr)_16rem]'>
                <form onSubmit={handleSearchSubmit} className='relative'>
                  <Icons.search className='absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
                  <Input
                    ref={searchRef}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    className='h-10 pl-9'
                    placeholder={t('sales.checkout.searchPlaceholder')}
                    disabled={!canManageItems}
                    autoFocus
                  />
                </form>
                <Select
                  value={warehouseId}
                  disabled={!canEditWarehouse}
                  onValueChange={(value) => {
                    if (!value) return;
                    setWarehouseId(value);
                    setCart([]);
                  }}
                >
                  <SelectTrigger className='h-10 w-full'>
                    <SelectValue placeholder={t('sales.warehouse')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {options?.warehouses.map((warehouse) => (
                        <SelectItem key={warehouse.id} value={String(warehouse.id)}>
                          {warehouse.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <ScrollArea className='min-h-0 flex-1 pr-3'>
                {products.length ? (
                  <div className='grid gap-3 sm:grid-cols-2 2xl:grid-cols-3'>
                    {products.map((product) => {
                      const inCart = cart.find((item) => item.productStockId === product.id);
                      return (
                        <button
                          key={product.id}
                          type='button'
                          className='group rounded-xl border bg-background p-4 text-left outline-none transition-[border-color,background-color,box-shadow,translate] hover:-translate-y-0.5 hover:border-primary/50 hover:bg-muted/30 hover:shadow-sm focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:translate-none'
                          disabled={!canManageItems}
                          onClick={() => addProduct(product)}
                        >
                          <div className='flex items-start justify-between gap-3'>
                            <span className='flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary'>
                              <Icons.product className='size-5' />
                            </span>
                            {inCart ? (
                              <Badge>{inCart.quantity}</Badge>
                            ) : (
                              <Icons.add className='size-5 text-muted-foreground transition-colors group-hover:text-primary' />
                            )}
                          </div>
                          <p className='mt-4 line-clamp-2 min-h-10 font-medium'>{product.name}</p>
                          <p className='mt-1 truncate text-xs text-muted-foreground'>
                            {product.code || '—'}
                          </p>
                          <div className='mt-4 flex items-end justify-between gap-3'>
                            <span className='font-semibold tabular-nums'>
                              {formatCurrency(locale, product.price)}
                            </span>
                            <span className='text-xs text-muted-foreground'>
                              {t('sales.checkout.stock')}: {product.stock}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className='grid min-h-72 place-items-center text-center'>
                    <div>
                      <Icons.search className='mx-auto size-10 text-muted-foreground/60' />
                      <p className='mt-3 font-medium'>{t('sales.checkout.noProducts')}</p>
                      <p className='mt-1 text-sm text-muted-foreground'>
                        {t('sales.checkout.noProductsDescription')}
                      </p>
                    </div>
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>

          <Card className='min-h-0'>
            <CardHeader className='border-b'>
              <CardTitle>{t('sales.checkout.cart')}</CardTitle>
              <CardDescription>
                {t('sales.checkout.cartSummary', { products: cart.length, quantity: itemCount })}
              </CardDescription>
              {cart.length ? (
                <CardAction>
                  <Button variant='ghost' size='sm' onClick={() => setCart([])}>
                    {t('sales.checkout.clearCart')}
                  </Button>
                </CardAction>
              ) : null}
            </CardHeader>

            <CardContent className='flex min-h-0 flex-1 flex-col gap-4'>
              <ScrollArea className='min-h-36 flex-1 pr-3'>
                {cart.length ? (
                  <div className='space-y-3'>
                    {cart.map((item) => (
                      <CartRow
                        key={item.productStockId}
                        item={item}
                        canEditQuantity={canEditQuantity}
                        canEditPrice={canEditPrice}
                        canEditDiscount={canApplyLineDiscount}
                        canRemove={canManageItems}
                        onChange={(patch) => updateLine(item.productStockId, patch)}
                        onRemove={() => removeLine(item.productStockId)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className='grid min-h-36 place-items-center rounded-xl border border-dashed text-center'>
                    <div className='px-4'>
                      <Icons.purchases className='mx-auto size-8 text-muted-foreground/60' />
                      <p className='mt-2 font-medium'>{t('sales.checkout.emptyCart')}</p>
                      <p className='text-xs text-muted-foreground'>
                        {t('sales.checkout.emptyCartDescription')}
                      </p>
                    </div>
                  </div>
                )}
              </ScrollArea>

              <Separator />

              <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2'>
                <Field className='sm:col-span-2 xl:col-span-1 2xl:col-span-2'>
                  <FieldLabel>{t('sales.customer')}</FieldLabel>
                  <Select
                    value={customerId}
                    disabled={!canEditCustomer}
                    onValueChange={(value) => value && setCustomerId(value)}
                  >
                    <SelectTrigger className='w-full'>
                      <SelectValue placeholder={t('sales.checkout.selectCustomer')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {options?.customers.map((customer) => (
                          <SelectItem key={customer.id} value={String(customer.id)}>
                            {customer.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
                <LabeledInput
                  label={t('sales.date')}
                  type='date'
                  value={date}
                  disabled={!canEditDate}
                  onChange={setDate}
                />
                {canApplyGlobalDiscount ? (
                  <LabeledInput
                    label={t('sales.discountPercent')}
                    type='number'
                    min={0}
                    max={100}
                    step='0.01'
                    value={discountPercent}
                    onChange={(value) =>
                      setDiscountPercent(Math.min(100, Math.max(0, Number(value))))
                    }
                  />
                ) : null}
              </div>

              <div className='grid grid-cols-3 gap-2'>
                {paymentTypes.map((type) => (
                  <button
                    key={type}
                    type='button'
                    data-active={paymentType === type}
                    className='rounded-lg border px-2 py-3 text-sm font-medium transition-colors hover:bg-muted/50 data-[active=true]:border-primary data-[active=true]:bg-primary/10 data-[active=true]:text-primary'
                    disabled={!canEditPaymentType}
                    onClick={() => setPaymentType(type)}
                  >
                    {t(`sales.payment.${type}`)}
                  </button>
                ))}
              </div>

              <LabeledInput
                label={t('sales.amountReceived')}
                type='number'
                min={0}
                step='0.01'
                value={paid}
                disabled={!canEditPaid}
                onChange={setPaid}
              />

              {canCreateCreditSale ? (
                <div className='flex items-center justify-between gap-4 rounded-xl bg-muted/35 p-3'>
                  <span>
                    <span className='block text-sm font-medium'>{t('sales.creditSale')}</span>
                    <span className='block text-xs text-muted-foreground'>
                      {t('sales.creditSaleDescription')}
                    </span>
                  </span>
                  <Switch checked={creditSale} onCheckedChange={setCreditSale} />
                </div>
              ) : null}

              {creditSale ? (
                <LabeledInput
                  label={t('sales.dueDate')}
                  type='date'
                  min={date}
                  value={dueDate}
                  disabled={!canEditDueDate}
                  onChange={setDueDate}
                />
              ) : null}

              <div className='grid grid-cols-3 gap-3 rounded-xl border bg-muted/20 p-3'>
                <Summary label={t('sales.subtotal')} value={formatCurrency(locale, subtotal)} />
                <Summary label={t('sales.debt')} value={formatCurrency(locale, debt)} />
                <Summary label={t('sales.change')} value={formatCurrency(locale, change)} />
              </div>

              {canEditDelivery || canEditNotes ? (
                <details className='rounded-xl border p-3'>
                  <summary className='cursor-pointer text-sm font-medium'>
                    {t('sales.checkout.more')}
                  </summary>
                  <div className='mt-3 space-y-3'>
                    {canEditDelivery ? (
                      <div className='flex items-center justify-between gap-3 text-sm'>
                        {t('sales.deliver')}
                        <Switch checked={delivery} onCheckedChange={setDelivery} />
                      </div>
                    ) : null}
                    {canEditNotes ? (
                      <Field>
                        <FieldLabel htmlFor='sale-notes'>{t('sales.note')}</FieldLabel>
                        <Textarea
                          id='sale-notes'
                          value={notes}
                          maxLength={200}
                          onChange={(event) => setNotes(event.target.value)}
                        />
                      </Field>
                    ) : null}
                  </div>
                </details>
              ) : null}
            </CardContent>

            <CardFooter className='flex-col gap-3'>
              <div className='flex w-full items-end justify-between gap-4'>
                <span className='text-sm text-muted-foreground'>{t('sales.amountDue')}</span>
                <span className='text-2xl font-semibold tabular-nums'>
                  {formatCurrency(locale, total)}
                </span>
              </div>
              <Button
                size='lg'
                className='w-full'
                disabled={
                  saving ||
                  cart.length === 0 ||
                  !customerId ||
                  paymentTypes.length === 0 ||
                  !canManageItems ||
                  !canEditWarehouse ||
                  !canEditCustomer ||
                  !canEditDate ||
                  !canEditPaymentType ||
                  !canEditPaid
                }
                onClick={() => void completeSale()}
              >
                {saving ? <Spinner /> : <Icons.check data-icon='inline-start' />}
                {t('sales.completeSale')}
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}
    </PageContainer>
  );
}

function CartRow({
  item,
  canEditQuantity,
  canEditPrice,
  canEditDiscount,
  canRemove,
  onChange,
  onRemove
}: {
  item: CartLine;
  canEditQuantity: boolean;
  canEditPrice: boolean;
  canEditDiscount: boolean;
  canRemove: boolean;
  onChange: (patch: Partial<CartLine>) => void;
  onRemove: () => void;
}) {
  const { locale, t } = useI18n();
  const lineTotal = item.unitPrice * item.quantity * (1 - item.discountPercent / 100);
  return (
    <div className='rounded-xl border bg-background p-3'>
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0'>
          <p className='truncate font-medium'>{item.productName}</p>
          <p className='mt-0.5 text-xs text-muted-foreground'>{item.code || '—'}</p>
        </div>
        <Button
          variant='ghost'
          size='icon-sm'
          disabled={!canRemove}
          onClick={onRemove}
          aria-label={t('product.action.delete')}
        >
          <Icons.trash className='text-destructive' />
        </Button>
      </div>
      <div
        className={
          canEditDiscount
            ? 'mt-3 grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-2'
            : 'mt-3 grid grid-cols-[1fr_1fr_auto] items-end gap-2'
        }
      >
        <CompactInput
          label={t('sales.quantity')}
          type='number'
          min={0.0001}
          max={item.stock}
          step='0.0001'
          value={item.quantity}
          disabled={!canEditQuantity}
          onChange={(value) => onChange({ quantity: Number(value) })}
        />
        <CompactInput
          label={t('sales.price')}
          type='number'
          min={0}
          step='0.01'
          value={item.unitPrice}
          disabled={!canEditPrice}
          onChange={(value) => onChange({ unitPrice: Number(value) })}
        />
        {canEditDiscount ? (
          <CompactInput
            label={`${t('sales.discount')} %`}
            type='number'
            min={0}
            max={100}
            step='0.01'
            value={item.discountPercent}
            onChange={(value) => onChange({ discountPercent: Number(value) })}
          />
        ) : null}
        <div className='pb-2 text-right text-sm font-semibold tabular-nums'>
          {formatCurrency(locale, lineTotal)}
        </div>
      </div>
    </div>
  );
}

function LabeledInput({
  label,
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'onChange'> & {
  label: string;
  onChange: (value: string) => void;
}) {
  const id = `checkout-${label.toLocaleLowerCase().replaceAll(' ', '-')}`;
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} {...props} onChange={(event) => onChange(event.target.value)} />
    </Field>
  );
}

function CompactInput({
  label,
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'onChange'> & {
  label: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className='grid gap-1 text-xs text-muted-foreground'>
      {label}
      <Input
        className='h-9 text-foreground'
        {...props}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className='min-w-0'>
      <p className='truncate text-[0.7rem] text-muted-foreground'>{label}</p>
      <p className='mt-1 truncate text-sm font-semibold tabular-nums'>{value}</p>
    </div>
  );
}
