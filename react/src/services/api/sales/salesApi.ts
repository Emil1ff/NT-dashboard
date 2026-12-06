import type {
  HeldSale,
  HeldSaleDraft,
  InvoiceDeliveryStatus,
  InvoicePaymentRow,
  SaleAddress,
  SaleCreateResult,
  SaleInput,
  SaleMode,
  SaleOptions,
  SalePriceApproval,
  SalePriceReview,
  SaleRecord,
  SalesResponse
} from './salesTypes';
import { posRequest } from '@services/api/pos/posClient';
import type {
  DocumentChoice,
  DocumentEditorData,
  DocumentEditorPatch,
  DocumentProductChoice
} from '@services/api/core/documentEditorTypes';
import { posCollection, posPage } from '@services/api/pos/posCollection';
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
  signal?: AbortSignal
) {
  const response = record(
    await posRequest(`api/v100/admin/invoices/checkout/catalog/${mode}`, {
      query: {
        search: search || undefined,
        category_id: categoryId === 'all' ? undefined : categoryId,
        page
      },
      signal
    })
  );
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

export async function getSaleCustomers(
  mode: SaleMode,
  search: string
): Promise<SaleOptions['customers']> {
  const payload = record(
    await posRequest(`api/v100/admin/invoices/checkout/customers/${mode}`, {
      query: { search: search || undefined }
    })
  );
  return saleOptions(payload.customers);
}

export async function getSales(mode: SaleMode, page: number): Promise<SalesResponse> {
  const invoices = await posPage(
    mode === 'ordered' ? 'api/v100/admin/invoices/backorder' : 'api/v100/admin/invoice-list',
    { page, perPage: 10, query: mode === 'normal' ? { sale_mode: mode } : undefined }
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

export async function lookupInvoiceEditorProducts(id: number, search: string, signal: AbortSignal) {
  const response = await posRequest<{ products: DocumentProductChoice[] }>(
    `api/v100/admin/invoices/${id}/editor/products`,
    { query: { search }, signal }
  );
  return response.products;
}

export function getInvoicePayments(invoiceId: number, signal?: AbortSignal) {
  return posRequest<InvoicePaymentRow[]>(`api/v100/admin/invoices/payments/${invoiceId}`, {
    signal
  });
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

function saleSubmissionBody(values: SaleInput, options: SaleSubmissionOptions) {
  const ordered = values.mode === 'ordered';
  return {
    pos_cart_id: values.reservation?.id,
    pos_cart_version: values.reservation?.version,
    normal_sale: !ordered,
    date: values.date,
    due_date: values.dueDate,
    store_id: values.storeId,
    warehouse_id: values.warehouseId,
    customer_id: values.customerId,
    walkin_customer: values.walkIn
      ? { full_name: values.walkIn.name, phone: values.walkIn.phone }
      : undefined,
    payment_type: values.paymentType === 'card' ? 'online' : values.paymentType,
    total_paid: values.paid,
    received_amount: values.received,
    credit_sale: values.creditSale || undefined,
    discount: values.discountPercent,
    discount_type: values.discountPercent ? 'percent' : undefined,
    notes: values.notes || undefined,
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
  perPage = 20
) {
  return posRequest<{ data: SalePriceReview[]; last_page: number }>(
    'api/v100/admin/sale-price-approvals',
    {
      query: {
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
  const draft: HeldSaleDraft = {
    customerId: id(form.customer_id),
    walkIn: {
      name: text(record(form.walkin_customer).full_name),
      phone: text(record(form.walkin_customer).phone)
    },
    warehouseId: id(form.warehouse_id),
    items,
    date: text(form.date),
    dueDate: text(form.due_date),
    discountPercent: text(form.discount_type) === 'percent' ? number(form.discount) : 0,
    paid: number(form.total_paid),
    paymentType,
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

export async function getHeldSales(
  storeId: number,
  warehouseId: number,
  mode: SaleMode
): Promise<HeldSale[]> {
  if (!storeId || !warehouseId) return [];
  const payload = record(
    await posRequest<unknown>('api/v100/admin/pos-carts', {
      query: { store_id: storeId, warehouse_id: warehouseId, sale_mode: mode }
    })
  );
  return rows(payload.carts).map((cart) => heldSale(cart));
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
  const form = {
    date: draft.date,
    due_date: draft.dueDate,
    customer_id: draft.customerId || null,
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
    credit_sale: draft.creditSale,
    is_delivered: draft.delivery,
    discount: draft.discountPercent,
    discount_type: 'percent'
  };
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
