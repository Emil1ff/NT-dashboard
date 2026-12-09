import type {
  HeldSale,
  HeldSaleDraft,
  InvoiceDeliveryStatus,
  InvoicePaymentRow,
  SaleAddress,
  SaleBankField,
  SaleBankInfo,
  SaleCreateResult,
  SaleCouponLine,
  SaleCardQuote,
  SaleMarketingCard,
  SaleInput,
  SaleExpense,
  SaleExpenseOptions,
  SaleMode,
  SaleOptions,
  SalePaymentAllocation,
  SalePriceApproval,
  SalePriceReview,
  SaleRecord,
  SalesResponse
} from './salesTypes';
import { posRawRequest, posRequest } from '@services/api/pos/posClient';
import type {
  DocumentChoice,
  DocumentEditorData,
  DocumentEditorPatch,
  DocumentProductChoice
} from '@services/api/core/documentEditorTypes';
import { posCollection, posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import {
  id,
  number,
  record,
  relationName,
  rows,
  text,
  type PosRecord
} from '@services/api/pos/posPayload';

function salePaymentType(value: unknown): SaleRecord['paymentType'] {
  const normalized = text(value).trim().toLocaleLowerCase();
  if (normalized === 'cash' || normalized === 'nağd') return 'cash';
  if (normalized === 'bank' || normalized === 'bank köçürməsi') return 'bank';
  if (
    normalized === 'card_to_card' ||
    normalized === 'card' ||
    normalized === 'online' ||
    normalized === 'kart'
  )
    return 'card';
  return undefined;
}

export function isInvoiceDeliveryStatus(value: unknown): value is InvoiceDeliveryStatus {
  return (
    value === 'pending' || value === 'processing' || value === 'delivered' || value === 'canceled'
  );
}

function saleAddress(value: unknown): SaleAddress {
  const item = record(value);
  return {
    name: text(item.name),
    email: text(item.email),
    phone: text(item.phone ?? item.phone_number),
    addressLine1: text(item.address_line_1),
    addressLine2: text(item.address_line_2),
    city: text(item.city),
    state: text(item.state),
    zip: text(item.zip),
    country: text(item.country)
  };
}

function addressBody(value: SaleAddress & { printOnReceipt?: boolean }) {
  return {
    name: value.name,
    email: value.email,
    phone: value.phone,
    address_line_1: value.addressLine1,
    address_line_2: value.addressLine2,
    city: value.city,
    state: value.state,
    zip: value.zip,
    country: value.country,
    ...(value.printOnReceipt !== undefined ? { print_on_receipt: value.printOnReceipt } : {})
  };
}

function flag(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'true';
}

function saleOptions(value: unknown) {
  return rows(value)
    .map((item) => ({ id: id(item.id), name: text(item.name).trim() }))
    .filter((item) => item.id > 0 && item.name);
}

export async function getSaleCatalog(
  mode: SaleMode,
  search = '',
  categoryId = 'all',
  page = 1,
  signal?: AbortSignal,
  descending = false,
  warehouseIdForDraft?: number
) {
  const response = record(
    await posRequest(`api/v100/admin/invoices/checkout/catalog/${mode}`, {
      query: {
        search: search || undefined,
        category_id: categoryId === 'all' ? undefined : categoryId,
        sort_direction: descending ? 'desc' : 'asc',
        page,
        warehouse_id: mode === 'ordered' ? warehouseIdForDraft : undefined
      },
      signal
    })
  );
  const expense = record(response.expense_options);
  const expenseOptions: SaleExpenseOptions = {
    allowed: flag(expense.allowed),
    canPay: flag(expense.can_pay),
    canNote: flag(expense.can_note),
    canCreateCategory: flag(expense.can_create_category),
    categories: saleOptions(expense.categories)
  };
  const warehouseId = id(response.warehouse_id);
  const products: SaleOptions['products'] = rows(response.products)
    .map((item) => ({
      id: id(item.id),
      productId: id(item.product_id),
      infoId: id(item.product_info_id) || undefined,
      warehouseId,
      name: text(item.name),
      code: text(item.code),
      barcode: text(item.barcode),
      stock: item.stock == null ? null : number(item.stock),
      inStock: item.in_stock === undefined ? number(item.stock) > 0 : flag(item.in_stock),
      price: number(item.price),
      imageUrl: text(item.image_url) || undefined,
      categoryId: id(item.category_id) || undefined
    }))
    .filter((item) => item.id > 0 && item.productId > 0);
  return {
    products,
    warehouseId,
    storeId: id(response.store_id),
    date: text(response.date),
    shiftRequired: flag(response.shift_required),
    shiftOpen: flag(response.shift_open),
    closeableShiftId: id(response.shift_id) || undefined,
    shiftOpening: {
      locked: flag(record(response.shift_opening).locked),
      amount: text(record(response.shift_opening).amount)
    },
    hasMore: flag(response.has_more),
    categories: saleOptions(response.categories),
    expenseOptions,
    bankFields: Array.isArray(response.bank_fields) ? response.bank_fields.filter(isBankField) : [],
    suppliers: saleOptions(response.suppliers)
  };
}

export function openCheckoutShift(storeId: number, openingAmount?: number, openingNote?: string) {
  return posRequest('api/v100/admin/cashier-shifts', {
    method: 'POST',
    body: JSON.stringify({
      store_id: storeId,
      opening_amount: openingAmount,
      opening_note: openingNote
    })
  });
}

function saleMarketingCard(raw: unknown): SaleMarketingCard | undefined {
  const row = record(raw);
  if ((row.type !== 'gift_card' && row.type !== 'customer_card') || id(row.id) <= 0) return;
  return {
    id: id(row.id),
    type: row.type,
    name: text(row.name) || undefined,
    barcode: text(row.barcode) || undefined,
    balance: row.balance == null ? undefined : number(row.balance),
    useForPayment: row.use_for_payment !== false
  };
}

export async function lookupCheckoutCard(mode: SaleMode, barcode: string, signal: AbortSignal) {
  const raw = await posRequest<unknown>(`api/v100/admin/invoices/checkout/cards/lookup/${mode}`, {
    method: 'POST',
    signal,
    body: JSON.stringify({ barcode })
  });
  return saleMarketingCard(raw);
}

export function quoteCheckoutCards(
  mode: SaleMode,
  payable: number,
  cards: SaleMarketingCard[],
  signal: AbortSignal
) {
  return posRequest<SaleCardQuote>(`api/v100/admin/invoices/checkout/cards/quote/${mode}`, {
    method: 'POST',
    signal,
    body: JSON.stringify({
      payable,
      cards: cards.map(({ id, useForPayment }) => ({ id, use_for_payment: useForPayment }))
    })
  });
}

function saleCardPayment({ id, type, useForPayment }: SaleMarketingCard) {
  return { id, type, use_for_payment: useForPayment };
}

export function quoteCheckoutCoupon(
  mode: SaleMode,
  code: string,
  items: Pick<
    SaleInput['items'][number],
    'productId' | 'productName' | 'quantity' | 'unitPrice' | 'discountPercent'
  >[],
  signal: AbortSignal
) {
  return posRequest<{ lines: SaleCouponLine[] }>(
    `api/v100/admin/invoices/checkout/coupon-quote/${mode}`,
    {
      method: 'POST',
      signal,
      body: JSON.stringify({
        code,
        items: items.map((item) => ({
          product_id: item.productId,
          name: item.productName,
          quantity: item.quantity,
          price: item.unitPrice,
          discount: item.discountPercent
        }))
      })
    }
  );
}

export async function getCheckoutRepresentatives(
  mode: SaleMode,
  search: string,
  page: number,
  signal: AbortSignal
) {
  const result = await posPage(`api/v100/admin/invoices/checkout/representatives/${mode}`, {
    page,
    perPage: 12,
    query: { search: search.trim() || undefined },
    signal
  });
  return { items: saleOptions(result.items), lastPage: result.lastPage };
}

export async function getSaleCustomers(
  mode: SaleMode,
  search: string,
  page: number,
  descending: boolean
) {
  const payload = record(
    await posRequest('api/v100/admin/invoices/checkout/customers/' + mode, {
      query: {
        search: search || undefined,
        page,
        list_sort: JSON.stringify([{ id: 'name', desc: descending }])
      }
    })
  );
  return {
    items: saleOptions(payload.customers),
    lastPage: number(record(payload.meta).last_page, 1)
  };
}

export async function getSales(mode: SaleMode, options: PosPageOptions): Promise<SalesResponse> {
  const invoices = await posPage(
    mode === 'ordered' ? 'api/v100/admin/invoices/backorder' : 'api/v100/admin/invoice-list',
    { ...options, query: { ...options.query, sale_mode: mode === 'normal' ? mode : undefined } }
  );
  const items: SaleRecord[] = invoices.items.map((item) => ({
    id: id(item.id),
    canEdit: item.can_edit === true,
    invoiceNumber: text(item.invoice_number),
    warehouse: relationName(item.warehouse) || text(item.warehouse_name),
    warehouseId: id(item.warehouse_id),
    date: text(item.date),
    customerName: text(item.customer_name),
    total: number(item.total),
    paid: number(item.total_paid),
    debt: number(item.due),
    paymentType: salePaymentType(item.payment_type),
    status: item.status === 'pending' ? 'draft' : 'completed',
    deliveryStatus: isInvoiceDeliveryStatus(item.delivery_status) ? item.delivery_status : undefined
  }));
  return {
    success: true,
    items,
    total: invoices.total,
    page: invoices.page,
    lastPage: invoices.lastPage
  };
}

export async function getSalesWarehouseNames(): Promise<Map<number, string>> {
  const warehouses = await posCollection('api/v100/admin/warehouses');
  return new Map(warehouses.map((item) => [id(item.id), text(item.name)]));
}

export interface SupplierSaleOrder {
  supplier_id: number;
  supplier_name: string;
  items: {
    product_name: string;
    attribute: string;
    unit_label?: string;
    quantity: number;
    purchase_price: number;
    total: number;
  }[];
  total: number;
  paid_total: number;
  due_total: number;
  message: string;
  pdf_url?: string | null;
  whatsapp_url?: string | null;
  note?: string;
}

export function getSaleSupplierOrders(invoiceId: number, signal: AbortSignal) {
  return posRequest<{ orders: SupplierSaleOrder[] }>(
    `api/v100/admin/invoices/${invoiceId}/supplier-orders`,
    { signal }
  );
}

export function saveSaleSupplierNote(invoiceId: number, supplierId: number, note: string) {
  return posRequest(`api/v100/admin/invoices/${invoiceId}/supplier-notes`, {
    method: 'POST',
    body: JSON.stringify({ supplier_id: supplierId, note })
  });
}

export function getSaleDetail(invoiceId: number): Promise<PosRecord> {
  return posRequest<PosRecord>(`api/v100/admin/invoice-details/${invoiceId}`);
}

export function getInvoiceEditor(invoiceId: number, signal?: AbortSignal) {
  return posRequest<DocumentEditorData>(`api/v100/admin/invoices/${invoiceId}/editor`, { signal });
}

export async function lookupInvoiceEditorCustomers(
  invoiceId: number,
  search: string,
  signal?: AbortSignal
) {
  const result = await posRequest<{ choices: DocumentChoice[] }>(
    `api/v100/admin/invoices/${invoiceId}/editor/customers`,
    { query: { search }, signal }
  );
  return result.choices;
}

export function updateInvoiceEditor(invoiceId: number, patch: DocumentEditorPatch) {
  return posRequest(`api/v100/admin/invoices/${invoiceId}/editor`, {
    method: 'PATCH',
    body: JSON.stringify(patch)
  });
}

export function lookupInvoiceEditorProducts(
  id: number,
  search: string,
  page: number,
  descending: boolean,
  signal: AbortSignal
) {
  return posRequest<{ products: DocumentProductChoice[]; has_more: boolean }>(
    'api/v100/admin/invoices/' + id + '/editor/products',
    { query: { search, page, sort_direction: descending ? 'desc' : 'asc' }, signal }
  );
}

export async function getInvoicePayments(invoiceId: number, options: PosPageOptions) {
  const response = await posRequest<{
    items: InvoicePaymentRow[];
    columns: string[];
    meta: { total: number };
  }>('api/v100/admin/invoices/payments/' + invoiceId, {
    query: { ...options.query, page: options.page, per_page: options.perPage },
    signal: options.signal
  });
  return { ...response, total: response.meta.total };
}

export function deleteInvoicePayment(paymentId: number) {
  return posRequest(`api/v100/admin/invoices/payments/${paymentId}/delete`, { method: 'DELETE' });
}

export function changeSaleDelivery(invoiceId: number, status: InvoiceDeliveryStatus) {
  return posRequest(`api/v100/admin/invoices/delivered/${invoiceId}/${status}`, { method: 'POST' });
}

function supplierLine(item: SaleInput['items'][number]) {
  return {
    order_from_supplier: item.orderFromSupplier || undefined,
    purchase_supplier_id: item.supplierId || undefined,
    purchase_expected_delivery_date: item.expectedDate || undefined
  };
}

type SaleSubmissionOptions = { sendPrice: boolean; sendLineDiscount: boolean };

function isBankField(value: unknown): value is SaleBankField {
  return value === 'ac_no' || value === 't_no' || value === 'date';
}

function readBankInfo(value: unknown): SaleBankInfo | undefined {
  const fields = Object.entries(record(value)).filter(([key, value]) => isBankField(key) && typeof value === 'string' && value);
  return fields.length ? Object.fromEntries(fields) : undefined;
}

function paymentBreakdowns(allocations?: SalePaymentAllocation[], bankInfo?: SaleBankInfo) {
  return allocations?.map(({ type, received, amount }) => ({
    payment_type: type === 'card' ? 'online' : type,
    amount,
    received_amount: received,
    ...(type === 'bank' && bankInfo ? { bank_info: bankInfo } : {})
  }));
}

function saleSubmissionBody(values: SaleInput, options: SaleSubmissionOptions) {
  const ordered = values.mode === 'ordered';
  return {
    ordered_draft_id: ordered ? values.orderedDraft?.id : undefined,
    ordered_draft_version: ordered ? values.orderedDraft?.version : undefined,
    pos_cart_id: values.reservation?.id,
    pos_cart_version: values.reservation?.version,
    normal_sale: !ordered,
    date: values.date,
    due_date: values.dueDate,
    store_id: values.storeId,
    warehouse_id: values.warehouseId,
    customer_id: values.customerId,
    sale_representative_id: values.representativeId,
    walkin_customer: values.walkIn
      ? { full_name: values.walkIn.name, phone: values.walkIn.phone }
      : undefined,
    payment_type: values.paymentType === 'card' ? 'online' : values.paymentType,
    total_paid: values.paid,
    received_amount: values.received,
    payment_breakdowns: paymentBreakdowns(values.paymentAllocations, values.bankInfo),
    bank_info: values.bankInfo,
    coupon: values.couponCode ? { code: values.couponCode } : undefined,
    payment_cards: values.marketingCards?.map(saleCardPayment),
    marketing_customer_card_id: values.loyaltyCardId,
    credit_sale: values.creditSale || undefined,
    discount: values.fixedDiscount ?? values.discountPercent,
    discount_type:
      values.fixedDiscount != null ? 'fixed' : values.discountPercent ? 'percent' : undefined,
    notes: values.notes || undefined,
    expenses: values.expenses?.length ? values.expenses : undefined,
    billing: values.billing ? addressBody(values.billing) : undefined,
    shipping: values.shipping ? addressBody(values.shipping) : undefined,
    is_delivered: values.deliveryStatus ? values.deliveryStatus === 'delivered' : undefined,
    backorder_fulfillment_type:
      ordered && values.items.some((item) => item.supplierId) ? 'purchase_order' : undefined,
    items: values.items.map((item) => ({
      product_stock_id: item.productStockId,
      product_info_id: item.productInfoId,
      product_id: item.productId,
      name: item.productName,
      quantity: item.quantity,
      price: options.sendPrice ? item.unitPrice : undefined,
      ...(options.sendLineDiscount && item.discountPercent > 0
        ? { discount: item.discountPercent, discount_type: 'percent' }
        : {}),
      ...(ordered ? supplierLine(item) : {})
    }))
  };
}

export function orderedDraftSnapshot(
  values: SaleInput,
  options: SaleSubmissionOptions,
  customerName: string,
  total: number,
  canEditPaymentType: boolean
) {
  const { items, payment_type, ...form } = saleSubmissionBody(values, options);
  return {
    customer_name: customerName,
    total,
    form: {
      ...form,
      payment_type: canEditPaymentType || values.paid || values.received ? payment_type : undefined,
      items: items.map((item, index) => ({
        ...item,
        sku: values.items[index].code,
        stock_quantity: values.items[index].stock
      }))
    }
  };
}

export async function requestSalePriceApproval(
  values: SaleInput,
  submissionKey: string,
  options: SaleSubmissionOptions,
  reason: string
) {
  const response = await posRequest<{ approval: SalePriceApproval }>(
    'api/v100/admin/invoices/price-approval/request',
    {
      method: 'POST',
      body: JSON.stringify({
        ...saleSubmissionBody(values, options),
        submission_key: submissionKey,
        price_approval_reason: reason
      })
    }
  );
  return response.approval;
}

export async function getSalePriceApproval(id: number, signal?: AbortSignal) {
  const response = await posRequest<{ approval: SalePriceApproval }>(
    'api/v100/admin/sale-price-approvals/' + id,
    { signal }
  );
  return response.approval;
}

export function getSalePriceReviews(
  page: number,
  signal?: AbortSignal,
  status?: string,
  report = false,
  fromDate?: string,
  toDate?: string,
  perPage = 20,
  tableQuery?: PosPageOptions['query']
) {
  return posRequest<{ data: SalePriceReview[]; last_page: number }>(
    'api/v100/admin/sale-price-approvals',
    {
      query: {
        ...tableQuery,
        page,
        per_page: perPage,
        status: status || undefined,
        report: report ? 1 : undefined,
        from_date: fromDate || undefined,
        to_date: toDate || undefined
      },
      signal
    }
  );
}

export function decideSalePriceApproval(
  id: number,
  action: 'approve' | 'reject',
  fingerprint: string,
  note: string
) {
  return posRequest('api/v100/admin/sale-price-approvals/' + id + '/' + action, {
    method: 'POST',
    body: JSON.stringify({ fingerprint, note: note || undefined })
  });
}

export async function createSale(
  values: SaleInput,
  submissionKey: string,
  options: SaleSubmissionOptions,
  approvalId?: number
): Promise<SaleCreateResult> {
  const response = await posRequest<unknown>(
    values.mode === 'ordered'
      ? 'api/v100/admin/invoices/backorder'
      : 'api/v100/admin/invoices/checkout',
    {
      method: 'POST',
      body: JSON.stringify({
        ...saleSubmissionBody(values, options),
        submission_key: submissionKey,
        price_approval_id: approvalId
      })
    }
  );
  const payload = record(response);
  const invoiceId = id(record(payload.data).id ?? payload.invoice ?? payload.id);
  if (invoiceId <= 0) throw new Error(text(payload.message) || 'Invoice could not be created');
  return {
    id: invoiceId,
    stockAvailability: new Map(
      rows(payload.stock_availability).map((item) => [
        id(item.product_stock_id),
        number(item.available_quantity)
      ])
    )
  };
}

function heldSale(value: unknown, includeDraft = false): HeldSale {
  const cart = record(value);
  const snapshot = record(cart.snapshot);
  const form = record(snapshot.form);
  const availableStock = new Map(
    rows(cart.lines)
      .filter((line) => line.available_for_cart != null)
      .map((line) => [id(line.product_stock_id), number(line.available_for_cart)])
  );
  const items = rows(form.items).map((item) => ({
    productStockId: id(item.product_stock_id ?? item.id),
    productInfoId: id(item.product_info_id) || undefined,
    productId: id(item.product_id),
    productName: text(item.name),
    code: text(item.sku),
    quantity: number(item.quantity),
    unitPrice: number(item.price),
    discountPercent: text(item.discount_type) === 'percent' ? number(item.discount) : 0,
    stock:
      availableStock.get(id(item.product_stock_id ?? item.id)) ??
      ((item.stock ?? item.stock_quantity) == null
        ? null
        : number(item.stock ?? item.stock_quantity)),
    orderFromSupplier: flag(item.order_from_supplier),
    supplierId: id(item.purchase_supplier_id) || undefined,
    expectedDate: text(item.purchase_expected_delivery_date)
  }));
  const total = number(
    snapshot.total,
    items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity * (1 - item.discountPercent / 100),
      0
    )
  );
  const paymentType = salePaymentType(form.payment_type) ?? 'cash';
  const paymentAllocations = rows(form.payment_breakdowns).flatMap((row) => {
    const type = salePaymentType(row.payment_type);
    const received = number(row.received_amount ?? row.amount);
    return type && received > 0 ? [{ type, received, amount: number(row.amount, received) }] : [];
  });
  const expenses = rows(form.expenses).map((row): SaleExpense => ({
    title: text(row.title),
    category: id(row.category),
    amount: number(row.amount),
    customer_amount: row.customer_amount == null ? null : number(row.customer_amount),
    customer_charge: flag(row.customer_charge),
    show_on_receipt: flag(row.show_on_receipt),
    paid: flag(row.paid),
    payment_type:
      row.payment_type === 'bank' || row.payment_type === 'online' ? row.payment_type : 'cash',
    notes: text(row.notes) || undefined
  }));
  const draft: HeldSaleDraft = {
    customerId: id(form.customer_id),
    walkIn: {
      name: text(record(form.walkin_customer).full_name),
      phone: text(record(form.walkin_customer).phone)
    },
    representativeId: id(form.sale_representative_id) || undefined,
    warehouseId: id(form.warehouse_id),
    items,
    expenses,
    date: text(form.date),
    dueDate: text(form.due_date),
    discountPercent: text(form.discount_type) === 'percent' ? number(form.discount) : 0,
    fixedDiscount:
      form.discount_type === 'fixed' && number(form.discount) > 0
        ? number(form.discount)
        : undefined,
    paid: number(form.received_amount ?? form.total_paid),
    paymentType,
    bankInfo: readBankInfo(record(rows(form.payment_breakdowns).find((row) => row.payment_type === 'bank')).bank_info)
      ?? readBankInfo(form.bank_info),
    paymentAllocations: paymentAllocations.length ? paymentAllocations : undefined,
    couponCode: text(record(form.coupon).code) || undefined,
    marketingCards: rows(form.payment_cards).flatMap((row) => {
      const card = saleMarketingCard(row);
      return card ? [card] : [];
    }),
    creditSale: flag(form.credit_sale),
    delivery: flag(form.is_delivered),
    notes: text(form.notes),
    billing: saleAddress(form.billing),
    shipping: {
      ...saleAddress(form.shipping),
      printOnReceipt: flag(record(form.shipping).print_on_receipt)
    }
  };
  return {
    id: text(cart.id),
    version: number(cart.version),
    createdAt: text(cart.created_at),
    expiresAt: text(cart.expires_at) || null,
    durationMinutes: number(cart.duration_minutes),
    customerName: text(snapshot.customer_name),
    itemCount: items.length,
    total,
    canRestore: flag(cart.snapshot_can_resume ?? cart.snapshot_can_restore),
    ...(includeDraft ? { draft } : {})
  };
}

export function decodeOrderedCheckoutDraft(warehouseId: number, snapshot: PosRecord) {
  return heldSale({
    snapshot: { ...snapshot, form: { ...record(snapshot.form), warehouse_id: warehouseId } }
  }, true).draft!;
}

export async function getHeldSales(
  storeId: number,
  warehouseId: number,
  mode: SaleMode,
  options: PosPageOptions
) {
  const payload = record(
    await posRequest<unknown>('api/v100/admin/pos-carts', {
      query: {
        ...options.query,
        store_id: storeId,
        warehouse_id: warehouseId,
        sale_mode: mode,
        page: options.page,
        per_page: options.perPage
      },
      signal: options.signal
    })
  );
  const items = rows(payload.carts).map((cart) => heldSale(cart));
  const meta = record(payload.meta);
  return { items, total: number(meta.total, items.length), lastPage: number(meta.last_page, 1) };
}

function checkoutSnapshotForm(draft: HeldSaleDraft, mode: SaleMode) {
  return {
    date: draft.date,
    expenses: draft.expenses?.length ? draft.expenses : undefined,
    due_date: draft.dueDate,
    customer_id: draft.customerId || null,
    sale_representative_id: draft.representativeId,
    walkin_customer: draft.walkIn
      ? { full_name: draft.walkIn.name, phone: draft.walkIn.phone }
      : undefined,
    warehouse_id: draft.warehouseId,
    billing: addressBody(draft.billing),
    shipping: addressBody(draft.shipping),
    notes: draft.notes,
    items: draft.items.map((item) => ({
      id: item.productStockId,
      product_stock_id: item.productStockId,
      product_info_id: item.productInfoId,
      product_id: item.productId,
      name: item.productName,
      sku: item.code,
      quantity: item.quantity,
      price: item.unitPrice,
      stock: item.stock,
      ...(mode === 'ordered' ? supplierLine(item) : {}),
      ...(item.discountPercent > 0
        ? { discount: item.discountPercent, discount_type: 'percent' }
        : {})
    })),
    payment_type: draft.paymentType === 'card' ? 'online' : draft.paymentType,
    total_paid: draft.paid,
    payment_breakdowns: paymentBreakdowns(draft.paymentAllocations, draft.bankInfo),
    bank_info: draft.bankInfo,
    coupon: draft.couponCode ? { code: draft.couponCode } : undefined,
    payment_cards: draft.marketingCards?.map((card) => ({
      ...saleCardPayment(card),
      name: card.name,
      barcode: card.barcode,
      balance: card.balance
    })),
    marketing_customer_card_id: draft.marketingCards?.find((card) => !card.useForPayment)?.id,
    credit_sale: draft.creditSale,
    is_delivered: draft.delivery,
    discount: draft.fixedDiscount ?? draft.discountPercent,
    discount_type: draft.fixedDiscount != null ? 'fixed' : 'percent'
  };
}

export function previewSaleReceipt(
  draft: HeldSaleDraft,
  storeId: number,
  mode: SaleMode,
  customerName: string,
  total: number,
  signal?: AbortSignal
) {
  const form = checkoutSnapshotForm(draft, mode);
  const items = form.items.map((item, index) => ({
    ...item,
    stock_quantity: item.stock,
    ...draft.couponLines?.[index]
  }));
  return posRequest<{ html: string }>('api/v100/admin/invoices/receipt-preview', {
    method: 'POST',
    signal,
    body: JSON.stringify({
      sale_mode: mode,
      store_id: storeId,
      warehouse_id: draft.warehouseId,
      snapshot: {
        customer_name: customerName,
        form: {
          ...form,
          items,
          ...(form.due_date ? {} : { due_date: null }),
          total_paid: Math.min(draft.paid, total),
          payment_cards: form.payment_cards?.map((card) => ({
            ...card,
            balance: draft.cardQuote?.cards.find((quote) => quote.id === card.id)?.applied
          })),
          received_amount: draft.paid
        }
      }
    })
  });
}

export async function getSaleReceiptHtml(invoiceId: number): Promise<string> {
  const response = await posRawRequest(`api/v100/admin/invoices/${invoiceId}/receipt`, {
    headers: { Accept: 'text/html' },
    signal: AbortSignal.timeout(15000)
  });
  return response.text();
}

export async function downloadSaleInvoice(invoiceId: number) {
  const path = 'api/v100/admin/invoice-download/' + invoiceId;
  return (await posRawRequest(path)).blob();
}

export async function holdSale(
  storeId: number,
  mode: SaleMode,
  draft: HeldSaleDraft,
  customerName: string,
  total: number,
  options: {
    durationMinutes?: number;
    reservation?: Pick<HeldSale, 'id' | 'version'>;
    hold?: boolean;
  } = {}
): Promise<HeldSale> {
  const form = checkoutSnapshotForm(draft, mode);
  const payload = await posRequest<unknown>('api/v100/admin/pos-carts', {
    method: 'POST',
    body: JSON.stringify({
      id: options.reservation?.id ?? crypto.randomUUID(),
      version: options.reservation?.version ?? 0,
      hold: options.hold ?? true,
      store_id: storeId,
      warehouse_id: draft.warehouseId,
      sale_mode: mode,
      ...(options.durationMinutes ? { duration_minutes: options.durationMinutes } : {}),
      items: draft.items.map((item) => ({
        product_stock_id: item.productStockId,
        quantity: item.quantity,
        order_from_supplier: mode === 'ordered' && item.orderFromSupplier ? true : undefined
      })),
      snapshot: {
        form,
        customer_name: customerName,
        total,
        shipping_same_billing: false,
        client_write_id: crypto.randomUUID()
      }
    })
  });
  return heldSale(payload);
}

export async function restoreHeldSale(
  cart: HeldSale
): Promise<HeldSale & { draft: HeldSaleDraft }> {
  const resumed = await posRequest<unknown>(`api/v100/admin/pos-carts/${cart.id}/resume`, {
    method: 'POST',
    body: JSON.stringify({ version: cart.version })
  });
  const restored = heldSale(resumed, true);
  if (!restored.canRestore || !restored.draft) {
    throw new Error('Bu satışı davam etdirmək üçün lazımi sahə icazələri yoxdur');
  }
  return { ...restored, draft: restored.draft };
}

export async function deleteHeldSale(cart: Pick<HeldSale, 'id' | 'version'>): Promise<void> {
  await posRequest(`api/v100/admin/pos-carts/${cart.id}`, {
    method: 'DELETE',
    body: JSON.stringify({ version: cart.version })
  });
}
