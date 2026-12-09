'use client';

// page-convention: interaction-form -- POS search and cart controls submit through an explicit payment action.

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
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
  decodeOrderedCheckoutDraft,
  deleteHeldSale,
  getHeldSales,
  getSaleCatalog,
  getSaleCustomers,
  quoteCheckoutCoupon,
  quoteCheckoutCards,
  requestSalePriceApproval,
  holdSale,
  openCheckoutShift,
  orderedDraftSnapshot,
  restoreHeldSale
} from '@services/api/sales/salesApi';
import { getOrderedSaleDraft, saveCheckoutOrderedDraft } from '@services/api/accounting/orderedSaleDraftApi';
import { PosApiError } from '@services/api/pos/posClient';
import type {
  HeldSale,
  HeldSaleDraft,
  SaleAddress,
  SaleBankField,
  SaleBankInfo,
  SaleInput,
  SaleExpense,
  SaleExpenseOptions,
  SaleLineInput,
  SaleMarketingCard,
  SaleMode,
  SaleOption,
  SaleOptions,
  SalePaymentType
} from '@services/api/sales/salesTypes';

import { summarizeSplitPayments, type SplitPaymentInputs } from '../checkoutPayments';
import { CheckoutMarketingCards } from './CheckoutMarketingCards';
import { CheckoutSplitPaymentFields } from './CheckoutSplitPaymentFields';
import { CheckoutSearchInput, TouchKeypad } from './CheckoutTouchKeys';
import { CloseCashierShiftDialog } from './CloseCashierShiftDialog';
import { CheckoutRepresentativePicker } from './CheckoutRepresentativePicker';
import { CheckoutExpensesDialog } from './CheckoutExpensesDialog';
import { printSaleReceipt } from '../printSaleReceipt';
import { CheckoutReceiptDialog } from './CheckoutReceiptDialog';
import { CheckoutPriceApproval } from './CheckoutPriceApproval';
import { readCheckoutDraft, saveCheckoutDraft } from '../checkoutDraftStorage';

type SaleProduct = SaleOptions['products'][number];
type CartLine = SaleLineInput & { stock: number | null };

const initialHeldQuery = { page: 1, date: '', descending: true };
type HeldQuery = typeof initialHeldQuery;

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

const bankPermissionFields = {
  ac_no: 'bank_account_number',
  t_no: 'bank_transaction_no',
  date: 'bank_transaction_date'
} as const;

export function SalesCheckoutPage({
  mode = 'normal',
  draftId,
  draftMode = false
}: {
  mode?: SaleMode;
  draftId?: string;
  draftMode?: boolean;
}) {
  const ordered = mode === 'ordered';
  const module = ordered ? 'invoice_backorder_create' : 'invoice_create_edit';
  const { can, access } = useAccess();
  const userId = useAppSelector(selectCurrentUser)?.id;
  const { locale, t } = useI18n();
  const navigate = useNavigate();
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
  const canListOrderDrafts = ordered && can('invoice_backorder_create.draft.update');
  const canSaveOrderDraft = ordered && canManageItems && canEditQuantity &&
    can('invoice_backorder_create.fields.product_stock_id.update') &&
    can('invoice_backorder_create.fields.product_info_id.update') &&
    (draftId ? canListOrderDrafts : can('invoice_backorder_create.draft.create'));
  const canOpenCheckout = canCreateSale && (!draftMode || canSaveOrderDraft);
  const canConfirmOrderDraft = canSaveOrderDraft && can('invoice_backorder_create.draft.confirm');
  const orderDraft = useQuery({
    queryKey: ['ordered-checkout-draft', access.branch_id, userId, draftId],
    queryFn: ({ signal }) => getOrderedSaleDraft(draftId!, signal),
    enabled: canOpenCheckout && Boolean(draftId),
    staleTime: Infinity,
    gcTime: 0,
    retry: false
  });
  const draftRequest = useRef<{ id: string; fingerprint: string; version?: number } | null>(null);
  const canEditPrice = can(`${module}.fields.selling_price.update`);
  const canEditDiscount = can(`${module}.fields.discount.update`);
  const canApplyLineDiscount = canEditDiscount && can(`${module}.discount.line.apply`);
  const canUseCoupon =
    canEditDiscount && can(`${module}.payment.coupon.use`) && can('coupons.apply');
  const canApplyGlobalDiscount = canEditDiscount && can(`${module}.discount.global.apply`);
  const canEditWarehouse = can(`${module}.fields.warehouse_id.update`);
  const canEditCustomer = can(`${module}.fields.customer_id.update`);
  const canEditRepresentative = can(`${module}.fields.sale_representative_id.update`);
  const canEditDate = can(`${module}.fields.date.update`);
  const canEditDueDate = can(`${module}.fields.due_date.update`);
  const canEditNotes = can(`${module}.fields.notes.update`);
  const canEditDelivery = can(`${module}.fields.delivery_status.update`);

  const canEditBilling = can(`${module}.fields.billing_name.update`);
  const canEditShipping = can(`${module}.fields.shipping_name.update`);
  const canAddGiftCard = can(`${module}.payment.gift_card.use`);
  const canAddCustomerCard = can(`${module}.payment.customer_card.use`);
  const canScanCards =
    can(`${module}.fields.payment_cards.update`) && (canAddGiftCard || canAddCustomerCard);
  const canCollectBonus =
    can(`${module}.fields.marketing_customer_card_id.update`) && canAddCustomerCard;
  const canEditPaymentType = can(`${module}.fields.payment_type.update`);
  const canSplitPayment =
    canEditPaymentType &&
    can(`${module}.fields.payment_breakdowns.update`) &&
    can(`${module}.fields.payment_breakdown_type.update`) &&
    can(`${module}.fields.payment_breakdown_amount.update`) &&
    can(`${module}.fields.payment_breakdown_received_amount.update`);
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
  const canHoldSales = !draftMode && canManageItems && canEditQuantity && can(`${module}.cart.visibility.toggle`);
  const canEditHoldDuration = can(`${module}.cart.duration.update`);
  const paymentTypes = (['cash', 'card', 'bank'] as const).filter((type) => {
    if (type === 'cash') return can(`${module}.payment.cash.use`);
    if (type === 'card') return can(`${module}.payment.card_to_card.use`);
    return can(`${module}.payment.bank.use`);
  });

  const canUseBank = paymentTypes.includes('bank');
  const [catalog, setCatalog] = useState<SaleProduct[]>([]);
  const [customers, setCustomers] = useState<SaleOptions['customers'] | null>(null);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerError, setCustomerError] = useState('');
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogDescending, setCatalogDescending] = useState(false);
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
  const [representativeId, setRepresentativeId] = useState<number>();
  const [query, setQuery] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [date, setDate] = useState(today);
  const [dueDate, setDueDate] = useState('');
  const [paymentType, setPaymentType] = useState<SalePaymentType>(paymentTypes[0] ?? 'cash');
  const [paidInput, setPaid] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [marketingCards, setMarketingCards] = useState<SaleMarketingCard[]>([]);
  const [splitPayments, setSplitPayments] = useState<SplitPaymentInputs>();
  const [discountPercent, setDiscountPercent] = useState(0);
  const [fixedDiscount, setFixedDiscount] = useState<number>();
  const [discountDraft, setDiscountDraft] = useState('0');
  const [discountDraftType, setDiscountDraftType] = useState<'percent' | 'fixed'>('percent');
  const [creditSale, setCreditSale] = useState(false);
  const [delivery, setDelivery] = useState(false);
  const [notes, setNotes] = useState('');
  const [billing, setBilling] = useState<SaleAddress>({ ...emptyAddress });
  const [shipping, setShipping] = useState<SaleAddress & { printOnReceipt?: boolean }>({
    ...emptyAddress,
    printOnReceipt: false
  });
  const [paymentOpen, setPaymentOpen] = useState(false);
  const canPrintReceipt = can('invoice_detail.print');
  const [autoPrintReceipt, setAutoPrintReceipt] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [expenses, setExpenses] = useState<SaleExpense[]>([]);
  const [catalogBankFields, setBankFields] = useState<SaleBankField[]>([]);
  const bankFields = useMemo(
    () => canUseBank && can(`${module}.fields.bank_info.update`)
      ? catalogBankFields.filter((field) => can(`${module}.fields.${bankPermissionFields[field]}.update`))
      : [],
    [canUseBank, can, module, catalogBankFields]
  );
  const [bankInput, setBankInput] = useState<SaleBankInfo>({});
  const [expenseOptions, setExpenseOptions] = useState<SaleExpenseOptions>();
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [editingLineId, setEditingLineId] = useState<number | null>(null);
  const editingLine = cart.find((item) => item.productStockId === editingLineId);
  const [reservationMinutes, setReservationMinutes] = useState('15');
  const [customerList, setCustomerList] = useState({
    search: '',
    page: 1,
    lastPage: 1,
    descending: false
  });
  const [heldResult, setHeldResult] = useState<Awaited<ReturnType<typeof getHeldSales>>>();
  const [heldQuery, setHeldQuery] = useState(initialHeldQuery);
  const heldRequest = useRef<AbortController>(null);
  const [heldOpen, setHeldOpen] = useState(false);
  const [heldLoading, setHeldLoading] = useState(false);
  const [holding, setHolding] = useState(false);
  const [restoringId, setRestoringId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [saving, setSaving] = useState(false);
  const draftKey =
    canOpenCheckout && canManageItems && userId && storeId === access.branch_id && warehouseId
      ? `pos:checkout:v1:${userId}:${storeId}:${warehouseId}:${draftId ?? (draftMode ? 'ordered-draft' : mode)}`
      : '';
  const [restoredKey, setRestoredKey] = useState('');

  const restoreDraft = useEffectEvent((key: string) => {
    const saved = readCheckoutDraft(key);
    const matchesDraft = !draftId ||
      saved?.orderedDraftVersion === orderDraft.data?.version ||
      saved?.orderedDraftWrite?.version === orderDraft.data?.version;
    if (saved && matchesDraft) {
      applyHeldDraft(saved.form);
      setPaid(canEditPaid || canEditReceived ? (saved.paidInput ?? null) : null);
      reservation.current = saved.reservation;
      setActiveHold(saved.reservation?.cart ?? null);
      submission.current = saved.submission;
      draftRequest.current = saved.orderedDraftWrite ?? null;
    } else if (orderDraft.data) {
      applyHeldDraft(decodeOrderedCheckoutDraft(orderDraft.data.warehouseId, orderDraft.data.snapshot));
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
      if (!canOpenCheckout || (draftId && !orderDraft.data)) return;
      setLoading(true);
      setLoadError('');
      try {
        const result = await getSaleCatalog(
          mode,
          productSearch,
          categoryId,
          catalogPage,
          signal,
          catalogDescending,
          orderDraft.data?.warehouseId
        );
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
          setExpenseOptions(result.expenseOptions);
          setBankFields(result.bankFields);
          setSuppliers(result.suppliers);
          if (result.date) setDate((current) => (current === today ? result.date : current));
        }
      } catch (error) {
        if (!signal?.aborted) setLoadError(error instanceof Error ? error.message : String(error));
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [canOpenCheckout, catalogDescending, catalogPage, categoryId, draftId, mode, orderDraft.data, productSearch]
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

  async function loadCustomers(search = '', page = 1, descending = customerList.descending) {
    if (!canEditCustomer || customerRequest.current) return;
    customerRequest.current = true;
    setCustomerLoading(true);
    setCustomerError('');
    try {
      const currentCustomer = customers?.find((customer) => customer.id === Number(customerId));
      const { items: result, lastPage } = await getSaleCustomers(
        mode,
        search.trim(),
        page,
        descending
      );
      setCustomerList({ search: search.trim(), page, lastPage, descending });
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

  const couponItems = useMemo(
    () =>
      cart.map(({ productId, productName, quantity, unitPrice, discountPercent }) => ({
        productId,
        productName,
        quantity,
        unitPrice,
        discountPercent
      })),
    [cart]
  );
  const couponQuote = useQuery({
    queryKey: ['checkout-coupon', userId, access.branch_id, mode, couponCode, couponItems],
    queryFn: ({ signal }) => quoteCheckoutCoupon(mode, couponCode, couponItems, signal),
    enabled: Boolean(
      canUseCoupon && couponCode && couponItems.length && storeId === access.branch_id
    ),
    retry: false
  });
  const couponLines = canUseCoupon ? couponQuote.data?.lines : undefined;
  const couponBlocked = Boolean(
    couponCode && (!couponLines || couponQuote.isError || couponQuote.isFetching)
  );
  const subtotal = cart.reduce((sum, item, index) => {
    const coupon = couponLines?.[index];
    const discount =
      coupon?.discount_type === 'fixed'
        ? coupon.discount
        : (item.unitPrice * (coupon?.discount ?? item.discountPercent)) / 100;
    return sum + item.quantity * (item.unitPrice - discount);
  }, 0);
  const discountAmount =
    fixedDiscount == null
      ? (subtotal * Math.min(100, Math.max(0, discountPercent))) / 100
      : Math.min(subtotal, fixedDiscount);
  const draftDiscount = Math.max(0, Number(discountDraft.replace(',', '.')) || 0);
  const draftDiscountAmount =
    discountDraftType === 'fixed'
      ? Math.min(subtotal, draftDiscount)
      : (subtotal * Math.min(100, draftDiscount)) / 100;
  const expenseRecovery = expenses.reduce(
    (sum, row) => sum + (row.customer_charge ? (row.customer_amount ?? row.amount) : 0),
    0
  );
  const canApplyExpenses =
    expenses.length === 0 ||
    (expenseOptions?.allowed &&
      expenses.every(
        (row) => (!row.paid || expenseOptions.canPay) && (!row.notes || expenseOptions.canNote)
      ));
  const total = Math.max(0, Math.round((subtotal - discountAmount + expenseRecovery) * 100) / 100);
  const cardDenied = marketingCards.some(
    (card) =>
      !canScanCards ||
      (card.type === 'gift_card' ? !canAddGiftCard : !canAddCustomerCard) ||
      (!card.useForPayment && !canCollectBonus)
  );
  const cardQuote = useQuery({
    queryKey: [
      'checkout-card-plan',
      userId,
      access.branch_id,
      mode,
      total,
      marketingCards.map(({ id, useForPayment }) => [id, useForPayment])
    ],
    queryFn: ({ signal }) => quoteCheckoutCards(mode, total, marketingCards, signal),
    enabled: Boolean(
      !cardDenied && marketingCards.length && !couponBlocked && storeId === access.branch_id
    ),
    retry: false
  });
  const cardPlan =
    marketingCards.length && !cardDenied && !couponBlocked ? cardQuote.data : undefined;
  const cardBlocked = Boolean(
    marketingCards.length && (!cardPlan || cardQuote.isFetching || cardQuote.isError)
  );
  const remaining = Math.max(0, Math.round((total - (cardPlan?.applied ?? 0)) * 100) / 100);
  const paid =
    paidInput ??
    (paymentOpen && paymentTypes.includes(paymentType) && !ordered && !creditSale
      ? remaining.toFixed(2)
      : '');
  const split = useMemo(
    () => splitPayments && summarizeSplitPayments(splitPayments, remaining, !ordered),
    [splitPayments, remaining, ordered]
  );
  const paidAmount = split?.received ?? Math.max(0, Number(paid) || 0);
  const debt = split?.debt ?? Math.max(0, Math.round((remaining - paidAmount) * 100) / 100);
  const change =
    split?.change ?? (paymentType === 'cash' ? Math.max(0, paidAmount - remaining) : 0);
  const paymentMethod = split?.allocations[0]?.type ?? paymentType;
  const cardMethod = marketingCards.find((card) =>
    cardPlan?.cards.some((entry) => entry.id === card.id && entry.applied > 0)
  )?.type;
  const paidWithCardOnly = Boolean(remaining === 0 && cardMethod);
  const splitDenied = Boolean(
    split &&
    (!canSplitPayment || split.allocations.some(({ type }) => !paymentTypes.includes(type)))
  );
  const splitInvalid = Boolean(split?.invalid || splitDenied);
  const cardOverpayment = Boolean(
    cardMethod && paidAmount > 0 && (paidWithCardOnly || !paymentTypes.includes(paymentMethod))
  );
  const hasBankPayment = split
    ? split.allocations.some((row) => row.type === 'bank' && row.received > 0)
    : paymentType === 'bank' && paidAmount > 0;
  const bankDate = bankInput.date ?? date;
  const bankInfo = useMemo(() => {
    if (!hasBankPayment || !canUseBank) return;
    const values = { ...bankInput, date: bankDate };
    const fields = bankFields.flatMap((key) => {
      const value = values[key]?.trim();
      return value ? [[key, value]] : [];
    });
    return fields.length ? (Object.fromEntries(fields) as SaleBankInfo) : undefined;
  }, [hasBankPayment, canUseBank, bankFields, bankInput, bankDate]);
  const bankIncomplete = hasBankPayment && bankFields.some((field) => !bankInfo?.[field]);
  const shiftBlocked = shiftRequired && !shiftOpen;

  const draftForm = useMemo<HeldSaleDraft>(
    () => ({
      customerId: Number(customerId) || 0,
      representativeId: canEditRepresentative ? representativeId : undefined,
      walkIn: canEnterWalkIn && !customerId && (walkIn.name || walkIn.phone) ? walkIn : undefined,
      warehouseId: Number(warehouseId),
      items: cart,
      expenses,
      date,
      dueDate,
      discountPercent,
      fixedDiscount,
      paid: split ? Math.min(paidAmount, remaining) : paidAmount,
      paymentType: paymentMethod,
      bankInfo,
      paymentAllocations: splitDenied ? undefined : split?.allocations,
      couponCode: couponCode || undefined,
      couponLines,
      marketingCards,
      cardQuote: cardPlan,
      creditSale,
      delivery,
      notes,
      billing,
      shipping
    }),
    [
      customerId,
      representativeId,
      canEditRepresentative,
      canEnterWalkIn,
      walkIn,
      warehouseId,
      cart,
      expenses,
      date,
      dueDate,
      discountPercent,
      fixedDiscount,
      paidAmount,
      remaining,
      paymentMethod,
      bankInfo,
      split,
      splitDenied,
      couponCode,
      couponLines,
      marketingCards,
      cardPlan,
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
      paidInput,
      reservation: reservation.current,
      submission: submission.current,
      orderedDraftVersion: orderDraft.data?.version,
      orderedDraftWrite: draftRequest.current
    });
  }, [draftKey, restoredKey, draftForm, paidInput, orderDraft.data?.version]);

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => () => heldRequest.current?.abort(), [mode, storeId, warehouseId]);

  const refreshHeldSales = async (showLoader = false, filters = heldQuery) => {
    const selectedWarehouse = Number(warehouseId);
    if (!canHoldSales || !storeId || !selectedWarehouse) {
      setHeldResult(undefined);
      return;
    }
    heldRequest.current?.abort();
    const controller = new AbortController();
    heldRequest.current = controller;
    setHeldQuery(filters);
    if (showLoader) setHeldLoading(true);
    const options = {
      page: filters.page,
      perPage: 12,
      signal: controller.signal,
      query: {
        exclude_id: reservation.current?.cart.id,
        list_sort: JSON.stringify([{ id: 'createdAt', desc: filters.descending }]),
        list_filters: filters.date
          ? JSON.stringify([
              { id: 'createdAt', operator: 'eq', variant: 'date', value: filters.date }
            ])
          : undefined
      }
    };
    try {
      let result = await getHeldSales(storeId, selectedWarehouse, mode, options);
      if (controller.signal.aborted) return;
      if (filters.page > result.lastPage) {
        setHeldQuery({ ...filters, page: result.lastPage });
        result = await getHeldSales(storeId, selectedWarehouse, mode, {
          ...options,
          page: result.lastPage
        });
      }
      if (!controller.signal.aborted) setHeldResult(result);
    } catch (error) {
      if (!controller.signal.aborted && showLoader) {
        setHeldResult(undefined);
        toast.error(error instanceof Error ? error.message : t('common.error'));
      }
    } finally {
      if (!controller.signal.aborted) setHeldLoading(false);
    }
  };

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
    if (!ordered && paid === total.toFixed(2)) setPaid(null);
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
    draftRequest.current = null;
    reservation.current = null;
    setActiveHold(null);
    setCart([]);
    setExpenses([]);
    setQuery('');
    setProductSearch('');
    setCatalogPage(1);
    setCustomerId('');
    setRepresentativeId(undefined);
    setWalkIn({ name: '', phone: '' });
    setDate(localDate());
    setDueDate('');
    setPaid(null);
    setCouponCode('');
    setCouponInput('');
    setMarketingCards([]);
    setBankInput({});
    setSplitPayments(undefined);
    setDiscountPercent(0);
    setFixedDiscount(undefined);
    setDiscountDraftType('percent');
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
      paidInput,
      reservation: reservation.current,
      submission: submission.current,
      orderedDraftVersion: orderDraft.data?.version,
      orderedDraftWrite: draftRequest.current
    });
  }

  async function holdCurrentSale() {
    if (
      !canHoldSales ||
      !canApplyExpenses ||
      couponBlocked ||
      cardBlocked ||
      !storeId ||
      !warehouseId ||
      cart.length === 0
    )
      return;
    const customerName =
      customers?.find((customer) => String(customer.id) === customerId)?.name ?? '';
    setHolding(true);
    try {
      await holdSale(storeId, mode, draftForm, customerName, total, {
        durationMinutes:
          canEditHoldDuration && !reservation.current ? Number(reservationMinutes) : undefined,
        reservation: reservation.current?.cart
      });
      resetSale();
      void refreshHeldSales(false, initialHeldQuery);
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
    setRepresentativeId(canEditRepresentative ? draft.representativeId : undefined);
    setWalkIn(draft.walkIn ?? { name: '', phone: '' });
    setCart(
      draft.items.map((item) => ({
        ...item,
        stock: ordered || item.stock === null ? item.stock : Math.max(item.stock, item.quantity)
      }))
    );
    setExpenses(draft.expenses ?? []);
    setDate(draft.date || today);
    setDueDate(draft.dueDate);
    setDiscountPercent(draft.discountPercent);
    setFixedDiscount(draft.fixedDiscount);
    setDiscountDraftType(draft.fixedDiscount == null ? 'percent' : 'fixed');
    setDiscountDraft(String(draft.fixedDiscount ?? draft.discountPercent));
    setPaid(draft.paid ? String(draft.paid) : null);
    setCouponCode(draft.couponCode ?? '');
    setCouponInput(draft.couponCode ?? '');
    setMarketingCards(draft.marketingCards ?? []);
    setBankInput(draft.bankInfo ?? {});
    setSplitPayments(
      draft.paymentAllocations &&
        Object.fromEntries(
          draft.paymentAllocations.map(({ type, received }) => [type, String(received)])
        )
    );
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
    if (discountDraftType === 'fixed') {
      setFixedDiscount(draftDiscountAmount || undefined);
      setDiscountPercent(0);
    } else {
      setFixedDiscount(undefined);
      setDiscountPercent(Math.min(100, draftDiscount));
    }
    setDiscountOpen(false);
  }

  function orderSourcesReady() {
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
      return false;
    }
    return true;
  }

  function openPayment() {
    if (!cart.length || holding || submitting.current || shiftBlocked) return;
    if (!canSaveOrderDraft && !orderSourcesReady()) return;
    setPaymentOpen(true);
    if (!customers) void loadCustomers();
  }

  function toggleSplitPayment() {
    if (splitPayments) {
      setSplitPayments(undefined);
      setPaid(null);
    } else if (canSplitPayment && paymentTypes.length > 1) {
      setSplitPayments({ [paymentType]: paid });
    }
  }

  function salePayload(): SaleInput {
    return {
      mode,
      customerId: canEditCustomer && customerId ? Number(customerId) : undefined,
      representativeId: canEditRepresentative ? representativeId : undefined,
      walkIn: canEnterWalkIn && !customerId && (walkIn.name || walkIn.phone) ? walkIn : undefined,
      storeId: canSendStore ? storeId : undefined,
      warehouseId: canEditWarehouse ? Number(warehouseId) : undefined,
      items: cart.map((item) =>
        ordered && item.stock !== null && requiredQuantity(item) <= 0
          ? { ...item, supplierId: undefined, expectedDate: undefined }
          : item
      ),
      expenses,
      fixedDiscount: canApplyGlobalDiscount && fixedDiscount != null ? discountAmount : undefined,
      discountPercent: canEditDiscount ? (canApplyGlobalDiscount ? discountPercent : 0) : undefined,
      notes: canEditNotes ? notes : undefined,
      date: canEditDate ? date : undefined,
      dueDate: debt > 0 && canEditDueDate ? dueDate || undefined : undefined,
      paid: canEditPaid ? Math.min(paidAmount, remaining) + (cardPlan?.applied ?? 0) : undefined,
      received: canEditReceived
        ? split || paymentType === 'cash'
          ? paidAmount
          : Math.min(paidAmount, remaining)
        : undefined,
      bankInfo,
      paymentAllocations: split?.allocations,
      couponCode: couponLines ? couponCode : undefined,
      creditSale: !ordered && creditSale && debt > 0,
      paymentType:
        (paidWithCardOnly || !paymentTypes.includes(paymentMethod)) && cardMethod
          ? cardMethod
          : paymentMethod,
      marketingCards: marketingCards.length ? marketingCards : undefined,
      loyaltyCardId: canCollectBonus
        ? marketingCards.find((card) => !card.useForPayment)?.id
        : undefined,
      deliveryStatus: canEditDelivery ? (delivery ? 'delivered' : 'pending') : undefined,
      ...(canEditBilling ? { billing } : {}),
      ...(canEditShipping ? { shipping } : {})
    };
  }

  async function saveOrderDraft(payload: SaleInput) {
    const customerName = customers?.find((customer) => String(customer.id) === customerId)?.name
      ?? (orderDraft.data?.customerId === payload.customerId ? orderDraft.data?.customerName : '');
    const snapshot = orderedDraftSnapshot(
      payload,
      { sendPrice: canEditPrice, sendLineDiscount: canApplyLineDiscount },
      customerName ?? '',
      total,
      canEditPaymentType
    );
    const fingerprint = JSON.stringify(snapshot.form);
    const previous = draftRequest.current;
    if (previous?.version && previous.fingerprint === fingerprint) {
      return { id: previous.id, version: previous.version };
    }
    if (previous && previous.version === undefined && previous.fingerprint !== fingerprint) {
      throw new Error(t('orderedSales.retryUncertain'));
    }
    const id = previous?.id ?? orderDraft.data?.id ?? crypto.randomUUID();
    const version = previous?.version ?? orderDraft.data?.version;
    if (!version) draftRequest.current = { id, fingerprint };
    persistCurrentDraft();
    try {
      const saved = await saveCheckoutOrderedDraft(
        id, Number(warehouseId), snapshot, version, reservation.current?.cart
      );
      draftRequest.current = { ...saved, fingerprint };
      reservation.current = null;
      setActiveHold(null);
      persistCurrentDraft();
      return saved;
    } catch (error) {
      if (error instanceof PosApiError && error.statusCode < 500) {
        draftRequest.current = previous?.version ? previous : null;
        persistCurrentDraft();
      }
      throw error;
    }
  }

  async function saveOrderAndExit() {
    if (!canSaveOrderDraft || submitting.current || !warehouseId || !cart.length) return;
    submitting.current = true;
    setSaving(true);
    try {
      await saveOrderDraft(salePayload());
      resetSale();
      setPaymentOpen(false);
      setCatalogRevision((current) => current + 1);
      toast.success(t(draftId ? 'orderedSales.updated' : 'orderedSales.created'));
      if (canListOrderDrafts) navigate('/dashboard/accounting/order-sales/drafts');
      else if (draftMode) navigate('/dashboard/accounting/order-sales/create');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  async function completeSale(approvalReason?: string) {
    if (submitting.current || (draftMode && !canConfirmOrderDraft)) return;
    if (!canManageItems || !canApplyExpenses || couponBlocked || cardBlocked || shiftBlocked) return;
    if (bankIncomplete) {
      toast.error(t('sales.checkout.bankDetailsRequired'));
      return;
    }
    if (ordered && !customerId) {
      toast.error(t('sales.checkout.customerRequired'));
      return;
    }
    if (!orderSourcesReady()) {
      setPaymentOpen(false);
      return;
    }
    if (!warehouseId || !storeId || !cart.length || (!paymentTypes.includes(paymentMethod) && !cardMethod)) {
      toast.error(t('sales.validation.product'));
      return;
    }
    if (splitInvalid || cardOverpayment ||
      (!split && !canEditPaid && !canEditReceived && paidAmount > 0) ||
      (!ordered && debt > 0 && (!canCreateCreditSale || !creditSale || !customerId))
    ) {
      toast.error(t('sales.validation.payment'));
      return;
    }
    if (draftMode && !window.confirm(t('orderedSales.confirmPrompt'))) return;
    const payload = salePayload();

    submitting.current = true;
    setSaving(true);
    try {
      if (draftMode) payload.orderedDraft = await saveOrderDraft(payload);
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
      persistCurrentDraft();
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
      if (draftMode) navigate(canListOrderDrafts
        ? '/dashboard/accounting/order-sales/drafts'
        : '/dashboard/accounting/order-sales/create');
      if (autoPrintReceipt && canPrintReceipt) {
        void printSaleReceipt(result.id, t('sales.checkout.receiptTitle')).catch(
          (error: unknown) => {
            toast.error(t('sales.checkout.printReceiptFailed'), {
              description: error instanceof Error ? error.message : undefined
            });
          }
        );
      }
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

  if (!canOpenCheckout) {
    return (
      <PageContainer pageTitle={t('sales.checkout.title')} access={false}>
        {null}
      </PageContainer>
    );
  }
  if (draftId && !orderDraft.data) {
    return (
      <PageContainer pageTitle={t('orderedSales.title')}>
        {orderDraft.isError ? (
          <div className='space-y-3'>
            <p role='alert' className='text-destructive'>{orderDraft.error.message}</p>
            <Button onClick={() => void orderDraft.refetch()}>{t('branch.retry')}</Button>
          </div>
        ) : (
          <p role='status' className='flex items-center gap-2'><Spinner />{t('common.loading')}</p>
        )}
      </PageContainer>
    );
  }

  return (
    <PageContainer scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col overflow-y-auto lg:overflow-hidden'>
        <div className='grid flex-1 gap-3 lg:min-h-0 lg:grid-cols-[minmax(0,1.4fr)_minmax(22rem,1fr)]'>
          <Card className='h-[min(58dvh,36rem)] min-h-0 gap-0 py-0 lg:h-auto'>
            <CardHeader className='border-b py-4'>
              <div className='grid gap-3 2xl:grid-cols-[minmax(0,1fr)_12rem_auto]'>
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
                <Button
                  variant='outline'
                  size='icon-lg'
                  className='min-h-11'
                  aria-label={t(catalogDescending ? 'table.asc' : 'table.desc')}
                  title={t(catalogDescending ? 'table.asc' : 'table.desc')}
                  disabled={!canManageItems}
                  onClick={() => {
                    setCatalogDescending((previous) => !previous);
                    setCatalogPage(1);
                  }}
                >
                  <Icons.chevronsUpDown />
                </Button>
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
                      void refreshHeldSales(true, initialHeldQuery);
                    }}
                  >
                    <Icons.purchases />
                    {heldResult ? (
                      <span className='absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-primary px-1 text-center text-[0.65rem] leading-5 text-primary-foreground'>
                        {heldResult.total}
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
                    disabled={
                      holding || saving || !canApplyExpenses || couponBlocked || cardBlocked
                    }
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

              {can('invoice_detail.print') && (
                <Button
                  type='button'
                  variant='outline'
                  className='w-full'
                  disabled={
                    !cart.length ||
                    !storeId ||
                    !warehouseId ||
                    !canApplyExpenses ||
                    couponBlocked ||
                    cardBlocked ||
                    saving ||
                    holding
                  }
                  onClick={() => setReceiptOpen(true)}
                >
                  {t('sales.receiptPreview')}
                </Button>
              )}
              {expenseOptions?.allowed && (
                <Button
                  type='button'
                  variant='outline'
                  className='w-full justify-between'
                  disabled={saving || holding}
                  onClick={() => setExpenseOpen(true)}
                >
                  {t('sales.expense.title')}
                  {expenses.length > 0 && <Badge variant='secondary'>{expenses.length}</Badge>}
                </Button>
              )}
              {!canApplyExpenses && expenses.length > 0 && (
                <div className='space-y-2 rounded-lg border border-destructive/40 p-3'>
                  <p role='alert' className='text-sm text-destructive'>
                    {t('sales.expense.notAllowed')}
                  </p>
                  <Button type='button' size='sm' variant='outline' onClick={() => setExpenses([])}>
                    {t('sales.expense.removeAll')}
                  </Button>
                </div>
              )}
              {expenseRecovery > 0 && (
                <SummaryRow
                  label={t('sales.expense.recovery')}
                  value={'+' + formatCurrency(locale, expenseRecovery)}
                />
              )}
              {discountAmount > 0 ? (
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
                  !canApplyExpenses ||
                  (paymentTypes.length === 0 && !canScanCards && !canSaveOrderDraft) ||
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
                <Popover
                  open={discountOpen}
                  onOpenChange={(open) => {
                    if (open) {
                      setDiscountDraftType(fixedDiscount == null ? 'percent' : 'fixed');
                      setDiscountDraft(String(fixedDiscount ?? discountPercent));
                    }
                    setDiscountOpen(open);
                  }}
                >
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
                    <div
                      className='grid grid-cols-2 gap-1'
                      role='group'
                      aria-label={t('sales.discount')}
                    >
                      {(['percent', 'fixed'] as const).map((type) => (
                        <Button
                          key={type}
                          type='button'
                          aria-pressed={discountDraftType === type}
                          variant={discountDraftType === type ? 'default' : 'outline'}
                          onClick={() => {
                            setDiscountDraftType(type);
                            setDiscountDraft(
                              type === 'fixed'
                                ? String(fixedDiscount ?? 0)
                                : String(discountPercent)
                            );
                          }}
                        >
                          {t(type === 'fixed' ? 'documentEditor.fixed' : 'documentEditor.percent')}
                        </Button>
                      ))}
                    </div>
                    <LabeledInput
                      label={t(
                        discountDraftType === 'fixed'
                          ? 'documentEditor.fixed'
                          : 'sales.discountPercent'
                      )}
                      type='number'
                      inputMode='decimal'
                      min={0}
                      max={discountDraftType === 'fixed' ? subtotal : 100}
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
                        value={'- ' + formatCurrency(locale, draftDiscountAmount)}
                      />
                      <SummaryRow
                        label={t('sales.checkout.newTotal')}
                        value={formatCurrency(
                          locale,
                          subtotal - draftDiscountAmount + expenseRecovery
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
        sales={heldResult?.items ?? []}
        total={heldResult?.total ?? 0}
        lastPage={heldResult?.lastPage ?? 1}
        query={heldQuery}
        onQueryChange={(query) => void refreshHeldSales(true, query)}
        loading={heldLoading}
        restoringId={restoringId}
        deletingId={deletingId}
        onContinue={(sale) => void continueHeldSale(sale)}
        onDelete={(sale) => void removeHeldSale(sale)}
      />

      {receiptOpen && !couponBlocked && !cardBlocked && can('invoice_detail.print') && (
        <CheckoutReceiptDialog
          draft={draftForm}
          storeId={storeId}
          mode={mode}
          total={total}
          customerName={
            customers?.find((customer) => String(customer.id) === customerId)?.name || walkIn.name
          }
          onClose={() => setReceiptOpen(false)}
        />
      )}

      {expenseOpen && expenseOptions?.allowed && (
        <CheckoutExpensesDialog
          options={expenseOptions}
          expenses={expenses}
          onChange={setExpenses}
          onClose={() => setExpenseOpen(false)}
          onCategoryAdded={(category) =>
            setExpenseOptions((current) =>
              current
                ? {
                    ...current,
                    categories: [
                      ...current.categories.filter(({ id }) => id !== category.id),
                      category
                    ]
                  }
                : current
            )
          }
        />
      )}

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
        printReceipt={canPrintReceipt ? autoPrintReceipt : undefined}
        onPrintReceiptChange={setAutoPrintReceipt}
        bankIncomplete={bankIncomplete}
        bankPanel={
          hasBankPayment && bankFields.length > 0 && (
            <div className='space-y-2 rounded-lg border p-3'>
              <div className='grid gap-3 sm:grid-cols-3'>
                {bankFields.map((field) => {
                  const label = t(field === 'ac_no'
                    ? 'financePayment.account'
                    : field === 't_no'
                      ? 'financePayment.transaction'
                      : 'financePayment.transactionDate');
                  const update = (value: string) => setBankInput((previous) => ({ ...previous, [field]: value }));
                  if (field === 'date') {
                    return <LabeledInput key={field} label={label} type='date' className='h-11'
                      value={bankDate} disabled={saving} required onChange={update} />;
                  }
                  const id = 'checkout-bank-' + field;
                  return <Field key={field}>
                    <FieldLabel htmlFor={id}>{label}</FieldLabel>
                    <CheckoutSearchInput id={id} value={bankInput[field] ?? ''} onChange={update}
                      placeholder={label} searchLabel={t('common.apply')} disabled={saving} required />
                  </Field>;
                })}
              </div>
              {bankIncomplete && <p role='status' className='text-sm text-muted-foreground'>{t('sales.checkout.bankDetailsRequired')}</p>}
            </div>
          )
        }
        couponBlocked={couponBlocked}
        cardBlocked={cardBlocked}
        cardOverpayment={cardOverpayment}
        cardApplied={cardPlan?.applied ?? 0}
        cardPanel={
          paymentOpen &&
          (canScanCards || marketingCards.length > 0) && (
            <CheckoutMarketingCards
              mode={mode}
              cards={marketingCards}
              quote={cardPlan}
              quoteLoading={cardQuote.isFetching}
              quoteError={cardDenied ? t('common.actionDenied') : cardQuote.error?.message}
              canScan={canScanCards}
              canCollectBonus={canCollectBonus}
              onChange={setMarketingCards}
              disabled={saving}
            />
          )
        }
        couponPanel={
          (canUseCoupon || couponCode) && (
            <div className='space-y-2 rounded-lg border p-3'>
              {canUseCoupon && (
                <CheckoutSearchInput
                  value={couponInput}
                  onChange={setCouponInput}
                  onSearch={(value) => {
                    const code = value.trim();
                    if (couponCode === code) void couponQuote.refetch();
                    else setCouponCode(code);
                  }}
                  placeholder={t('marketing.coupon.field.code')}
                  searchLabel={t('sales.checkout.applyCoupon')}
                  searching={couponQuote.isFetching}
                  disabled={saving}
                />
              )}
              {couponCode && (
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <p className='break-all text-sm font-medium'>
                    {couponLines && !couponQuote.isError
                      ? t('sales.checkout.appliedCoupon', { code: couponCode })
                      : couponCode}
                  </p>
                  <Button
                    type='button'
                    variant='outline'
                    disabled={saving}
                    onClick={() => {
                      setCouponCode('');
                      setCouponInput('');
                    }}
                  >
                    {t('sales.checkout.removeCoupon')}
                  </Button>
                </div>
              )}
              {couponCode && (couponQuote.isError || !canUseCoupon) && (
                <p role='alert' className='text-sm text-destructive'>
                  {couponQuote.error?.message ?? t('common.actionDenied')}
                </p>
              )}
            </div>
          )
        }
        representativePicker={
          paymentOpen &&
          canEditRepresentative && (
            <CheckoutRepresentativePicker
              mode={mode}
              value={representativeId}
              disabled={saving}
              onChange={setRepresentativeId}
            />
          )
        }
        customers={customers ?? []}
        customerLoading={customerLoading}
        customerError={customerError}
        onSearchCustomers={(search) => void loadCustomers(search)}
        customerList={customerList}
        onCustomerPage={(page, descending) =>
          void loadCustomers(customerList.search, page, descending)
        }
        returnFocus={searchRef}
        paymentTypes={paymentTypes}
        paymentType={paymentType}
        splitPayment={splitPayments}
        canSplitPayment={canSplitPayment && paymentTypes.length > 1}
        splitDenied={splitDenied}
        splitInvalid={splitInvalid}
        onToggleSplit={toggleSplitPayment}
        onSplitChange={setSplitPayments}
        paid={paid}
        creditSale={creditSale}
        dueDate={dueDate}
        total={total}
        debt={debt}
        change={change}
        saving={saving}
        onSaveDraft={canSaveOrderDraft ? () => void saveOrderAndExit() : undefined}
        canComplete={!draftMode || canConfirmOrderDraft}
        draftMode={draftMode}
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
  total,
  lastPage,
  query,
  onQueryChange,
  loading,
  restoringId,
  deletingId,
  onContinue,
  onDelete
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sales: HeldSale[];
  total: number;
  lastPage: number;
  query: HeldQuery;
  onQueryChange: (query: HeldQuery) => void;
  loading: boolean;
  restoringId: string;
  deletingId: string;
  onContinue: (sale: HeldSale) => void;
  onDelete: (sale: HeldSale) => void;
}) {
  const { locale, t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <div className='flex items-center gap-3'>
            <span className='flex size-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600'>
              <Icons.clock className='size-5' />
            </span>
            <div>
              <DialogTitle>{t('sales.checkout.heldSales')}</DialogTitle>
              <DialogDescription>
                {t('sales.checkout.heldCount', { count: total })}
              </DialogDescription>
            </div>
          </div>
          <div className='mt-3 flex flex-wrap gap-2'>
            <Input
              type='date'
              className='w-auto'
              aria-label={t('reportSuite.column.date')}
              value={query.date}
              onChange={(event) => onQueryChange({ ...query, page: 1, date: event.target.value })}
            />
            <Button
              variant='outline'
              onClick={() => onQueryChange({ ...query, page: 1, descending: !query.descending })}
            >
              {t('reportSuite.column.date')} ? {t(query.descending ? 'table.desc' : 'table.asc')}
            </Button>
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
        <DialogFooter className='m-0 flex-row items-center justify-between rounded-none px-4 py-3'>
          <Button
            variant='outline'
            disabled={loading || query.page <= 1}
            onClick={() => onQueryChange({ ...query, page: query.page - 1 })}
          >
            {t('table.previousPage')}
          </Button>
          <span className='text-sm tabular-nums text-muted-foreground'>
            {t('table.pageOf', { page: query.page, total: lastPage })}
          </span>
          <Button
            variant='outline'
            disabled={loading || query.page >= lastPage}
            onClick={() => onQueryChange({ ...query, page: query.page + 1 })}
          >
            {t('table.nextPage')}
          </Button>
        </DialogFooter>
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
  representativePicker,
  couponPanel,
  couponBlocked,
  cardBlocked,
  cardOverpayment,
  cardApplied,
  cardPanel,
  bankPanel,
  bankIncomplete,
  printReceipt,
  onPrintReceiptChange,
  customers,
  customerLoading,
  customerError,
  onSearchCustomers,
  customerList,
  onCustomerPage,
  returnFocus,
  paymentTypes,
  paymentType,
  splitPayment,
  canSplitPayment,
  splitDenied,
  splitInvalid,
  onToggleSplit,
  onSplitChange,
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
  onSaveDraft,
  canComplete,
  draftMode,
  approvalPanel
}: {
  open: boolean;
  ordered: boolean;
  walkIn: { name: string; phone: string };
  canEnterWalkIn: boolean;
  onWalkInChange: (value: { name: string; phone: string }) => void;
  onOpenChange: (open: boolean) => void;
  customerId: string;
  representativePicker: React.ReactNode;
  couponPanel: React.ReactNode;
  couponBlocked: boolean;
  cardBlocked: boolean;
  cardOverpayment: boolean;
  cardApplied: number;
  cardPanel: React.ReactNode;
  bankPanel: React.ReactNode;
  bankIncomplete: boolean;
  printReceipt?: boolean;
  onPrintReceiptChange: (value: boolean) => void;
  customers: SaleOptions['customers'];
  customerLoading: boolean;
  customerError: string;
  onSearchCustomers: (search: string) => void;
  customerList: { page: number; lastPage: number; descending: boolean };
  onCustomerPage: (page: number, descending: boolean) => void;
  returnFocus: React.RefObject<HTMLInputElement | null>;
  paymentTypes: SalePaymentType[];
  paymentType: SalePaymentType;
  splitPayment?: SplitPaymentInputs;
  canSplitPayment: boolean;
  splitDenied: boolean;
  splitInvalid: boolean;
  onToggleSplit: () => void;
  onSplitChange: (values: SplitPaymentInputs) => void;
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
  onSaveDraft?: () => void;
  canComplete: boolean;
  draftMode: boolean;
  approvalPanel?: React.ReactNode;
}) {
  const { locale, t } = useI18n();
  const [customerSearch, setCustomerSearch] = useState('');
  const customerLabel = customers.find((customer) => String(customer.id) === customerId)?.name;
  const totals = (
    <div className='space-y-2 rounded-xl bg-muted/40 p-3 sm:col-start-1 [&_strong]:text-lg sm:[&_strong]:text-xl'>
      <SummaryRow label={t('sales.total')} value={formatCurrency(locale, total)} />
      {cardApplied > 0 && (
        <SummaryRow
          label={t('sales.checkout.marketingCardPaid')}
          value={formatCurrency(locale, cardApplied)}
        />
      )}
      <SummaryRow label={t('sales.debt')} value={formatCurrency(locale, debt)} />
      {(splitPayment ? change > 0 : paymentType === 'cash') ? (
        <SummaryRow label={t('sales.change')} value={formatCurrency(locale, change)} />
      ) : null}
    </div>
  );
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
          {canEditCustomer && customerList.lastPage > 1 && (
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <Button
                variant='outline'
                size='sm'
                disabled={customerLoading || customerList.page <= 1}
                onClick={() => onCustomerPage(customerList.page - 1, customerList.descending)}
              >
                {t('table.previousPage')}
              </Button>
              <span className='text-sm tabular-nums'>
                {t('table.pageOf', { page: customerList.page, total: customerList.lastPage })}
              </span>
              <Button
                variant='outline'
                size='sm'
                disabled={customerLoading || customerList.page >= customerList.lastPage}
                onClick={() => onCustomerPage(customerList.page + 1, customerList.descending)}
              >
                {t('table.nextPage')}
              </Button>
              <Button
                variant='outline'
                size='sm'
                disabled={customerLoading}
                onClick={() => onCustomerPage(1, !customerList.descending)}
              >
                {t(customerList.descending ? 'table.desc' : 'table.asc')}
              </Button>
            </div>
          )}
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
            {representativePicker}
            {couponPanel}
            {cardPanel}
            {cardOverpayment && (
              <p role='alert' className='text-sm text-destructive'>
                {t('sales.checkout.cardPaidInFull')}
              </p>
            )}
            {(canSplitPayment || splitPayment) && (
              <Button
                type='button'
                variant='outline'
                className='min-h-11'
                disabled={saving}
                onClick={onToggleSplit}
              >
                {t(splitPayment ? 'sales.checkout.singlePayment' : 'sales.checkout.splitPayment')}
              </Button>
            )}
            {splitPayment ? (
              <div className='space-y-3'>
                {splitDenied ? (
                  <p role='alert' className='text-sm text-destructive'>
                    {t('common.actionDenied')}
                  </p>
                ) : (
                  <CheckoutSplitPaymentFields
                    types={paymentTypes}
                    values={splitPayment}
                    total={Math.max(0, total - cardApplied)}
                    onChange={onSplitChange}
                    disabled={saving}
                    invalid={splitInvalid}
                  />
                )}
                {totals}
              </div>
            ) : (
              <>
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
                      onClick={() => onPaidChange(Math.max(0, total - cardApplied).toFixed(2))}
                    >
                      {t('sales.checkout.exactPayment')}
                    </Button>
                  </div>
                  {canEditPaid ? (
                    <div className='sm:col-start-2 sm:row-span-2 sm:row-start-1'>
                      <TouchKeypad value={paid} onChange={onPaidChange} disabled={saving} large />
                    </div>
                  ) : null}
                  {totals}
                </div>
              </>
            )}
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
            {printReceipt !== undefined && (
              <label className='flex min-h-12 items-center justify-between gap-3 rounded-xl border p-3 text-sm font-medium'>
                {t('sales.checkout.printReceiptAfterSale')}
                <Switch
                  checked={printReceipt}
                  disabled={saving}
                  onCheckedChange={onPrintReceiptChange}
                />
              </label>
            )}
            {bankPanel}
            {approvalPanel}
          </div>
        </ScrollArea>
        <DialogFooter className='m-0 rounded-none px-6 py-4'>
          {onSaveDraft && (
            <Button variant='outline' className='h-11' disabled={saving} onClick={onSaveDraft}>
              {t('orderedSales.save')}
            </Button>
          )}
          <Button
            variant='outline'
            className='h-11'
            disabled={saving}
            onClick={() => onOpenChange(false)}
          >
            {t('common.cancel')}
          </Button>
          {canComplete && (
            <Button
              className='h-11'
              disabled={
                saving ||
                (ordered && !customerId) ||
                (paymentTypes.length === 0 && cardApplied <= 0) ||
                splitInvalid ||
                bankIncomplete ||
                couponBlocked ||
                cardBlocked ||
                cardOverpayment ||
                (!ordered && debt > 0 && (!creditSale || !customerId))
              }
              onClick={onComplete}
            >
              {saving ? <Spinner /> : <Icons.check data-icon='inline-start' />}
              {t(draftMode ? 'orderedSales.confirm' : ordered ? 'sales.checkout.completeOrder' : 'sales.completeSale')}
            </Button>
          )}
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
