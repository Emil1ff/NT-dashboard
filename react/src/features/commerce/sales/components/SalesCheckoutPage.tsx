'use client';

// page-convention: interaction-form -- POS search and cart controls submit through an explicit payment action.

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectCurrentUser } from '@core/store/slices/authSlice';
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
  getSaleCustomers,
  requestSalePriceApproval,
  holdSale,
  openCheckoutShift,
  restoreHeldSale
} from '@services/api/sales/salesApi';
import { PosApiError } from '@services/api/pos/posClient';
import type {
  HeldSale,
  HeldSaleDraft,
  SaleAddress,
  SaleInput,
  SaleLineInput,
  SaleMode,
  SaleOption,
  SaleOptions,
  SalePaymentType
} from '@services/api/sales/salesTypes';

import { CheckoutSearchInput, TouchKeypad } from './CheckoutTouchKeys';
import { CloseCashierShiftDialog } from './CloseCashierShiftDialog';
import { CheckoutPriceApproval } from './CheckoutPriceApproval';
import { readCheckoutDraft, saveCheckoutDraft } from '../checkoutDraftStorage';

type SaleProduct = SaleOptions['products'][number];
type CartLine = SaleLineInput & { stock: number | null };

function localDate(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString('sv-SE');
}

function requiredQuantity(item: {
  orderFromSupplier?: boolean;
  quantity: number;
  stock: number | null;
}) {
  if (item.orderFromSupplier) return item.quantity;
  return item.stock === null ? 0 : Math.max(0, item.quantity - item.stock);
}

function reservationItems(items: CartLine[]) {
  return JSON.stringify(
    items.map((item) => [item.productStockId, item.quantity, Boolean(item.orderFromSupplier)])
  );
}

const today = localDate();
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

export function SalesCheckoutPage({ mode = 'normal' }: { mode?: SaleMode }) {
  const ordered = mode === 'ordered';
  const module = ordered ? 'invoice_backorder_create' : 'invoice_create_edit';
  const { can, access } = useAccess();
  const userId = useAppSelector(selectCurrentUser)?.id;
  const { locale, t } = useI18n();
  const searchRef = useRef<HTMLInputElement>(null);
  const customerRequest = useRef(false);
  const submitting = useRef(false);
  const submission = useRef<{ payload: string; key: string } | null>(null);
  const approvalSubmission = useRef<{ payload: string; key: string } | null>(null);
  const [needsPriceApproval, setNeedsPriceApproval] = useState(false);
  const [priceApproval, setPriceApproval] = useState<{ id: number; payload: string } | null>(null);
  const reservation = useRef<{ cart: HeldSale; items: string } | null>(null);
  const [activeHold, setActiveHold] = useState<HeldSale | null>(null);

  const canCreateSale = can(`${module}.create`);
  const canManageItems = can(`${module}.fields.items.update`);
  const canEditQuantity = can(`${module}.fields.quantity.update`);
  const canEditPrice = can(`${module}.fields.selling_price.update`);
  const canEditDiscount = can(`${module}.fields.discount.update`);
  const canApplyLineDiscount = canEditDiscount && can(`${module}.discount.line.apply`);
  const canApplyGlobalDiscount = canEditDiscount && can(`${module}.discount.global.apply`);
  const canEditWarehouse = can(`${module}.fields.warehouse_id.update`);
  const canEditCustomer = can(`${module}.fields.customer_id.update`);
  const canEditDate = can(`${module}.fields.date.update`);
  const canEditDueDate = can(`${module}.fields.due_date.update`);
  const canEditNotes = can(`${module}.fields.notes.update`);
  const canEditDelivery = can(`${module}.fields.delivery_status.update`);

  const canEditBilling = can(`${module}.fields.billing_name.update`);
  const canEditShipping = can(`${module}.fields.shipping_name.update`);
  const canEditPaymentType = can(`${module}.fields.payment_type.update`);
  const canEditPaid = can(`${module}.fields.total_paid.update`);
  const canEditReceived = can(`${module}.fields.received_amount.update`);
  const canSendStore = can(`${module}.fields.store_id.update`);
  const canEnterWalkIn = !ordered && can('invoice_create_edit.fields.walkin_customer.update');
  const canSourceOrder =
    ordered &&
    can('invoice_backorder_create.fields.backorder_supplier_id.update') &&
    can('invoice_backorder_create.fields.backorder_fulfillment_type.update') &&
    can('invoice_backorder_create.fields.purchase_expected_delivery_date.update');
  const canOpenShift = can('cashier_shifts.open');
  const canSetOpeningAmount = can('cashier_shifts.fields.opening_amount.update');
  const canSetOpeningNote = can('cashier_shifts.fields.opening_note.update');
  const canCreateCreditSale = !ordered && can('invoice_create_edit.credit_sale.create');
  const canSearchProducts = can(`${module}.fields.product_picker_search.update`);
  const canHoldSales = canManageItems && canEditQuantity && can(`${module}.cart.visibility.toggle`);
  const canEditHoldDuration = can(`${module}.cart.duration.update`);
  const paymentTypes = (['cash', 'card', 'bank'] as const).filter((type) => {
    if (type === 'cash') return can(`${module}.payment.cash.use`);
    if (type === 'card') return can(`${module}.payment.card_to_card.use`);
    return can(`${module}.payment.bank.use`);
  });

  const [catalog, setCatalog] = useState<SaleProduct[]>([]);
  const [customers, setCustomers] = useState<SaleOptions['customers'] | null>(null);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerError, setCustomerError] = useState('');
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogHasMore, setCatalogHasMore] = useState(false);
  const [catalogRevision, setCatalogRevision] = useState(0);
  const [categories, setCategories] = useState<SaleOption[]>([]);
  const [suppliers, setSuppliers] = useState<SaleOption[]>([]);
  const [warehouseId, setWarehouseId] = useState('');
  const [storeId, setStoreId] = useState(0);
  const [shiftRequired, setShiftRequired] = useState(false);
  const [shiftOpen, setShiftOpen] = useState(false);
  const [closeableShiftId, setCloseableShiftId] = useState<number>();
  const [closingShiftId, setClosingShiftId] = useState<number>();
  const [shiftDialog, setShiftDialog] = useState(false);
  const [openingAmount, setOpeningAmount] = useState('');
  const [openingNote, setOpeningNote] = useState('');
  const [shiftOpening, setShiftOpening] = useState({ locked: false, amount: '' });
  const [openingShift, setOpeningShift] = useState(false);
  const [walkIn, setWalkIn] = useState({ name: '', phone: '' });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [query, setQuery] = useState('');
  const [productSearch, setProductSearch] = useState('');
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
  const editingLine = cart.find((item) => item.productStockId === editingLineId);
  const [reservationMinutes, setReservationMinutes] = useState('15');
  const [heldSales, setHeldSales] = useState<HeldSale[] | null>(null);
  const [heldOpen, setHeldOpen] = useState(false);
  const [heldLoading, setHeldLoading] = useState(false);
  const [holding, setHolding] = useState(false);
  const [restoringId, setRestoringId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [saving, setSaving] = useState(false);
  const draftKey =
    canCreateSale && canManageItems && userId && storeId === access.branch_id && warehouseId
      ? `pos:checkout:v1:${userId}:${storeId}:${warehouseId}:${mode}`
      : '';
  const [restoredKey, setRestoredKey] = useState('');

  const restoreDraft = useEffectEvent((key: string) => {
    const saved = readCheckoutDraft(key);
    if (saved) {
      applyHeldDraft(saved.form);
      setPaid(canEditPaid || canEditReceived ? (saved.paidInput ?? '') : '');
      reservation.current = saved.reservation;
      setActiveHold(saved.reservation?.cart ?? null);
      submission.current = saved.submission;
    } else if (restoredKey && restoredKey !== key) {
      resetSale();
    }
    setRestoredKey(key);
  });

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Restore the tab's saved checkout after its warehouse is known.
    if (draftKey) restoreDraft(draftKey);
  }, [draftKey]);

  const loadCatalog = useCallback(
    async (signal?: AbortSignal) => {
      if (!canCreateSale) return;
      setLoading(true);
      setLoadError('');
      try {
        const result = await getSaleCatalog(mode, productSearch, categoryId, catalogPage, signal);
        if (signal?.aborted) return;
        setCatalog(result.products);
        setWarehouseId(String(result.warehouseId || ''));
        setStoreId(result.storeId);
        setShiftRequired(result.shiftRequired);
        setShiftOpen(result.shiftOpen);
        setCloseableShiftId(result.closeableShiftId);
        setShiftOpening(result.shiftOpening);
        setCatalogHasMore(result.hasMore);
        if (!productSearch && categoryId === 'all' && catalogPage === 1) {
          setCategories(result.categories);
          setSuppliers(result.suppliers);
          if (result.date) setDate((current) => (current === today ? result.date : current));
        }
      } catch (error) {
        if (!signal?.aborted) setLoadError(error instanceof Error ? error.message : String(error));
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [canCreateSale, catalogPage, categoryId, mode, productSearch]
  );

  useEffect(() => {
    const controller = new AbortController();
    // oxlint-disable-next-line react/set-state-in-effect -- Load the selected branch's catalog and cancel obsolete requests.
    void loadCatalog(controller.signal);
    return () => controller.abort();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- Refresh availability after a reservation changes.
  }, [catalogRevision, loadCatalog]);

  async function startShift() {
    if (!canOpenShift || !storeId || openingShift) return;
    setOpeningShift(true);
    try {
      await openCheckoutShift(
        storeId,
        canSetOpeningAmount && !shiftOpening.locked && openingAmount
          ? Number(openingAmount.replace(',', '.'))
          : undefined,
        canSetOpeningNote ? openingNote : undefined
      );
      setShiftOpen(true);
      setShiftDialog(false);
      setOpeningAmount('');
      setOpeningNote('');
      setCatalogRevision((revision) => revision + 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    } finally {
      setOpeningShift(false);
    }
  }

  async function loadCustomers(search = '') {
    if (!canEditCustomer || customerRequest.current) return;
    customerRequest.current = true;
    setCustomerLoading(true);
    setCustomerError('');
    try {
      const currentCustomer = customers?.find((customer) => customer.id === Number(customerId));
      const result = await getSaleCustomers(mode, search.trim());
      setCustomers(
        currentCustomer && !result.some((customer) => customer.id === currentCustomer.id)
          ? [currentCustomer, ...result]
          : result
      );
    } catch (error) {
      setCustomerError(error instanceof Error ? error.message : String(error));
    } finally {
      customerRequest.current = false;
      setCustomerLoading(false);
    }
  }

  const quantities = useMemo(
    () => new Map(cart.map((item) => [item.productStockId, item.quantity])),
    [cart]
  );

  const subtotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity * (1 - item.discountPercent / 100),
    0
  );
  const discountAmount = subtotal * (Math.min(100, Math.max(0, discountPercent)) / 100);
  const total = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);
  const paidAmount = Math.max(0, Number(paid) || 0);
  const debt = Math.max(0, Math.round((total - paidAmount) * 100) / 100);
  const change = paymentType === 'cash' ? Math.max(0, paidAmount - total) : 0;
  const shiftBlocked = shiftRequired && !shiftOpen;

  const draftForm = useMemo<HeldSaleDraft>(
    () => ({
      customerId: Number(customerId) || 0,
      walkIn: canEnterWalkIn && !customerId && (walkIn.name || walkIn.phone) ? walkIn : undefined,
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
    }),
    [
      customerId,
      canEnterWalkIn,
      walkIn,
      warehouseId,
      cart,
      date,
      dueDate,
      discountPercent,
      paidAmount,
      paymentType,
      creditSale,
      delivery,
      notes,
      billing,
      shipping
    ]
  );

  useEffect(() => {
    if (!draftKey || draftKey !== restoredKey) return;
    saveCheckoutDraft(draftKey, {
      form: draftForm,
      paidInput: paid,
      reservation: reservation.current,
      submission: submission.current
    });
  }, [draftKey, restoredKey, draftForm, paid]);

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const refreshHeldSales = useCallback(
    async (showLoader = false) => {
      const selectedWarehouse = Number(warehouseId);
      if (!canHoldSales || !storeId || !selectedWarehouse) {
        setHeldSales([]);
        return;
      }
      if (showLoader) setHeldLoading(true);
      try {
        const sales = await getHeldSales(storeId, selectedWarehouse, mode);
        setHeldSales(sales.filter((sale) => sale.id !== reservation.current?.cart.id));
      } catch (error) {
        if (showLoader) toast.error(error instanceof Error ? error.message : t('common.error'));
      } finally {
        if (showLoader) setHeldLoading(false);
      }
    },
    [canHoldSales, mode, storeId, t, warehouseId]
  );

  function addProduct(product: SaleProduct) {
    if (
      !canManageItems ||
      holding ||
      submitting.current ||
      shiftBlocked ||
      (!ordered && !product.inStock)
    )
      return;
    const line = cart.find((item) => item.productStockId === product.id);
    if (
      line &&
      (!canEditQuantity || (!ordered && line.stock !== null && line.quantity >= line.stock))
    )
      return;
    setCart((current) => {
      const existing = current.find((item) => item.productStockId === product.id);
      if (existing) {
        if (
          !canEditQuantity ||
          (!ordered && existing.stock !== null && existing.quantity >= existing.stock)
        )
          return current;
        return current.map((item) =>
          item.productStockId === product.id
            ? {
                ...item,
                quantity:
                  ordered || item.stock === null
                    ? item.quantity + 1
                    : Math.min(item.stock, item.quantity + 1)
              }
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
          quantity: ordered || product.stock === null ? 1 : Math.min(product.stock, 1),
          unitPrice: product.price,
          discountPercent: 0,
          stock: product.stock ?? (product.inStock ? null : 0)
        }
      ];
    });
    if (query || productSearch) {
      setQuery('');
      setProductSearch('');
      setCatalogPage(1);
    }
  }

  function applyLineChanges(id: number, patch: Partial<CartLine>) {
    setCart((current) =>
      current.map((item) => (item.productStockId === id ? { ...item, ...patch } : item))
    );
    if (!ordered && paid === total.toFixed(2)) setPaid('');
    setEditingLineId(null);
  }

  function submitProductSearch(value: string) {
    const normalized = value.trim().toLocaleLowerCase(locale);
    const exact = catalog.find(
      (product) =>
        product.barcode.toLocaleLowerCase(locale) === normalized ||
        product.code.toLocaleLowerCase(locale) === normalized
    );
    if (exact) {
      addProduct(exact);
      searchRef.current?.focus();
    } else {
      setProductSearch(value.trim());
      setCatalogPage(1);
    }
  }

  function resetSale() {
    setNeedsPriceApproval(false);
    setPriceApproval(null);
    approvalSubmission.current = null;
    saveCheckoutDraft(draftKey, null);
    submission.current = null;
    reservation.current = null;
    setActiveHold(null);
    setCart([]);
    setQuery('');
    setProductSearch('');
    setCatalogPage(1);
    setCustomerId('');
    setWalkIn({ name: '', phone: '' });
    setDate(localDate());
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

  function persistCurrentDraft() {
    saveCheckoutDraft(draftKey, {
      form: draftForm,
      paidInput: paid,
      reservation: reservation.current,
      submission: submission.current
    });
  }

  async function holdCurrentSale() {
    if (!canHoldSales || !storeId || !warehouseId || cart.length === 0) return;
    const customerName =
      customers?.find((customer) => String(customer.id) === customerId)?.name ?? '';
    setHolding(true);
    try {
      const held = await holdSale(storeId, mode, draftForm, customerName, total, {
        durationMinutes:
          canEditHoldDuration && !reservation.current ? Number(reservationMinutes) : undefined,
        reservation: reservation.current?.cart
      });
      resetSale();
      setHeldSales((current) => [held, ...(current ?? [])]);
      setCatalogRevision((current) => current + 1);
      toast.success(t('sales.checkout.heldSuccess'));
      searchRef.current?.focus();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    } finally {
      setHolding(false);
    }
  }

  function applyHeldDraft(draft: HeldSaleDraft) {
    if (draft.warehouseId) setWarehouseId(String(draft.warehouseId));
    setCustomerId(draft.customerId ? String(draft.customerId) : '');
    setWalkIn(draft.walkIn ?? { name: '', phone: '' });
    setCart(
      draft.items.map((item) => ({
        ...item,
        stock: ordered || item.stock === null ? item.stock : Math.max(item.stock, item.quantity)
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
      const restored = await restoreHeldSale(sale);
      reservation.current = { cart: restored, items: reservationItems(restored.draft.items) };
      setActiveHold(restored);
      applyHeldDraft(restored.draft);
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
      setCatalogRevision((current) => current + 1);
      await refreshHeldSales();
      toast.success(t('sales.checkout.deletedHeld'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
      await refreshHeldSales();
    } finally {
      setDeletingId('');
    }
  }

  async function removeLine(id: number) {
    if (holding || submitting.current) return;
    const active = reservation.current?.cart;
    if (active && cart.length === 1) {
      setHolding(true);
      try {
        await deleteHeldSale(active);
        resetSale();
        setCatalogRevision((current) => current + 1);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : t('common.error'));
        return;
      } finally {
        setHolding(false);
      }
    } else {
      setCart((current) => current.filter((line) => line.productStockId !== id));
    }
    setEditingLineId(null);
  }

  function applyDiscount() {
    const value = Math.min(100, Math.max(0, Number(discountDraft) || 0));
    setDiscountPercent(value);
    setDiscountDraft(String(value));
    setDiscountOpen(false);
  }

  function openPayment() {
    if (!cart.length || holding || submitting.current || shiftBlocked) return;
    const incompleteLine =
      ordered &&
      cart.find(
        (item) =>
          requiredQuantity(item) > 0 &&
          (!item.supplierId || !item.expectedDate || item.expectedDate <= localDate())
      );
    if (incompleteLine) {
      if (canSourceOrder) setEditingLineId(incompleteLine.productStockId);
      toast.error(
        t(
          canSourceOrder ? 'sales.checkout.orderSourceRequired' : 'sales.checkout.orderSourceAccess'
        )
      );
      return;
    }
    if (!paid && !creditSale) setPaid(ordered ? '0' : total.toFixed(2));
    setPaymentOpen(true);
    if (!customers) void loadCustomers();
  }

  async function completeSale(approvalReason?: string) {
    if (submitting.current) return;
    if (!canManageItems || shiftBlocked) return;
    if (ordered && !customerId) {
      toast.error(t('sales.checkout.customerRequired'));
      return;
    }
    if (!warehouseId || !storeId || !cart.length || !paymentTypes.includes(paymentType)) {
      toast.error(t('sales.validation.product'));
      return;
    }
    if (
      (!canEditPaid && !canEditReceived && paidAmount > 0) ||
      (!ordered && debt > 0 && (!canCreateCreditSale || !creditSale || !customerId))
    ) {
      toast.error(t('sales.validation.payment'));
      return;
    }

    const payload: SaleInput = {
      mode,
      customerId: canEditCustomer && customerId ? Number(customerId) : undefined,
      walkIn: canEnterWalkIn && !customerId && (walkIn.name || walkIn.phone) ? walkIn : undefined,
      storeId: canSendStore ? storeId : undefined,
      warehouseId: canEditWarehouse ? Number(warehouseId) : undefined,
      items: cart.map((item) =>
        ordered && item.stock !== null && requiredQuantity(item) <= 0
          ? { ...item, supplierId: undefined, expectedDate: undefined }
          : item
      ),
      discountPercent: canEditDiscount ? (canApplyGlobalDiscount ? discountPercent : 0) : undefined,
      notes: canEditNotes ? notes : undefined,
      date: canEditDate ? date : undefined,
      dueDate: debt > 0 && canEditDueDate ? dueDate || undefined : undefined,
      paid: canEditPaid ? Math.min(paidAmount, total) : undefined,
      received: canEditReceived
        ? paymentType === 'cash'
          ? paidAmount
          : Math.min(paidAmount, total)
        : undefined,
      creditSale: !ordered && creditSale && debt > 0,
      paymentType,
      deliveryStatus: canEditDelivery ? (delivery ? 'delivered' : 'pending') : undefined,
      ...(canEditBilling ? { billing } : {}),
      ...(canEditShipping ? { shipping } : {})
    };

    submitting.current = true;
    setSaving(true);
    try {
      const active = reservation.current;
      if (active) {
        const items = reservationItems(cart);
        if (active.items !== items) {
          active.cart = await holdSale(storeId, mode, draftForm, active.cart.customerName, total, {
            reservation: active.cart,
            hold: false
          });
          active.items = items;
        }
        payload.reservation = { id: active.cart.id, version: active.cart.version };
      }
      const serialized = JSON.stringify(payload);
      const submissionOptions = {
        sendPrice: canEditPrice,
        sendLineDiscount: canApplyLineDiscount
      };
      persistCurrentDraft();
      if (approvalReason && !ordered && needsPriceApproval) {
        const keyInput = JSON.stringify([serialized, approvalReason]);
        if (approvalSubmission.current?.payload !== keyInput) {
          approvalSubmission.current = { payload: keyInput, key: crypto.randomUUID() };
        }
        const approval = await requestSalePriceApproval(
          payload,
          approvalSubmission.current.key,
          submissionOptions,
          approvalReason
        );
        approvalSubmission.current = null;
        setPriceApproval({ id: approval.id, payload: serialized });
        setNeedsPriceApproval(false);
        toast.success(t('sales.approval.requested'));
        return;
      }
      const approvalId = priceApproval?.payload === serialized ? priceApproval.id : undefined;
      const keyInput = JSON.stringify([serialized, approvalId ?? null]);
      if (submission.current?.payload !== keyInput) {
        submission.current = { payload: keyInput, key: crypto.randomUUID() };
      }
      const result = await createSale(
        payload,
        submission.current.key,
        submissionOptions,
        approvalId
      );
      const soldQuantities = new Map(
        cart.map((item) => [item.productStockId, item.quantity - requiredQuantity(item)])
      );
      setCatalog((current) =>
        current
          .map((product) => {
            const stock =
              result.stockAvailability.get(product.id) ??
              (active || product.stock === null
                ? product.stock
                : Math.max(0, product.stock - (soldQuantities.get(product.id) ?? 0)));
            return { ...product, stock, inStock: stock === null ? product.inStock : stock > 0 };
          })
          .filter((product) => ordered || product.inStock)
      );
      resetSale();
      setPaymentOpen(false);
      if (
        (active || cart.some((item) => item.stock === null)) &&
        result.stockAvailability.size < cart.length
      ) {
        setCatalogRevision((current) => current + 1);
      }
      toast.success(t(ordered ? 'sales.checkout.orderCreated' : 'sales.created'));
    } catch (error) {
      if (error instanceof PosApiError && !ordered) {
        if (error.canRequestPriceApproval) {
          setNeedsPriceApproval(true);
        } else if (error.invalidPriceApproval && priceApproval && !approvalReason) {
          setNeedsPriceApproval(can('invoice_create_edit.price_approval.request'));
        }
        if (error.invalidPriceApproval || priceApproval?.payload !== JSON.stringify(payload)) {
          setPriceApproval(null);
        }
      }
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
      <div className='flex min-h-0 flex-1 flex-col overflow-y-auto lg:overflow-hidden'>
        <div className='grid flex-1 gap-3 lg:min-h-0 lg:grid-cols-[minmax(0,1.4fr)_minmax(22rem,1fr)]'>
          <Card className='h-[min(58dvh,36rem)] min-h-0 gap-0 py-0 lg:h-auto'>
            <CardHeader className='border-b py-4'>
              <div className='grid gap-3 2xl:grid-cols-[minmax(0,1fr)_12rem]'>
                <CheckoutSearchInput
                  inputRef={searchRef}
                  value={query}
                  onChange={(value) => {
                    setQuery(value);
                    if (!value) {
                      setProductSearch('');
                      setCatalogPage(1);
                    }
                  }}
                  onSearch={submitProductSearch}
                  searchLabel={t('sales.checkout.search')}
                  placeholder={t('sales.checkout.searchPlaceholder')}
                  disabled={!canManageItems || !canSearchProducts}
                />
                <Select
                  value={categoryId}
                  disabled={!canManageItems || !categories.length}
                  onValueChange={(value) => {
                    if (!value) return;
                    setCategoryId(value);
                    setCatalogPage(1);
                  }}
                >
                  <SelectTrigger className='min-h-11 w-full'>
                    <SelectValue>
                      {categoryId === 'all'
                        ? t('sales.checkout.allCategories')
                        : (categories.find((category) => String(category.id) === categoryId)
                            ?.name ?? t('sales.checkout.allCategories'))}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value='all'>{t('sales.checkout.allCategories')}</SelectItem>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={String(category.id)}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              {shiftBlocked ? (
                <div
                  role='alert'
                  className='mt-3 flex items-center justify-between gap-3 rounded-lg bg-muted p-3 text-sm'
                >
                  {t('sales.checkout.shiftRequired')}
                  {canOpenShift ? (
                    <Button className='h-11' onClick={() => setShiftDialog(true)}>
                      {t('sales.checkout.openShift')}
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </CardHeader>
            <CardContent className='min-h-0 flex-1 py-4'>
              <ScrollArea className='h-full pr-3'>
                {!canManageItems ? (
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
                ) : catalog.length ? (
                  <div className='grid grid-cols-2 gap-3 2xl:grid-cols-3 3xl:grid-cols-4'>
                    {catalog.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        quantity={quantities.get(product.id) ?? 0}
                        onAdd={() => addProduct(product)}
                        disabled={!canManageItems || shiftBlocked || holding || saving}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyProducts />
                )}
              </ScrollArea>
            </CardContent>
            {catalogPage > 1 || catalogHasMore ? (
              <CardFooter className='justify-end gap-2 border-t py-2'>
                <Button
                  variant='outline'
                  className='h-11'
                  disabled={loading || catalogPage === 1}
                  onClick={() => setCatalogPage((current) => current - 1)}
                >
                  {t('common.previous')}
                </Button>
                <span className='px-1 text-sm tabular-nums'>{catalogPage}</span>
                <Button
                  variant='outline'
                  className='h-11'
                  disabled={loading || !catalogHasMore}
                  onClick={() => setCatalogPage((current) => current + 1)}
                >
                  {t('common.next')}
                </Button>
              </CardFooter>
            ) : null}
          </Card>

          <Card className='min-h-[26rem] gap-0 py-0 lg:min-h-0'>
            <CardHeader className='border-b py-3'>
              <div className='flex items-center justify-between gap-3'>
                <CardTitle>
                  {t(ordered ? 'sales.checkout.orderTitle' : 'sales.checkout.receiptTitle')}
                </CardTitle>
                {closeableShiftId ? (
                  <Button
                    variant='outline'
                    disabled={cart.length > 0 || saving || holding || loading}
                    onClick={() => setClosingShiftId(closeableShiftId)}
                  >
                    {t('cashierShift.close')}
                  </Button>
                ) : null}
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
                    className='h-11'
                    disabled={holding}
                    onClick={() => void holdCurrentSale()}
                  >
                    {holding ? <Spinner /> : <Icons.pause data-icon='inline-start' />}
                    {t('sales.checkout.holdSale')}
                  </Button>
                ) : null}
              </div>
            </CardHeader>

            {canHoldSales && canEditHoldDuration && cart.length && !activeHold ? (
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
              <div className='flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs text-muted-foreground'>
                <span>{date}</span>
                {activeHold?.expiresAt ? (
                  <span>
                    {t('sales.checkout.reservedUntil', {
                      time: new Date(activeHold.expiresAt).toLocaleTimeString(locale, {
                        hour: '2-digit',
                        minute: '2-digit'
                      })
                    })}
                  </span>
                ) : null}
              </div>
              <div className='grid grid-cols-[minmax(0,1fr)_4.5rem_3.25rem_4.5rem] gap-2 border-b sm:grid-cols-[minmax(0,1fr)_5.5rem_4.5rem_5.5rem] px-2 pb-2 text-[0.7rem] text-muted-foreground'>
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
                        ordered={ordered}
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
                disabled={
                  cart.length === 0 ||
                  paymentTypes.length === 0 ||
                  shiftBlocked ||
                  holding ||
                  saving
                }
                onClick={openPayment}
              >
                <Icons.billing data-icon='inline-start' />
                {t(ordered ? 'sales.checkout.orderPayment' : 'sales.checkout.payment')}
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

      {closingShiftId !== undefined && (
        <CloseCashierShiftDialog
          id={closingShiftId}
          canWriteNote={can('cashier_shifts.fields.closing_note.update')}
          onClose={() => setClosingShiftId(undefined)}
          onSaved={() => {
            setClosingShiftId(undefined);
            setCloseableShiftId(undefined);
            setShiftOpen(false);
            setCatalogRevision((revision) => revision + 1);
            toast.success(t('cashierShift.saved'));
          }}
        />
      )}
      <Dialog open={shiftDialog} onOpenChange={(open) => !openingShift && setShiftDialog(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('sales.checkout.openShift')}</DialogTitle>
            <DialogDescription>{t('sales.checkout.shiftRequired')}</DialogDescription>
          </DialogHeader>
          {shiftOpening.locked && (
            <p className='text-sm text-muted-foreground'>
              {t('cashierShift.fixedOpening')}{' '}
              {shiftOpening.amount ? formatCurrency(locale, Number(shiftOpening.amount)) : ''}
            </p>
          )}
          {canSetOpeningAmount && !shiftOpening.locked ? (
            <div className='space-y-3'>
              <LabeledInput
                label={t('sales.checkout.openingAmount')}
                value={openingAmount}
                onChange={setOpeningAmount}
                inputMode='decimal'
                disabled={openingShift}
              />
              <TouchKeypad
                value={openingAmount}
                onChange={setOpeningAmount}
                disabled={openingShift}
              />
            </div>
          ) : null}
          {canSetOpeningNote && (
            <LabeledInput
              label={t('cashierShift.note')}
              value={openingNote}
              onChange={(value) => setOpeningNote(value.slice(0, 1000))}
              disabled={openingShift}
            />
          )}
          <DialogFooter>
            <Button
              className='h-11'
              disabled={
                openingShift ||
                (!shiftOpening.locked &&
                  openingAmount !== '' &&
                  !(Number(openingAmount.replace(',', '.')) >= 0))
              }
              onClick={() => void startShift()}
            >
              {openingShift ? <Spinner /> : null}
              {t('sales.checkout.openShift')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

      {editingLine ? (
        <CartLineDialog
          key={editingLine.productStockId}
          item={editingLine}
          ordered={ordered}
          canSourceOrder={canSourceOrder}
          suppliers={suppliers}
          canEditPrice={canEditPrice}
          canEditQuantity={canEditQuantity}
          canEditDiscount={canApplyLineDiscount}
          canRemove={canManageItems}
          removing={holding}
          onClose={() => setEditingLineId(null)}
          onApply={(patch) => applyLineChanges(editingLine.productStockId, patch)}
          onRemove={() => void removeLine(editingLine.productStockId)}
        />
      ) : null}

      <PaymentDialog
        open={paymentOpen}
        ordered={ordered}
        walkIn={walkIn}
        canEnterWalkIn={canEnterWalkIn}
        onWalkInChange={setWalkIn}
        onOpenChange={(open) => {
          if (!submitting.current) setPaymentOpen(open);
        }}
        customerId={customerId}
        customers={customers ?? []}
        customerLoading={customerLoading}
        customerError={customerError}
        onSearchCustomers={(search) => void loadCustomers(search)}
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
        canEditCustomer={canEditCustomer}
        canEditPaymentType={canEditPaymentType}
        canEditPaid={canEditPaid || canEditReceived}
        canCreateCreditSale={canCreateCreditSale}
        canEditDueDate={canEditDueDate}
        onCustomerChange={(value) => {
          setCustomerId(value);
          if (!value) setCreditSale(false);
        }}
        onPaymentTypeChange={setPaymentType}
        onPaidChange={setPaid}
        onCreditSaleChange={setCreditSale}
        onDueDateChange={setDueDate}
        approvalPanel={
          (needsPriceApproval || priceApproval) && !ordered ? (
            <CheckoutPriceApproval
              approvalId={priceApproval?.id}
              canRequest={needsPriceApproval}
              saving={saving}
              onRequest={(reason) => completeSale(reason)}
            />
          ) : null
        }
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
      <div className='relative grid h-24 place-items-center bg-muted/40 2xl:h-32'>
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt=''
            loading='lazy'
            decoding='async'
            className='size-full object-contain p-4'
          />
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
            {product.stock !== null ? (
              <p className='text-[0.7rem] text-muted-foreground'>
                {product.stock} {t('sales.checkout.inStock')}
              </p>
            ) : null}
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
  ordered,
  onEdit
}: {
  item: CartLine;
  ordered: boolean;
  onEdit: () => void;
}) {
  const { locale, t } = useI18n();
  const total = item.unitPrice * item.quantity * (1 - item.discountPercent / 100);
  const shortage = ordered ? requiredQuantity(item) : 0;
  return (
    <button
      type='button'
      className='grid min-h-12 w-full grid-cols-[minmax(0,1fr)_4.5rem_3.25rem_4.5rem] items-center gap-2 rounded-lg bg-muted/30 px-2 py-2 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[minmax(0,1fr)_5.5rem_4.5rem_5.5rem]'
      onClick={onEdit}
    >
      <div className='min-w-0'>
        <p className='truncate text-sm font-semibold'>{item.productName}</p>
        <p className='truncate text-xs text-muted-foreground'>{item.code}</p>
        {shortage > 0 ? (
          <p className='text-xs text-primary'>
            {t('sales.checkout.orderQuantity', { quantity: shortage })}
          </p>
        ) : null}
      </div>
      <span className='text-xs tabular-nums'>{formatCurrency(locale, item.unitPrice)}</span>
      <span className='rounded-md border bg-background py-2 text-center text-sm font-semibold tabular-nums'>
        {item.quantity}
      </span>
      <span className='text-right text-xs font-semibold tabular-nums'>
        {formatCurrency(locale, total)}
      </span>
    </button>
  );
}

type LineNumber = 'quantity' | 'unitPrice' | 'discountPercent';

const lineNumberDecimals: Record<LineNumber, number> = {
  quantity: 4,
  unitPrice: 4,
  discountPercent: 2
};

function CartLineDialog({
  item,
  ordered,
  canSourceOrder,
  suppliers,
  canEditPrice,
  canEditQuantity,
  canEditDiscount,
  canRemove,
  removing,
  onClose,
  onApply,
  onRemove
}: {
  item: CartLine;
  ordered: boolean;
  canSourceOrder: boolean;
  suppliers: SaleOption[];
  canEditPrice: boolean;
  canEditQuantity: boolean;
  canEditDiscount: boolean;
  canRemove: boolean;
  removing: boolean;
  onClose: () => void;
  onApply: (patch: Partial<CartLine>) => void;
  onRemove: () => void;
}) {
  const { locale, t } = useI18n();
  const heading = useRef<HTMLHeadingElement>(null);
  const [values, setValues] = useState({
    quantity: String(item.quantity),
    unitPrice: String(item.unitPrice),
    discountPercent: String(item.discountPercent)
  });
  const [activeField, setActiveField] = useState<LineNumber | null>(
    canEditQuantity
      ? 'quantity'
      : canEditPrice
        ? 'unitPrice'
        : canEditDiscount
          ? 'discountPercent'
          : null
  );
  const [source, setSource] = useState({
    orderFromSupplier: item.orderFromSupplier,
    supplierId: item.supplierId,
    expectedDate: item.expectedDate ?? ''
  });
  const [quantity, unitPrice, discountPercent] = [
    values.quantity,
    values.unitPrice,
    values.discountPercent
  ].map((value) => (value.trim() ? Number(value) : Number.NaN));
  const quantityLimit = ordered ? 99999999999 : (item.stock ?? 99999999999);
  const quantityValid = quantity >= 0.0001 && quantity <= quantityLimit;
  const priceValid = Number.isFinite(unitPrice) && unitPrice >= 0;
  const discountValid = discountPercent >= 0 && discountPercent <= 100;
  const total =
    quantityValid && priceValid && discountValid
      ? unitPrice * quantity * (1 - discountPercent / 100)
      : undefined;
  const shortage =
    ordered && quantityValid ? requiredQuantity({ ...source, quantity, stock: item.stock }) : 0;
  const fields: { key: LineNumber; label: string; editable: boolean; valid: boolean }[] = [
    {
      key: 'quantity',
      label: t('sales.quantity'),
      editable: canEditQuantity,
      valid: quantityValid
    },
    { key: 'unitPrice', label: t('sales.price'), editable: canEditPrice, valid: priceValid }
  ];
  if (canEditDiscount || item.discountPercent > 0) {
    fields.push({
      key: 'discountPercent',
      label: t('sales.discountPercent'),
      editable: canEditDiscount,
      valid: discountValid
    });
  }

  function change(field: LineNumber, value: string) {
    const next = value.replace(',', '.');
    const [whole, fraction = '', ...rest] = next.split('.');
    if (
      !/^\d{0,11}$/.test(whole) ||
      !/^\d*$/.test(fraction) ||
      fraction.length > lineNumberDecimals[field] ||
      rest.length
    )
      return;
    setValues((current) => ({ ...current, [field]: next }));
  }

  function stepQuantity(step: number) {
    const current = quantityValid ? quantity : item.quantity;
    const next = Math.round((current + step) * 10000) / 10000;
    change('quantity', String(Math.min(quantityLimit, Math.max(1, next))));
    setActiveField('quantity');
  }

  function apply() {
    if (total === undefined || removing) return;
    onApply({
      ...(canEditQuantity ? { quantity } : {}),
      ...(canEditPrice ? { unitPrice } : {}),
      ...(canEditDiscount ? { discountPercent } : {}),
      ...(canSourceOrder ? source : {})
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !removing) onClose();
      }}
    >
      <DialogContent
        initialFocus={heading}
        className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-[min(46rem,calc(100vw-2rem))]'
      >
        <DialogHeader className='border-b px-5 py-4 pr-12'>
          <DialogTitle ref={heading} tabIndex={-1} className='text-lg outline-none'>
            {item.productName}
          </DialogTitle>
          <DialogDescription>
            {t('sales.checkout.code')}: {item.code || t('common.notAvailable')}
          </DialogDescription>
        </DialogHeader>
        <div className='space-y-4 overflow-y-auto p-4 sm:p-5'>
          <div className={activeField ? 'grid items-start gap-4 sm:grid-cols-2' : 'space-y-3'}>
            <div className='grid gap-3'>
              {fields.map(({ key, label, editable, valid }) => {
                const quantityControls = key === 'quantity' && editable;
                const invalid = editable && !valid && values[key] !== '';
                const fieldId = `checkout-line-${key}`;
                return (
                  <Field key={key} className='gap-1.5'>
                    <FieldLabel htmlFor={fieldId}>{label}</FieldLabel>
                    <div className='flex items-center gap-2'>
                      {quantityControls ? (
                        <Button
                          type='button'
                          variant='outline'
                          className='size-11'
                          aria-label={t('sales.checkout.decreaseQuantity')}
                          disabled={removing || quantity <= 1}
                          onClick={() => stepQuantity(-1)}
                        >
                          <Icons.minus />
                        </Button>
                      ) : null}
                      <div className='relative min-w-0 flex-1'>
                        <Input
                          id={fieldId}
                          value={values[key]}
                          inputMode='none'
                          autoComplete='off'
                          readOnly={!editable}
                          disabled={removing}
                          aria-invalid={invalid}
                          data-keypad-active={activeField === key}
                          className='h-11 text-base font-semibold tabular-nums read-only:bg-muted/40 data-[keypad-active=true]:border-primary/70 md:text-base'
                          onFocus={() => editable && setActiveField(key)}
                          onChange={(event) => editable && change(key, event.target.value)}
                        />
                        {!editable && key === 'unitPrice' ? (
                          <Icons.lock
                            className='pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground'
                            aria-hidden='true'
                          />
                        ) : null}
                      </div>
                      {quantityControls ? (
                        <Button
                          type='button'
                          variant='outline'
                          className='size-11'
                          aria-label={t('sales.checkout.increaseQuantity')}
                          disabled={removing || quantity >= quantityLimit}
                          onClick={() => stepQuantity(1)}
                        >
                          <Icons.add />
                        </Button>
                      ) : null}
                    </div>
                    {key === 'unitPrice' && !editable ? (
                      <p className='text-xs text-muted-foreground'>
                        {t('sales.checkout.priceReadOnly')}
                      </p>
                    ) : null}
                    {invalid ? (
                      <p role='alert' className='text-xs text-destructive'>
                        {t(
                          key === 'quantity' && quantity > quantityLimit && !ordered
                            ? 'sales.checkout.stockLimit'
                            : 'sales.checkout.invalidLineValue'
                        )}
                      </p>
                    ) : null}
                  </Field>
                );
              })}
              {ordered && canSourceOrder ? (
                <label className='flex min-h-11 items-center justify-between gap-3 rounded-lg border p-3 text-sm font-medium'>
                  <span>{t('sales.checkout.orderFromSupplier')}</span>
                  <Switch
                    checked={Boolean(source.orderFromSupplier)}
                    disabled={removing}
                    onCheckedChange={(orderFromSupplier) =>
                      setSource((current) => ({ ...current, orderFromSupplier }))
                    }
                  />
                </label>
              ) : null}
            </div>
            {activeField ? (
              <div className='space-y-2 rounded-xl border bg-muted/25 p-3'>
                <p className='text-sm font-medium text-muted-foreground'>
                  {fields.find(({ key }) => key === activeField)?.label}
                </p>
                <TouchKeypad
                  key={activeField}
                  value={values[activeField]}
                  decimals={lineNumberDecimals[activeField]}
                  disabled={removing}
                  onChange={(value) => change(activeField, value)}
                />
              </div>
            ) : null}
          </div>
          {shortage > 0 || (ordered && item.stock === null && canSourceOrder) ? (
            <div className='space-y-3 rounded-xl border p-3'>
              {shortage > 0 ? (
                <p className='text-sm font-semibold'>
                  {t('sales.checkout.orderQuantity', { quantity: shortage })}
                </p>
              ) : null}
              {canSourceOrder ? (
                <div className='grid gap-3 sm:grid-cols-2'>
                  <Field>
                    <FieldLabel htmlFor='checkout-order-supplier'>
                      {t('sales.checkout.supplier')}
                    </FieldLabel>
                    <Select
                      value={source.supplierId ? String(source.supplierId) : ''}
                      onValueChange={(value) =>
                        value && setSource((current) => ({ ...current, supplierId: Number(value) }))
                      }
                    >
                      <SelectTrigger id='checkout-order-supplier' className='h-11 w-full'>
                        <SelectValue placeholder={t('sales.checkout.selectSupplier')}>
                          {suppliers.find((supplier) => supplier.id === source.supplierId)?.name}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {suppliers.map((supplier) => (
                          <SelectItem
                            key={supplier.id}
                            value={String(supplier.id)}
                            className='min-h-11'
                          >
                            {supplier.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <LabeledInput
                    label={t('sales.checkout.expectedDate')}
                    className='h-11'
                    type='date'
                    min={localDate(1)}
                    value={source.expectedDate}
                    onChange={(expectedDate) =>
                      setSource((current) => ({ ...current, expectedDate }))
                    }
                  />
                </div>
              ) : (
                <p role='alert' className='text-sm text-destructive'>
                  {t('sales.checkout.orderSourceAccess')}
                </p>
              )}
            </div>
          ) : null}
        </div>
        <DialogFooter className='m-0 flex-row flex-wrap items-center justify-between gap-x-4 rounded-none px-4 py-3 sm:px-5'>
          <div className='mr-auto flex items-center gap-3'>
            {canRemove ? (
              <Button variant='destructive' className='h-11' disabled={removing} onClick={onRemove}>
                {removing ? <Spinner /> : <Icons.trash data-icon='inline-start' />}
                {t('common.remove')}
              </Button>
            ) : null}
            <div>
              <p className='text-xs text-muted-foreground'>{t('sales.total')}</p>
              <p className='text-lg font-semibold tabular-nums' aria-live='polite'>
                {total === undefined ? '—' : formatCurrency(locale, total)}
              </p>
            </div>
          </div>
          <div className='ml-auto flex gap-2'>
            <Button variant='outline' className='h-11' disabled={removing} onClick={onClose}>
              {t(activeField || canSourceOrder ? 'common.cancel' : 'common.close')}
            </Button>
            {activeField || canSourceOrder ? (
              <Button className='h-11' disabled={total === undefined || removing} onClick={apply}>
                <Icons.check data-icon='inline-start' />
                {t('common.apply')}
              </Button>
            ) : null}
          </div>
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
  ordered,
  walkIn,
  canEnterWalkIn,
  onWalkInChange,
  onOpenChange,
  customerId,
  customers,
  customerLoading,
  customerError,
  onSearchCustomers,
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
  onComplete,
  approvalPanel
}: {
  open: boolean;
  ordered: boolean;
  walkIn: { name: string; phone: string };
  canEnterWalkIn: boolean;
  onWalkInChange: (value: { name: string; phone: string }) => void;
  onOpenChange: (open: boolean) => void;
  customerId: string;
  customers: SaleOptions['customers'];
  customerLoading: boolean;
  customerError: string;
  onSearchCustomers: (search: string) => void;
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
  approvalPanel?: React.ReactNode;
}) {
  const { locale, t } = useI18n();
  const [customerSearch, setCustomerSearch] = useState('');
  const customerLabel = customers.find((customer) => String(customer.id) === customerId)?.name;
  const customerFields = (
    <>
      {canEditCustomer || ordered ? (
        <Field>
          <FieldLabel htmlFor='checkout-payment-customer'>{t('sales.customer')}</FieldLabel>
          {canEditCustomer ? (
            <CheckoutSearchInput
              value={customerSearch}
              onChange={setCustomerSearch}
              onSearch={onSearchCustomers}
              searchLabel={t('sales.checkout.customerSearch')}
              placeholder={t('sales.checkout.customerSearch')}
              searching={customerLoading}
            />
          ) : null}
          <Select
            value={customerId || (ordered ? '' : 'walk-in')}
            disabled={!canEditCustomer || saving || customerLoading || !!customerError}
            onValueChange={(value) => value && onCustomerChange(value === 'walk-in' ? '' : value)}
          >
            <SelectTrigger id='checkout-payment-customer' className='h-11 w-full'>
              <SelectValue placeholder={t('sales.checkout.selectCustomer')}>
                {customerLoading
                  ? t('common.loading')
                  : customerLabel ||
                    t(ordered ? 'sales.checkout.selectCustomer' : 'sales.checkout.walkIn')}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {!ordered ? (
                  <SelectItem value='walk-in' className='min-h-11'>
                    {t('sales.checkout.walkIn')}
                  </SelectItem>
                ) : null}
                {customers.map((customer) => (
                  <SelectItem key={customer.id} value={String(customer.id)} className='min-h-11'>
                    {customer.name}
                  </SelectItem>
                ))}
                {customers.length === 0 ? (
                  <SelectItem value='no-customer' disabled>
                    {t('sales.checkout.noCustomers')}
                  </SelectItem>
                ) : null}
              </SelectGroup>
            </SelectContent>
          </Select>
          {customerError ? (
            <div className='flex flex-wrap items-center gap-2'>
              <p role='alert' className='text-sm text-destructive'>
                {customerError}
              </p>
              <Button variant='outline' onClick={() => onSearchCustomers(customerSearch)}>
                {t('common.tryAgain')}
              </Button>
            </div>
          ) : null}
        </Field>
      ) : null}
      {canEnterWalkIn && !customerId ? (
        <div className='grid gap-3 sm:grid-cols-2'>
          <LabeledInput
            label={t('sales.checkout.walkInName')}
            value={walkIn.name}
            onChange={(name) => onWalkInChange({ ...walkIn, name })}
          />
          <LabeledInput
            label={t('sales.checkout.walkInPhone')}
            value={walkIn.phone}
            type='tel'
            onChange={(phone) => onWalkInChange({ ...walkIn, phone })}
          />
        </div>
      ) : null}
    </>
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        finalFocus={returnFocus}
        className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-[min(54rem,calc(100vw-2rem))]'
      >
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(ordered ? 'sales.checkout.orderPayment' : 'sales.checkout.payment')}
          </DialogTitle>
          <DialogDescription>
            {t(
              ordered
                ? 'sales.checkout.orderPaymentDescription'
                : 'sales.checkout.paymentDescription'
            )}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className='max-h-[65dvh] sm:max-h-[72dvh]'>
          <div className='space-y-5 p-6 pr-8 sm:py-7'>
            {ordered ? (
              customerFields
            ) : canEditCustomer || canEnterWalkIn ? (
              <details className='rounded-lg border px-3'>
                <summary className='flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium'>
                  {customerLabel ?? t('sales.checkout.walkIn')}
                  <Icons.chevronDown className='size-4 text-muted-foreground' />
                </summary>
                <div className='space-y-3 border-t py-3'>{customerFields}</div>
              </details>
            ) : null}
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
            <div className='grid gap-3 sm:grid-cols-2'>
              <div className='space-y-3'>
                <LabeledInput
                  label={t(ordered ? 'sales.checkout.advance' : 'sales.amountReceived')}
                  value={paid}
                  className='h-12 text-xl font-semibold tabular-nums sm:h-14 sm:text-2xl md:text-2xl'
                  inputMode='decimal'
                  disabled={saving || !canEditPaid}
                  onChange={(value) => {
                    const normalized = value.replace(',', '.');
                    if (/^\d{0,8}(\.\d{0,2})?$/.test(normalized)) onPaidChange(normalized);
                  }}
                />
                <Button
                  type='button'
                  variant='outline'
                  className='h-11 w-full'
                  disabled={saving || !canEditPaid}
                  onClick={() => onPaidChange(total.toFixed(2))}
                >
                  {t('sales.checkout.exactPayment')}
                </Button>
              </div>
              {canEditPaid ? (
                <div className='sm:col-start-2 sm:row-span-2 sm:row-start-1'>
                  <TouchKeypad value={paid} onChange={onPaidChange} disabled={saving} large />
                </div>
              ) : null}
              <div className='space-y-2 rounded-xl bg-muted/40 p-3 sm:col-start-1 [&_strong]:text-lg sm:[&_strong]:text-xl'>
                <SummaryRow label={t('sales.total')} value={formatCurrency(locale, total)} />
                <SummaryRow label={t('sales.debt')} value={formatCurrency(locale, debt)} />
                {paymentType === 'cash' ? (
                  <SummaryRow label={t('sales.change')} value={formatCurrency(locale, change)} />
                ) : null}
              </div>
            </div>
            {canCreateCreditSale && customerId ? (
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
            {(ordered || creditSale) && debt > 0 && canEditDueDate ? (
              <LabeledInput
                label={t('sales.dueDate')}
                type='date'
                min={today}
                value={dueDate}
                disabled={saving}
                onChange={onDueDateChange}
              />
            ) : null}
            {approvalPanel}
          </div>
        </ScrollArea>
        <DialogFooter className='m-0 rounded-none px-6 py-4'>
          <Button
            variant='outline'
            className='h-11'
            disabled={saving}
            onClick={() => onOpenChange(false)}
          >
            {t('common.cancel')}
          </Button>
          <Button
            className='h-11'
            disabled={
              saving ||
              (ordered && !customerId) ||
              paymentTypes.length === 0 ||
              (!ordered && debt > 0 && (!creditSale || !customerId))
            }
            onClick={onComplete}
          >
            {saving ? <Spinner /> : <Icons.check data-icon='inline-start' />}
            {t(ordered ? 'sales.checkout.completeOrder' : 'sales.completeSale')}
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
