'use client';

// page-convention: interaction-form -- POS search and cart controls submit through an explicit payment action.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency } from '@core/i18n/i18n';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@shared/components/ui/Card';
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
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger
} from '@shared/components/ui/Popover';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';
import { Spinner } from '@shared/components/ui/Spinner';
import { Switch } from '@shared/components/ui/Switch';
import { Textarea } from '@shared/components/ui/Textarea';
import {
  createSale,
  deleteHeldSale,
  getHeldSales,
  getSaleCatalog,
  getSaleCategoryOptions,
  getSaleCustomers,
  getSaleStoreId,
  holdSale,
  restoreHeldSale
} from '@services/api/sales/salesApi';
import type {
  HeldSale,
  HeldSaleDraft,
  SaleAddress,
  SaleInput,
  SaleLineInput,
  SaleOptions,
  SalePaymentType
} from '@services/api/sales/salesTypes';

type SaleProduct = SaleOptions['products'][number];
type CartLine = SaleLineInput & { stock: number };

const today = new Date().toISOString().slice(0, 10);
const emptyAddress: SaleAddress = {
  name: '',
  email: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  zip: '',
  country: ''
};

export function SalesCheckoutPage() {
  const { can } = useAccess();
  const { locale, t } = useI18n();
  const searchRef = useRef<HTMLInputElement>(null);
  const customerRequest = useRef(false);
  const categoryRequest = useRef(false);
  const submitting = useRef(false);
  const submission = useRef<{ payload: string; key: string } | null>(null);

  const canCreateSale = can('invoice_create_edit.create');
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
  const canViewStocks = can('product_stocks.view');
  const canViewCustomers = can('customers.view');
  const canViewWarehouses = can('warehouses.list');
  const canViewCategories = can('product_categories.view');
  const canViewProducts = can('products.view');
  const canEditBilling = can('invoice_create_edit.fields.billing_name.update');
  const canEditShipping = can('invoice_create_edit.fields.shipping_name.update');
  const canEditPaymentType = can('invoice_create_edit.fields.payment_type.update');
  const canEditPaid = can('invoice_create_edit.fields.total_paid.update');
  const canCreateCreditSale = can('invoice_create_edit.credit_sale.create');
  const canSearchProducts = can('invoice_create_edit.fields.product_picker_search.update');
  const canHoldSales =
    canManageItems && canEditQuantity && can('invoice_create_edit.cart.visibility.toggle');
  const canEditHoldDuration = can('invoice_create_edit.cart.duration.update');
  const paymentTypes = (['cash', 'card', 'bank'] as const).filter((type) => {
    if (type === 'cash') return can('invoice_create_edit.payment.cash.use');
    if (type === 'card') return can('invoice_create_edit.payment.card_to_card.use');
    return can('invoice_create_edit.payment.bank.use');
  });

  const [catalog, setCatalog] = useState<SaleProduct[]>([]);
  const [customers, setCustomers] = useState<SaleOptions['customers'] | null>(null);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerError, setCustomerError] = useState('');
  const [categoryData, setCategoryData] = useState<Awaited<
    ReturnType<typeof getSaleCategoryOptions>
  > | null>(null);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [categoryError, setCategoryError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [date, setDate] = useState(today);
  const [dueDate, setDueDate] = useState('');
  const [paymentType, setPaymentType] = useState<SalePaymentType>(paymentTypes[0] ?? 'cash');
  const [paid, setPaid] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [discountDraft, setDiscountDraft] = useState('0');
  const [creditSale, setCreditSale] = useState(false);
  const [delivery, setDelivery] = useState(false);
  const [notes, setNotes] = useState('');
  const [billing, setBilling] = useState<SaleAddress>({ ...emptyAddress });
  const [shipping, setShipping] = useState<SaleAddress & { printOnReceipt?: boolean }>({
    ...emptyAddress,
    printOnReceipt: false
  });
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [editingLineId, setEditingLineId] = useState<number | null>(null);
  const [reservationMinutes, setReservationMinutes] = useState('15');
  const [heldSales, setHeldSales] = useState<HeldSale[] | null>(null);
  const [heldOpen, setHeldOpen] = useState(false);
  const [heldLoading, setHeldLoading] = useState(false);
  const [holding, setHolding] = useState(false);
  const [restoringId, setRestoringId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCatalog = useCallback(async () => {
    if (!canCreateSale || !canViewStocks) return;
    setLoading(true);
    setLoadError('');
    try {
      const result = await getSaleCatalog(canViewWarehouses);
      setCatalog(result.products);
      setWarehouseId((current) => current || String(result.warehouseId || ''));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : String(error));
    } finally {
      setLoading(false);
    }
  }, [canCreateSale, canViewStocks, canViewWarehouses]);

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Hydrate the branch-scoped checkout catalog on entry.
    void loadCatalog();
  }, [loadCatalog]);

  async function loadCustomers() {
    if (!canEditCustomer || !canViewCustomers || customers || customerRequest.current) return;
    customerRequest.current = true;
    setCustomerLoading(true);
    setCustomerError('');
    try {
      setCustomers(await getSaleCustomers());
    } catch (error) {
      setCustomerError(error instanceof Error ? error.message : String(error));
    } finally {
      customerRequest.current = false;
      setCustomerLoading(false);
    }
  }

  async function loadCategories() {
    if (!canViewCategories || categoryData || categoryRequest.current) return;
    categoryRequest.current = true;
    setCategoryLoading(true);
    setCategoryError('');
    try {
      setCategoryData(
        await getSaleCategoryOptions(
          canViewProducts && catalog.some((product) => !product.categoryId)
        )
      );
    } catch (error) {
      setCategoryError(error instanceof Error ? error.message : String(error));
    } finally {
      categoryRequest.current = false;
      setCategoryLoading(false);
    }
  }

  const warehouseProducts = useMemo(
    () =>
      catalog
        .filter((product) => String(product.warehouseId) === warehouseId)
        .map((product) => {
          const metadata = categoryData?.products.get(product.productId);
          return metadata
            ? {
                ...product,
                imageUrl: product.imageUrl ?? metadata.imageUrl,
                categoryId: product.categoryId ?? metadata.categoryId
              }
            : product;
        }),
    [catalog, categoryData, warehouseId]
  );

  const products = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase(locale);
    return warehouseProducts.filter((product) => {
      if (categoryId !== 'all' && String(product.categoryId) !== categoryId) return false;
      if (!normalized) return true;
      return `${product.name} ${product.code} ${product.barcode}`
        .toLocaleLowerCase(locale)
        .includes(normalized);
    });
  }, [categoryId, locale, query, warehouseProducts]);

  const categoryOptions = useMemo(() => {
    const available = new Set(warehouseProducts.map((product) => product.categoryId));
    return (categoryData?.categories ?? []).filter((category) => available.has(category.id));
  }, [categoryData, warehouseProducts]);

  const quantities = useMemo(
    () => new Map(cart.map((item) => [item.productStockId, item.quantity])),
    [cart]
  );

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

  const refreshHeldSales = useCallback(
    async (showLoader = false) => {
      const storeId = getSaleStoreId();
      const selectedWarehouse = Number(warehouseId);
      if (!canHoldSales || !storeId || !selectedWarehouse) {
        setHeldSales([]);
        return;
      }
      if (showLoader) setHeldLoading(true);
      try {
        setHeldSales(await getHeldSales(storeId, selectedWarehouse));
      } catch (error) {
        if (showLoader) toast.error(error instanceof Error ? error.message : t('common.error'));
      } finally {
        if (showLoader) setHeldLoading(false);
      }
    },
    [canHoldSales, t, warehouseId]
  );

  function addProduct(product: SaleProduct) {
    if (!canManageItems || holding || submitting.current) return;
    setCart((current) => {
      const existing = current.find((item) => item.productStockId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast.error(t('sales.checkout.stockLimit'));
          return current;
        }
        return current.map((item) =>
          item.productStockId === product.id
            ? { ...item, quantity: Math.min(product.stock, item.quantity + 1) }
            : item
        );
      }
      return [
        ...current,
        {
          productStockId: product.id,
          productInfoId: product.infoId,
          productId: product.productId,
          productName: product.name,
          code: product.code,
          quantity: Math.min(product.stock, 1),
          unitPrice: product.price,
          discountPercent: 0,
          stock: product.stock
        }
      ];
    });
    if (!customerError) void loadCustomers();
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

  function handleSearchSubmit(event: React.FormEvent) {
    event.preventDefault();
    const normalized = query.trim().toLocaleLowerCase(locale);
    if (!normalized) return;
    const exact = warehouseProducts.find(
      (product) =>
        product.barcode.toLocaleLowerCase(locale) === normalized ||
        product.code.toLocaleLowerCase(locale) === normalized
    );
    if (exact) {
      addProduct(exact);
      setQuery('');
      searchRef.current?.focus();
    }
  }

  function resetSale() {
    submission.current = null;
    setCart([]);
    setQuery('');
    setCustomerId('');
    setDate(today);
    setDueDate('');
    setPaid('');
    setDiscountPercent(0);
    setDiscountDraft('0');
    setCreditSale(false);
    setDelivery(false);
    setNotes('');
    setBilling({ ...emptyAddress });
    setShipping({ ...emptyAddress, printOnReceipt: false });
    setPaymentType(paymentTypes[0] ?? 'cash');
  }

  function saleDraft(): HeldSaleDraft {
    return {
      customerId: Number(customerId) || 0,
      warehouseId: Number(warehouseId),
      items: cart,
      date,
      dueDate,
      discountPercent,
      paid: paidAmount,
      paymentType,
      creditSale,
      delivery,
      notes,
      billing,
      shipping
    };
  }

  async function holdCurrentSale() {
    const storeId = getSaleStoreId();
    if (!canHoldSales || !storeId || !warehouseId || cart.length === 0) return;
    const customerName =
      customers?.find((customer) => String(customer.id) === customerId)?.name ?? '';
    setHolding(true);
    try {
      const held = await holdSale(
        storeId,
        saleDraft(),
        customerName,
        total,
        canEditHoldDuration ? Number(reservationMinutes) : undefined
      );
      resetSale();
      setHeldSales((current) => current && [held, ...current]);
      toast.success(t('sales.checkout.heldSuccess'));
      searchRef.current?.focus();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    } finally {
      setHolding(false);
    }
  }

  function applyHeldDraft(draft: HeldSaleDraft) {
    const availableProducts = new Map(catalog.map((product) => [product.id, product]));
    setWarehouseId(String(draft.warehouseId));
    setCustomerId(draft.customerId ? String(draft.customerId) : '');
    setCart(
      draft.items.map((item) => ({
        ...item,
        stock: item.stock || availableProducts.get(item.productStockId)?.stock || item.quantity
      }))
    );
    setDate(draft.date || today);
    setDueDate(draft.dueDate);
    setDiscountPercent(draft.discountPercent);
    setDiscountDraft(String(draft.discountPercent));
    setPaid(draft.paid ? String(draft.paid) : '');
    setPaymentType(
      paymentTypes.includes(draft.paymentType) ? draft.paymentType : (paymentTypes[0] ?? 'cash')
    );
    setCreditSale(draft.creditSale);
    setDelivery(draft.delivery);
    setNotes(draft.notes);
    setBilling(draft.billing);
    setShipping(draft.shipping);
  }

  async function continueHeldSale(sale: HeldSale) {
    if (cart.length) {
      toast.error(t('sales.checkout.holdCurrentFirst'));
      return;
    }
    setRestoringId(sale.id);
    try {
      applyHeldDraft(await restoreHeldSale(sale));
      setHeldOpen(false);
      await refreshHeldSales();
      toast.success(t('sales.checkout.restoredSuccess'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
      await refreshHeldSales();
    } finally {
      setRestoringId('');
    }
  }

  async function removeHeldSale(sale: HeldSale) {
    setDeletingId(sale.id);
    try {
      await deleteHeldSale(sale);
      await refreshHeldSales();
      toast.success(t('sales.checkout.deletedHeld'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
      await refreshHeldSales();
    } finally {
      setDeletingId('');
    }
  }

  function applyDiscount() {
    const value = Math.min(100, Math.max(0, Number(discountDraft) || 0));
    setDiscountPercent(value);
    setDiscountDraft(String(value));
    setDiscountOpen(false);
  }

  function openPayment() {
    if (!cart.length || holding || submitting.current) return;
    if (!paid && !creditSale) setPaid(total.toFixed(2));
    setPaymentOpen(true);
    if (!customerError) void loadCustomers();
  }

  async function completeSale() {
    if (submitting.current) return;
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
      deliveryStatus: canEditDelivery && delivery ? 'delivered' : 'pending',
      ...(canEditBilling ? { billing } : {}),
      ...(canEditShipping ? { shipping } : {})
    };

    const serialized = JSON.stringify(payload);
    if (submission.current?.payload !== serialized) {
      submission.current = { payload: serialized, key: crypto.randomUUID() };
    }
    submitting.current = true;
    setSaving(true);
    try {
      await createSale(payload, submission.current.key);
      const soldQuantities = new Map(
        payload.items.map((item) => [item.productStockId, item.quantity])
      );
      setCatalog((current) =>
        current
          .map((product) =>
            soldQuantities.has(product.id)
              ? { ...product, stock: product.stock - (soldQuantities.get(product.id) ?? 0) }
              : product
          )
          .filter((product) => product.stock > 0)
      );
      resetSale();
      setPaymentOpen(false);
      toast.success(t('sales.created'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  if (!canCreateSale) {
    return (
      <PageContainer pageTitle={t('sales.checkout.title')} access={false}>
        {null}
      </PageContainer>
    );
  }

  return (
    <PageContainer scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col overflow-y-auto xl:overflow-hidden'>
        <div className='grid min-h-[48rem] flex-1 gap-3 xl:min-h-0 xl:grid-cols-[minmax(0,1.5fr)_minmax(27rem,1fr)]'>
          <Card className='min-h-0 gap-0 py-0'>
            <CardHeader className='border-b py-4'>
              <div className='grid gap-3 md:grid-cols-[minmax(0,1fr)_20rem]'>
                <form onSubmit={handleSearchSubmit} className='relative'>
                  <Icons.search className='absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
                  <Input
                    ref={searchRef}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    className='h-11 pr-11 pl-9'
                    placeholder={t('sales.checkout.searchPlaceholder')}
                    disabled={!canManageItems || !canSearchProducts || !canViewStocks}
                    autoFocus
                  />
                  <Button
                    type='submit'
                    variant='ghost'
                    size='icon-sm'
                    className='absolute top-1/2 right-2 -translate-y-1/2 text-primary'
                    aria-label={t('sales.checkout.barcodeSearch')}
                    disabled={!canManageItems || !canSearchProducts || !canViewStocks || loading}
                  >
                    <Icons.barcode />
                  </Button>
                </form>
                <Select
                  value={categoryId}
                  disabled={!canViewCategories || !catalog.length}
                  onOpenChange={(open) => {
                    if (open) void loadCategories();
                  }}
                  onValueChange={(value) => value && setCategoryId(value)}
                >
                  <SelectTrigger className='h-11 w-full'>
                    <SelectValue>
                      {categoryId === 'all'
                        ? t('sales.checkout.allCategories')
                        : (categoryOptions.find((category) => String(category.id) === categoryId)
                            ?.name ?? t('sales.checkout.allCategories'))}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value='all'>{t('sales.checkout.allCategories')}</SelectItem>
                      {categoryLoading ? (
                        <SelectItem value='loading' disabled>
                          {t('common.loading')}
                        </SelectItem>
                      ) : null}
                      {categoryError ? (
                        <SelectItem value='error' disabled>
                          {categoryError}
                        </SelectItem>
                      ) : null}
                      {categoryOptions.map((category) => (
                        <SelectItem key={category.id} value={String(category.id)}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className='min-h-0 flex-1 py-4'>
              <ScrollArea className='h-full pr-3'>
                {!canViewStocks ? (
                  <p role='status' className='p-6 text-sm text-muted-foreground'>
                    {t('common.noAccess')}
                  </p>
                ) : loading ? (
                  <div
                    role='status'
                    className='flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground'
                  >
                    <Spinner className='size-4' />
                    {t('common.loading')}
                  </div>
                ) : loadError ? (
                  <div className='space-y-3 p-6'>
                    <p role='alert' className='text-sm text-destructive'>
                      {loadError}
                    </p>
                    <Button variant='outline' onClick={() => void loadCatalog()}>
                      {t('common.tryAgain')}
                    </Button>
                  </div>
                ) : products.length ? (
                  <div className='grid gap-3 sm:grid-cols-2 2xl:grid-cols-3 3xl:grid-cols-4'>
                    {products.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        quantity={quantities.get(product.id) ?? 0}
                        onAdd={() => addProduct(product)}
                        disabled={!canManageItems || holding || saving}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyProducts />
                )}
              </ScrollArea>
            </CardContent>
          </Card>

          <Card className='min-h-0 gap-0 py-0'>
            <CardHeader className='border-b py-3'>
              <div className='flex items-center justify-between gap-3'>
                <CardTitle>{t('sales.checkout.orderTitle')}</CardTitle>
                {canHoldSales ? (
                  <Button
                    variant='outline'
                    size='icon-lg'
                    className='relative'
                    aria-label={t('sales.checkout.heldSales')}
                    disabled={!warehouseId}
                    onClick={() => {
                      setHeldOpen(true);
                      void refreshHeldSales(true);
                    }}
                  >
                    <Icons.purchases />
                    {heldSales ? (
                      <span className='absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-primary px-1 text-center text-[0.65rem] leading-5 text-primary-foreground'>
                        {heldSales.length}
                      </span>
                    ) : null}
                  </Button>
                ) : null}
              </div>
              <div className='mt-2 flex items-center justify-between gap-3 border-t border-dashed pt-3 text-xs text-muted-foreground'>
                <span>
                  {t('sales.checkout.cartSummary', {
                    products: cart.length,
                    quantity: itemCount
                  })}
                </span>
                {canHoldSales && cart.length ? (
                  <Button
                    variant='secondary'
                    size='sm'
                    disabled={holding}
                    onClick={() => void holdCurrentSale()}
                  >
                    {holding ? <Spinner /> : <Icons.pause data-icon='inline-start' />}
                    {t('sales.checkout.holdSale')}
                  </Button>
                ) : null}
              </div>
            </CardHeader>

            {canHoldSales && canEditHoldDuration && cart.length ? (
              <div className='border-b px-4 py-3'>
                <div className='flex items-center gap-3'>
                  <FieldLabel className='shrink-0'>{t('sales.checkout.reserveMinutes')}</FieldLabel>
                  <Select
                    value={reservationMinutes}
                    onValueChange={(value) => value && setReservationMinutes(value)}
                  >
                    <SelectTrigger className='w-24'>
                      <SelectValue>{reservationMinutes}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {[15, 30, 60, 120].map((minutes) => (
                          <SelectItem key={minutes} value={String(minutes)}>
                            {minutes}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <p className='mt-1 text-[0.7rem] text-muted-foreground'>
                  {t('sales.checkout.reserveHint')}
                </p>
              </div>
            ) : null}

            <CardContent className='flex min-h-0 flex-1 flex-col gap-3 py-3'>
              <div className='rounded-xl border px-3 py-2 text-xs text-muted-foreground'>
                {date}
              </div>
              <div className='grid grid-cols-[minmax(0,1fr)_5.5rem_4.5rem_5.5rem] gap-2 border-b px-2 pb-2 text-[0.7rem] text-muted-foreground'>
                <span>{t('sales.product')}</span>
                <span>{t('sales.price')}</span>
                <span>{t('sales.quantity')}</span>
                <span className='text-right'>{t('sales.total')}</span>
              </div>
              <ScrollArea className='min-h-40 flex-1 pr-2'>
                {cart.length ? (
                  <div className='space-y-1'>
                    {cart.map((item) => (
                      <ReceiptRow
                        key={item.productStockId}
                        item={item}
                        canEditQuantity={canEditQuantity}
                        onChange={(patch) => updateLine(item.productStockId, patch)}
                        onEdit={() => setEditingLineId(item.productStockId)}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyCart />
                )}
              </ScrollArea>

              <button
                type='button'
                className='flex w-full items-center justify-between border-y border-dashed px-1 py-3 text-left text-xs text-muted-foreground transition-colors hover:text-foreground'
                onClick={() => setInvoiceOpen(true)}
              >
                {t('sales.checkout.additionalInfo')}
                <Icons.chevronRight className='size-4' />
              </button>

              {discountPercent > 0 ? (
                <div className='flex items-center justify-between text-xs text-muted-foreground'>
                  <span>{t('sales.discount')}</span>
                  <span>-{formatCurrency(locale, discountAmount)}</span>
                </div>
              ) : null}
              <div className='flex items-center justify-between rounded-xl border bg-muted/30 px-3 py-3'>
                <span className='font-semibold'>{t('sales.total')}</span>
                <span className='text-xl font-semibold text-primary tabular-nums'>
                  {formatCurrency(locale, total)}
                </span>
              </div>
            </CardContent>

            <CardFooter className='gap-0 p-0'>
              <Button
                size='lg'
                className='h-12 flex-1 rounded-none border-0'
                disabled={cart.length === 0 || paymentTypes.length === 0 || holding || saving}
                onClick={openPayment}
              >
                <Icons.billing data-icon='inline-start' />
                {t('sales.checkout.payment')}
                <Icons.chevronDown data-icon='inline-end' />
              </Button>
              {canApplyGlobalDiscount ? (
                <Popover open={discountOpen} onOpenChange={setDiscountOpen}>
                  <PopoverTrigger
                    render={
                      <Button
                        size='lg'
                        className='h-12 rounded-none border-l border-primary-foreground/20 px-4'
                        aria-label={t('sales.checkout.moreActions')}
                      />
                    }
                  >
                    <Icons.dots />
                  </PopoverTrigger>
                  <PopoverContent align='end' side='top' className='w-80 gap-4 p-4'>
                    <PopoverHeader>
                      <PopoverTitle>{t('sales.checkout.discountTitle')}</PopoverTitle>
                    </PopoverHeader>
                    <LabeledInput
                      label={t('sales.discountPercent')}
                      type='number'
                      min={0}
                      max={100}
                      step='0.01'
                      value={discountDraft}
                      onChange={setDiscountDraft}
                    />
                    <p className='text-xs text-muted-foreground'>
                      {t('sales.checkout.discountHint')}
                    </p>
                    <div className='space-y-2 rounded-lg bg-muted/50 p-3 text-xs'>
                      <SummaryRow
                        label={t('sales.discount')}
                        value={`- ${formatCurrency(locale, subtotal * (Math.min(100, Math.max(0, Number(discountDraft) || 0)) / 100))}`}
                      />
                      <SummaryRow
                        label={t('sales.checkout.newTotal')}
                        value={formatCurrency(
                          locale,
                          subtotal *
                            (1 - Math.min(100, Math.max(0, Number(discountDraft) || 0)) / 100)
                        )}
                      />
                    </div>
                    <div className='grid grid-cols-2 gap-2'>
                      <Button variant='outline' onClick={() => setDiscountOpen(false)}>
                        {t('common.cancel')}
                      </Button>
                      <Button onClick={applyDiscount}>{t('common.apply')}</Button>
                    </div>
                  </PopoverContent>
                </Popover>
              ) : null}
            </CardFooter>
          </Card>
        </div>
      </div>

      <HeldSalesDialog
        open={heldOpen}
        onOpenChange={setHeldOpen}
        sales={heldSales ?? []}
        loading={heldLoading}
        restoringId={restoringId}
        deletingId={deletingId}
        onContinue={(sale) => void continueHeldSale(sale)}
        onDelete={(sale) => void removeHeldSale(sale)}
      />

      <InvoiceInfoDialog
        open={invoiceOpen}
        onOpenChange={setInvoiceOpen}
        date={date}
        dueDate={dueDate}
        notes={notes}
        delivery={delivery}
        billing={billing}
        shipping={shipping}
        canEditDate={canEditDate}
        canEditDueDate={canEditDueDate}
        canEditNotes={canEditNotes}
        canEditDelivery={canEditDelivery}
        canEditBilling={canEditBilling}
        canEditShipping={canEditShipping}
        onDateChange={setDate}
        onDueDateChange={setDueDate}
        onNotesChange={setNotes}
        onDeliveryChange={setDelivery}
        onBillingChange={setBilling}
        onShippingChange={setShipping}
      />

      <CartLineDialog
        item={cart.find((item) => item.productStockId === editingLineId) ?? null}
        open={editingLineId !== null}
        canEditPrice={canEditPrice}
        canEditQuantity={canEditQuantity}
        canEditDiscount={canApplyLineDiscount}
        canRemove={canManageItems}
        onOpenChange={(open) => {
          if (!open) setEditingLineId(null);
        }}
        onChange={(patch) => {
          if (editingLineId !== null) updateLine(editingLineId, patch);
        }}
        onRemove={() => {
          if (editingLineId === null) return;
          setCart((current) => current.filter((line) => line.productStockId !== editingLineId));
          setEditingLineId(null);
        }}
      />

      <PaymentDialog
        open={paymentOpen}
        onOpenChange={(open) => {
          if (!submitting.current) setPaymentOpen(open);
        }}
        customerId={customerId}
        customers={customers ?? []}
        customerLoading={customerLoading}
        customerError={customerError}
        onRetryCustomers={() => void loadCustomers()}
        returnFocus={searchRef}
        paymentTypes={paymentTypes}
        paymentType={paymentType}
        paid={paid}
        creditSale={creditSale}
        dueDate={dueDate}
        total={total}
        debt={debt}
        change={change}
        saving={saving}
        canEditCustomer={canEditCustomer && canViewCustomers}
        canEditPaymentType={canEditPaymentType}
        canEditPaid={canEditPaid}
        canCreateCreditSale={canCreateCreditSale}
        canEditDueDate={canEditDueDate}
        onCustomerChange={setCustomerId}
        onPaymentTypeChange={setPaymentType}
        onPaidChange={setPaid}
        onCreditSaleChange={setCreditSale}
        onDueDateChange={setDueDate}
        onComplete={() => void completeSale()}
      />
    </PageContainer>
  );
}

function ProductCard({
  product,
  quantity,
  disabled,
  onAdd
}: {
  product: SaleProduct;
  quantity: number;
  disabled: boolean;
  onAdd: () => void;
}) {
  const { locale, t } = useI18n();
  return (
    <button
      type='button'
      className='group overflow-hidden rounded-xl border bg-background text-left outline-none transition-[border-color,box-shadow,translate] hover:-translate-y-0.5 hover:border-primary hover:shadow-sm focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:translate-none disabled:pointer-events-none disabled:opacity-50'
      disabled={disabled}
      onClick={onAdd}
    >
      <div className='relative grid h-32 place-items-center bg-muted/40'>
        {product.imageUrl ? (
          <img src={product.imageUrl} alt='' className='size-full object-contain p-4' />
        ) : (
          <span className='flex size-14 items-center justify-center rounded-2xl border bg-background text-muted-foreground'>
            <Icons.product className='size-7' />
          </span>
        )}
        {quantity > 0 ? (
          <Badge className='absolute top-2 right-2 gap-1'>
            <Icons.check className='size-3' /> {quantity}
          </Badge>
        ) : null}
      </div>
      <div className='p-3'>
        <p className='line-clamp-2 min-h-10 font-medium'>{product.name}</p>
        <p className='mt-1 truncate text-xs text-muted-foreground'>
          {product.code || t('common.notAvailable')}
        </p>
        <div className='mt-3 flex items-end justify-between gap-2'>
          <div>
            <p className='font-semibold text-primary tabular-nums'>
              {formatCurrency(locale, product.price)}
            </p>
            <p className='text-[0.7rem] text-muted-foreground'>
              {product.stock} {t('sales.checkout.inStock')}
            </p>
          </div>
          <span className='flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-transform group-hover:scale-105'>
            <Icons.add className='size-4' />
          </span>
        </div>
      </div>
    </button>
  );
}

function ReceiptRow({
  item,
  canEditQuantity,
  onChange,
  onEdit
}: {
  item: CartLine;
  canEditQuantity: boolean;
  onChange: (patch: Partial<CartLine>) => void;
  onEdit: () => void;
}) {
  const { locale, t } = useI18n();
  const total = item.unitPrice * item.quantity * (1 - item.discountPercent / 100);
  return (
    <div
      role='button'
      tabIndex={0}
      className='grid cursor-pointer grid-cols-[minmax(0,1fr)_5.5rem_4.5rem_5.5rem] items-center gap-2 rounded-lg bg-muted/30 px-2 py-2 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring'
      onClick={onEdit}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') onEdit();
      }}
    >
      <div className='min-w-0'>
        <p className='truncate text-sm font-semibold'>{item.productName}</p>
        <p className='truncate text-[0.65rem] text-muted-foreground'>
          {t('sales.checkout.code')}: {item.code || t('common.notAvailable')}
        </p>
        {item.discountPercent > 0 ? (
          <p className='mt-1 text-[0.65rem] text-primary'>
            {t('sales.discount')}: {item.discountPercent}%
          </p>
        ) : null}
      </div>
      <div className='text-xs tabular-nums'>
        <p className='font-semibold'>{formatCurrency(locale, item.unitPrice)}</p>
        <p className='text-[0.65rem] text-muted-foreground'>/ {t('sales.checkout.unit')}</p>
      </div>
      <Input
        className='h-8 px-2 text-center text-xs'
        type='number'
        min={0.0001}
        max={item.stock}
        step='0.0001'
        value={item.quantity}
        disabled={!canEditQuantity}
        aria-label={t('sales.quantity')}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => onChange({ quantity: Number(event.target.value) })}
      />
      <span className='text-right text-xs font-semibold tabular-nums'>
        {formatCurrency(locale, total)}
      </span>
    </div>
  );
}

function CartLineDialog({
  item,
  open,
  canEditPrice,
  canEditQuantity,
  canEditDiscount,
  canRemove,
  onOpenChange,
  onChange,
  onRemove
}: {
  item: CartLine | null;
  open: boolean;
  canEditPrice: boolean;
  canEditQuantity: boolean;
  canEditDiscount: boolean;
  canRemove: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (patch: Partial<CartLine>) => void;
  onRemove: () => void;
}) {
  const { locale, t } = useI18n();
  if (!item) return null;
  const total = item.unitPrice * item.quantity * (1 - item.discountPercent / 100);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='gap-0 overflow-hidden p-0 sm:max-w-xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{item.productName}</DialogTitle>
          <DialogDescription>
            {t('sales.checkout.code')}: {item.code || t('common.notAvailable')}
          </DialogDescription>
        </DialogHeader>
        <div className='space-y-5 p-6'>
          <div className='flex items-center justify-between rounded-xl bg-muted/40 p-4'>
            <div>
              <p className='text-sm text-muted-foreground'>{t('sales.total')}</p>
              <p className='text-xl font-semibold text-primary'>{formatCurrency(locale, total)}</p>
            </div>
            {canRemove ? (
              <Button variant='destructive' size='sm' onClick={onRemove}>
                <Icons.trash data-icon='inline-start' />
                {t('common.remove')}
              </Button>
            ) : null}
          </div>
          <div className='grid gap-4 sm:grid-cols-2'>
            <LabeledInput
              label={t('sales.price')}
              type='number'
              min={0}
              step='0.01'
              value={String(item.unitPrice)}
              disabled={!canEditPrice}
              onChange={(value) => onChange({ unitPrice: Number(value) })}
            />
            <div className='space-y-2'>
              <FieldLabel>{t('sales.quantity')}</FieldLabel>
              <div className='grid grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  size='icon'
                  disabled={!canEditQuantity || item.quantity <= 0.0001}
                  onClick={() => onChange({ quantity: Math.max(0.0001, item.quantity - 1) })}
                >
                  <Icons.minus />
                </Button>
                <Input
                  className='text-center'
                  type='number'
                  min={0.0001}
                  max={item.stock}
                  step='0.0001'
                  value={item.quantity}
                  disabled={!canEditQuantity}
                  onChange={(event) => onChange({ quantity: Number(event.target.value) })}
                />
                <Button
                  type='button'
                  variant='outline'
                  size='icon'
                  disabled={!canEditQuantity || item.quantity >= item.stock}
                  onClick={() => onChange({ quantity: Math.min(item.stock, item.quantity + 1) })}
                >
                  <Icons.add />
                </Button>
              </div>
            </div>
          </div>
          {canEditDiscount ? (
            <LabeledInput
              label={t('sales.discountPercent')}
              type='number'
              min={0}
              max={100}
              step='0.01'
              value={String(item.discountPercent)}
              onChange={(value) => onChange({ discountPercent: Number(value) })}
            />
          ) : null}
        </div>
        <DialogFooter className='m-0 rounded-none border-t px-6 py-4'>
          <Button onClick={() => onOpenChange(false)}>
            <Icons.check data-icon='inline-start' />
            {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function HeldSalesDialog({
  open,
  onOpenChange,
  sales,
  loading,
  restoringId,
  deletingId,
  onContinue,
  onDelete
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sales: HeldSale[];
  loading: boolean;
  restoringId: string;
  deletingId: string;
  onContinue: (sale: HeldSale) => void;
  onDelete: (sale: HeldSale) => void;
}) {
  const { locale, t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-2xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <div className='flex items-center gap-3'>
            <span className='flex size-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600'>
              <Icons.clock className='size-5' />
            </span>
            <div>
              <DialogTitle>{t('sales.checkout.heldSales')}</DialogTitle>
              <DialogDescription>
                {t('sales.checkout.heldCount', { count: sales.length })}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <ScrollArea className='max-h-[65dvh] p-4'>
          {loading ? (
            <div className='grid min-h-36 place-items-center'>
              <Spinner />
            </div>
          ) : sales.length ? (
            <div className='space-y-3 pr-3'>
              {sales.map((sale) => (
                <article
                  key={sale.id}
                  className='flex flex-wrap items-center gap-3 rounded-xl border p-4'
                >
                  <span className='flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary'>
                    <Icons.user />
                  </span>
                  <div className='min-w-0 flex-1'>
                    <p className='truncate font-medium'>
                      {sale.customerName || t('sales.checkout.customerNotSelected')}
                    </p>
                    <p className='text-xs text-muted-foreground'>
                      {new Date(sale.createdAt).toLocaleString(locale)} ·{' '}
                      {t('sales.checkout.cartSummary', {
                        products: sale.itemCount,
                        quantity: sale.itemCount
                      })}
                    </p>
                    <p className='mt-1 text-xs font-semibold tabular-nums'>
                      {formatCurrency(locale, sale.total)}
                    </p>
                  </div>
                  <Button
                    variant='secondary'
                    disabled={!sale.canRestore || Boolean(restoringId) || Boolean(deletingId)}
                    onClick={() => onContinue(sale)}
                  >
                    {restoringId === sale.id ? (
                      <Spinner />
                    ) : (
                      <Icons.play data-icon='inline-start' />
                    )}
                    {t('sales.checkout.continueSale')}
                  </Button>
                  <Button
                    variant='destructive'
                    size='icon'
                    disabled={Boolean(restoringId) || Boolean(deletingId)}
                    aria-label={t('product.action.delete')}
                    onClick={() => onDelete(sale)}
                  >
                    {deletingId === sale.id ? <Spinner /> : <Icons.trash />}
                  </Button>
                </article>
              ))}
            </div>
          ) : (
            <div className='grid min-h-44 place-items-center text-center'>
              <div>
                <Icons.clock className='mx-auto size-9 text-muted-foreground/60' />
                <p className='mt-3 font-medium'>{t('sales.checkout.noHeldSales')}</p>
              </div>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

function InvoiceInfoDialog({
  open,
  onOpenChange,
  date,
  dueDate,
  notes,
  delivery,
  billing,
  shipping,
  canEditDate,
  canEditDueDate,
  canEditNotes,
  canEditDelivery,
  canEditBilling,
  canEditShipping,
  onDateChange,
  onDueDateChange,
  onNotesChange,
  onDeliveryChange,
  onBillingChange,
  onShippingChange
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: string;
  dueDate: string;
  notes: string;
  delivery: boolean;
  billing: SaleAddress;
  shipping: SaleAddress & { printOnReceipt?: boolean };
  canEditDate: boolean;
  canEditDueDate: boolean;
  canEditNotes: boolean;
  canEditDelivery: boolean;
  canEditBilling: boolean;
  canEditShipping: boolean;
  onDateChange: (value: string) => void;
  onDueDateChange: (value: string) => void;
  onNotesChange: (value: string) => void;
  onDeliveryChange: (value: boolean) => void;
  onBillingChange: (value: SaleAddress) => void;
  onShippingChange: (value: SaleAddress & { printOnReceipt?: boolean }) => void;
}) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid h-[calc(100dvh-2rem)] max-h-[52rem] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-4xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('sales.checkout.invoiceInfo')}</DialogTitle>
          <DialogDescription>{t('sales.checkout.invoiceInfoDescription')}</DialogDescription>
        </DialogHeader>
        <ScrollArea className='min-h-0'>
          <div className='space-y-5 p-6 pr-8'>
            <div className='grid gap-4 md:grid-cols-[12rem_minmax(0,1fr)]'>
              <LabeledInput
                label={t('sales.date')}
                type='date'
                value={date}
                disabled={!canEditDate}
                onChange={onDateChange}
              />
              {canEditNotes ? (
                <Field>
                  <FieldLabel htmlFor='sale-notes'>{t('sales.note')}</FieldLabel>
                  <Textarea
                    id='sale-notes'
                    rows={3}
                    maxLength={200}
                    value={notes}
                    onChange={(event) => onNotesChange(event.target.value)}
                  />
                </Field>
              ) : null}
            </div>
            <div className='grid gap-4 md:grid-cols-2'>
              {canEditDueDate ? (
                <LabeledInput
                  label={t('sales.dueDate')}
                  type='date'
                  min={date}
                  value={dueDate}
                  onChange={onDueDateChange}
                />
              ) : null}
              {canEditDelivery ? (
                <div className='flex items-center justify-between rounded-xl border p-4'>
                  <div>
                    <p className='font-medium'>{t('sales.deliver')}</p>
                    <p className='text-xs text-muted-foreground'>
                      {t('sales.checkout.deliveryDescription')}
                    </p>
                  </div>
                  <Switch checked={delivery} onCheckedChange={onDeliveryChange} />
                </div>
              ) : null}
            </div>
            {canEditBilling ? (
              <AddressSection
                title={t('sales.checkout.billingInfo')}
                value={billing}
                onChange={onBillingChange}
              />
            ) : null}
            {canEditShipping ? (
              <AddressSection
                title={t('sales.checkout.shippingInfo')}
                value={shipping}
                onChange={(value) => onShippingChange({ ...shipping, ...value })}
                extra={
                  <div className='flex items-center gap-2 text-xs'>
                    <Switch
                      checked={shipping.printOnReceipt === true}
                      onCheckedChange={(value) =>
                        onShippingChange({ ...shipping, printOnReceipt: value })
                      }
                    />
                    {t('sales.checkout.printShipping')}
                  </div>
                }
              />
            ) : null}
          </div>
        </ScrollArea>
        <DialogFooter className='m-0 rounded-none px-6 py-4'>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button onClick={() => onOpenChange(false)}>
            <Icons.check data-icon='inline-start' />
            {t('sales.checkout.applyInfo')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PaymentDialog({
  open,
  onOpenChange,
  customerId,
  customers,
  customerLoading,
  customerError,
  onRetryCustomers,
  returnFocus,
  paymentTypes,
  paymentType,
  paid,
  creditSale,
  dueDate,
  total,
  debt,
  change,
  saving,
  canEditCustomer,
  canEditPaymentType,
  canEditPaid,
  canCreateCreditSale,
  canEditDueDate,
  onCustomerChange,
  onPaymentTypeChange,
  onPaidChange,
  onCreditSaleChange,
  onDueDateChange,
  onComplete
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerId: string;
  customers: SaleOptions['customers'];
  customerLoading: boolean;
  customerError: string;
  onRetryCustomers: () => void;
  returnFocus: React.RefObject<HTMLInputElement | null>;
  paymentTypes: SalePaymentType[];
  paymentType: SalePaymentType;
  paid: string;
  creditSale: boolean;
  dueDate: string;
  total: number;
  debt: number;
  change: number;
  saving: boolean;
  canEditCustomer: boolean;
  canEditPaymentType: boolean;
  canEditPaid: boolean;
  canCreateCreditSale: boolean;
  canEditDueDate: boolean;
  onCustomerChange: (value: string) => void;
  onPaymentTypeChange: (value: SalePaymentType) => void;
  onPaidChange: (value: string) => void;
  onCreditSaleChange: (value: boolean) => void;
  onDueDateChange: (value: string) => void;
  onComplete: () => void;
}) {
  const { locale, t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        finalFocus={returnFocus}
        className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl'
      >
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('sales.checkout.payment')}</DialogTitle>
          <DialogDescription>{t('sales.checkout.paymentDescription')}</DialogDescription>
        </DialogHeader>
        <ScrollArea className='max-h-[65dvh]'>
          <div className='space-y-5 p-6 pr-8'>
            <Field>
              <FieldLabel>{t('sales.customer')}</FieldLabel>
              <Select
                value={customerId}
                disabled={!canEditCustomer || saving || customerLoading || !!customerError}
                onValueChange={(value) => value && onCustomerChange(value)}
              >
                <SelectTrigger className='w-full'>
                  <SelectValue placeholder={t('sales.checkout.selectCustomer')}>
                    {customerLoading
                      ? t('common.loading')
                      : (customers.find((customer) => String(customer.id) === customerId)?.name ??
                        t('sales.checkout.selectCustomer'))}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {customers.map((customer) => (
                      <SelectItem key={customer.id} value={String(customer.id)}>
                        {customer.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {customerError ? (
                <div className='flex flex-wrap items-center gap-2'>
                  <p role='alert' className='text-sm text-destructive'>
                    {customerError}
                  </p>
                  <Button variant='outline' size='sm' onClick={onRetryCustomers}>
                    {t('common.tryAgain')}
                  </Button>
                </div>
              ) : null}
            </Field>
            <div className='grid grid-cols-3 gap-2'>
              {paymentTypes.map((type) => (
                <button
                  key={type}
                  type='button'
                  data-active={paymentType === type}
                  className='rounded-xl border px-3 py-4 text-sm font-medium transition-colors hover:bg-muted/50 data-[active=true]:border-primary data-[active=true]:bg-primary/10 data-[active=true]:text-primary'
                  disabled={saving || !canEditPaymentType}
                  onClick={() => onPaymentTypeChange(type)}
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
              disabled={saving || !canEditPaid}
              onChange={onPaidChange}
            />
            {canCreateCreditSale ? (
              <div className='flex items-center justify-between rounded-xl border p-4'>
                <div>
                  <p className='font-medium'>{t('sales.creditSale')}</p>
                  <p className='text-xs text-muted-foreground'>
                    {t('sales.creditSaleDescription')}
                  </p>
                </div>
                <Switch
                  checked={creditSale}
                  disabled={saving}
                  onCheckedChange={onCreditSaleChange}
                />
              </div>
            ) : null}
            {creditSale && canEditDueDate ? (
              <LabeledInput
                label={t('sales.dueDate')}
                type='date'
                min={today}
                value={dueDate}
                disabled={saving}
                onChange={onDueDateChange}
              />
            ) : null}
            <div className='space-y-3 rounded-xl bg-muted/40 p-4'>
              <SummaryRow label={t('sales.total')} value={formatCurrency(locale, total)} />
              <SummaryRow label={t('sales.debt')} value={formatCurrency(locale, debt)} />
              <SummaryRow label={t('sales.change')} value={formatCurrency(locale, change)} />
            </div>
          </div>
        </ScrollArea>
        <DialogFooter className='m-0 rounded-none px-6 py-4'>
          <Button variant='outline' disabled={saving} onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            disabled={
              saving ||
              customerLoading ||
              !!customerError ||
              !customerId ||
              paymentTypes.length === 0
            }
            onClick={onComplete}
          >
            {saving ? <Spinner /> : <Icons.check data-icon='inline-start' />}
            {t('sales.completeSale')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AddressSection({
  title,
  value,
  onChange,
  extra
}: {
  title: string;
  value: SaleAddress;
  onChange: (value: SaleAddress) => void;
  extra?: React.ReactNode;
}) {
  const { t } = useI18n();
  const update = (field: keyof SaleAddress, next: string) => onChange({ ...value, [field]: next });
  return (
    <section className='space-y-4 rounded-xl border bg-muted/15 p-4'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <h3 className='font-medium'>{title}</h3>
        {extra}
      </div>
      <div className='grid gap-4 md:grid-cols-3'>
        <LabeledInput
          label={t('sales.checkout.address.name')}
          value={value.name}
          onChange={(next) => update('name', next)}
        />
        <LabeledInput
          label={t('sales.checkout.address.phone')}
          value={value.phone}
          onChange={(next) => update('phone', next)}
        />
        <LabeledInput
          label={t('sales.checkout.address.email')}
          type='email'
          value={value.email}
          onChange={(next) => update('email', next)}
        />
        <div className='md:col-span-2'>
          <LabeledInput
            label={t('sales.checkout.address.address')}
            value={value.addressLine1}
            onChange={(next) => update('addressLine1', next)}
          />
        </div>
        <LabeledInput
          label={t('sales.checkout.address.city')}
          value={value.city}
          onChange={(next) => update('city', next)}
        />
        <LabeledInput
          label={t('sales.checkout.address.country')}
          value={value.country}
          onChange={(next) => update('country', next)}
        />
      </div>
    </section>
  );
}

function EmptyProducts() {
  const { t } = useI18n();
  return (
    <div className='grid min-h-72 place-items-center text-center'>
      <div>
        <Icons.search className='mx-auto size-10 text-muted-foreground/60' />
        <p className='mt-3 font-medium'>{t('sales.checkout.noProducts')}</p>
        <p className='mt-1 text-sm text-muted-foreground'>
          {t('sales.checkout.noProductsDescription')}
        </p>
      </div>
    </div>
  );
}

function EmptyCart() {
  const { t } = useI18n();
  return (
    <div className='grid min-h-44 place-items-center text-center'>
      <div>
        <Icons.purchases className='mx-auto size-9 text-muted-foreground/60' />
        <p className='mt-2 font-medium'>{t('sales.checkout.emptyCart')}</p>
        <p className='text-xs text-muted-foreground'>{t('sales.checkout.emptyCartDescription')}</p>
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

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className='flex items-center justify-between gap-4'>
      <span className='text-muted-foreground'>{label}</span>
      <strong className='tabular-nums'>{value}</strong>
    </div>
  );
}
