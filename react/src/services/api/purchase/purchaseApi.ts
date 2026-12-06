import type {
  PurchaseInput,
  PurchaseCreateOptions,
  PurchaseOptions,
  PurchaseProductOption,
  PurchaseDocumentAction,
  PurchaseMovementOptions,
  PurchasePageKind,
  PurchaseRecord,
  PurchaseResponse,
  PurchaseReceiveReview,
  PurchaseReceiveSubmission
} from './purchaseTypes';
import { posRawRequest, posRequest } from '@services/api/pos/posClient';
import type {
  DocumentChoice,
  DocumentEditorData,
  DocumentEditorPatch,
  DocumentProductChoice
} from '@services/api/core/documentEditorTypes';
import { posCollection, posPage } from '@services/api/pos/posCollection';
import { getLocationOptions } from '@services/api/pos/posLocations';
import { id, number, relationName, text, type PosRecord } from '@services/api/pos/posPayload';

const purchasePaths: Record<PurchasePageKind, string> = {
  list: 'purchases',
  orders: 'purchases/orders',
  receipts: 'purchases/receive/list',
  returns: 'purchases/return/list'
};

function optionalNumber(value: unknown): number | undefined {
  return value === null || value === undefined || value === '' ? undefined : number(value);
}

function isReceived(value: unknown): boolean {
  const normalized = text(value).trim().toLocaleLowerCase();
  return (
    value === true ||
    value === 1 ||
    value === '1' ||
    normalized === 'received' ||
    normalized === 'completed' ||
    normalized === 'qəbul edildi'
  );
}

function posPurchase(item: PosRecord, kind: PurchasePageKind): PurchaseRecord {
  const accepted =
    kind === 'receipts'
      ? true
      : item.is_fully_received == null && item.is_received == null
        ? undefined
        : isReceived(item.is_fully_received ?? item.is_received);
  const totalProducts = optionalNumber(
    item.total_products ??
      item.total_product ??
      item.total_received_product ??
      item.total_returned_product
  );
  const explicitReceivedQuantity = optionalNumber(
    item.received_quantity ?? item.total_received_product
  );
  return {
    id: id(item.id),
    purchaseNumber: text(item.purchase_number ?? item.number),
    supplierName: relationName(item.supplier) || text(item.supplier_name),
    warehouse: text(item.warehouse_name) || relationName(item.warehouse),
    date: text(item.date ?? item.receive_date ?? item.return_date),
    total: number(item.total),
    receivedQuantity:
      explicitReceivedQuantity ?? (accepted && kind !== 'returns' ? totalProducts : undefined),
    accepted,
    conflictProducts: optionalNumber(item.conflict_products),
    orderedQuantity: kind === 'orders' ? totalProducts : undefined,
    totalProducts,
    purchaseStatus: ['cancel', 'cancelled'].includes(text(item.status ?? item.is_received))
      ? 'cancelled'
      : accepted == null
        ? undefined
        : accepted
          ? 'completed'
          : 'pending',
    actions: Array.isArray(item.actions) ? item.actions : undefined
  };
}

export async function getPurchaseOptions(): Promise<PurchaseOptions> {
  const [workflow, suppliers, warehouses, countries, regions, cities] = await Promise.all([
    posRequest<PurchaseCreateOptions>('api/v100/admin/purchases/create-options'),
    posCollection('api/v100/admin/suppliers'),
    posCollection('api/v100/admin/warehouses'),
    getLocationOptions('countries'),
    getLocationOptions('states'),
    getLocationOptions('cities')
  ]);

  return {
    workflow,
    suppliers: suppliers.flatMap((item) => {
      const supplierId = id(item.id);
      const company = text(item.company).trim();
      const person = `${text(item.first_name)} ${text(item.last_name)}`.trim();
      const label = person || company || text(item.name).trim();
      return supplierId > 0 && label ? [{ value: String(supplierId), label, company }] : [];
    }),
    warehouses: warehouses.flatMap((item) => {
      const warehouseId = id(item.id);
      const name = text(item.name).trim();
      return warehouseId > 0 && name ? [{ value: String(warehouseId), label: name }] : [];
    }),
    countries,
    regions,
    cities
  };
}

export async function getPurchaseProducts(search: string, page: number, signal?: AbortSignal) {
  const response = await posRequest<{ rows: PosRecord[]; next_page: number | null }>(
    'api/v100/admin/purchases/product-options',
    {
      query: { search: search || undefined, page },
      signal
    }
  );
  const items = response.rows.flatMap((item): PurchaseProductOption[] => {
    const productId = id(item.product_id);
    const name = text(item.product_name).trim() || relationName(item.product);
    if (!productId || !name) return [];
    const variantId = id(item.product_variant_id) || undefined;
    const infoId = id(item.product_info_id) || undefined;
    const variant = text(item.variant_name).trim();
    return [
      {
        id: productId,
        selectionKey: [productId, variantId ?? 0, infoId ?? 0].join(':'),
        variantId,
        infoId,
        sku: text(item.sku ?? item.muk ?? item.barcode),
        name: variant ? name + ' · ' + variant : name,
        packageCount: optionalNumber(item.package_count),
        purchasePrice: number(item.price),
        salePrice: optionalNumber(item.customer_buying_price ?? item.sale_price),
        batchRequired: item.is_batch_product === true
      }
    ];
  });
  return { items, nextPage: response.next_page };
}

export async function getPurchases(
  kind: PurchasePageKind,
  page = 1,
  perPage = 10,
  search = '',
  signal?: AbortSignal
): Promise<PurchaseResponse> {
  const result = await posPage(`api/v100/admin/${purchasePaths[kind]}`, {
    page,
    perPage,
    query: { search: search || undefined, view: kind === 'list' ? 'completed' : undefined },
    signal
  });
  return {
    success: true,
    items: result.items.map((item) => posPurchase(item, kind)),
    total: result.total,
    lastPage: result.lastPage
  };
}

export function getPurchaseMovementOptions(
  id: number,
  action: 'receive' | 'return',
  signal?: AbortSignal,
  date?: string
) {
  return posRequest<PurchaseMovementOptions>(`api/v100/admin/purchases/${id}/${action}-options`, {
    signal,
    query: { date }
  });
}

export function performPurchaseAction(
  id: number,
  action: PurchaseDocumentAction,
  values: Record<string, unknown>,
  key: string
) {
  return posRequest<{ status?: string }>(`api/v100/admin/purchases/${id}/${action}`, {
    method: 'POST',
    headers: { 'Idempotency-Key': key },
    query: { complete_if_authorized: action === 'receive' ? 1 : undefined },
    body: JSON.stringify({ ...values, submission_key: key })
  });
}

export async function getPurchaseReceiveSubmissions(page: number, signal?: AbortSignal) {
  return posRequest<{ data: PurchaseReceiveSubmission[]; last_page: number }>(
    'api/v100/admin/receive-submissions',
    { query: { page }, signal }
  );
}

export function getPurchaseReceiveReview(id: number, signal?: AbortSignal) {
  return posRequest<PurchaseReceiveReview>(`api/v100/admin/receive-submissions/${id}`, { signal });
}

export function approvePurchaseReceive(id: number, fingerprint: string) {
  return posRequest(`api/v100/admin/receive-submissions/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify({ fingerprint })
  });
}

export function getPurchaseDetail(kind: PurchasePageKind, purchaseId: number): Promise<PosRecord> {
  const path =
    kind === 'receipts'
      ? `purchases/receive/show/${purchaseId}`
      : kind === 'returns'
        ? `purchases/return/show/${purchaseId}`
        : `purchases/${purchaseId}`;
  return posRequest<PosRecord>(`api/v100/admin/${path}`);
}

export function getPurchaseEditor(id: number, signal?: AbortSignal) {
  return posRequest<DocumentEditorData>(`api/v100/admin/purchases/${id}/editor`, { signal });
}

export function updatePurchaseEditor(id: number, patch: DocumentEditorPatch) {
  return posRequest(`api/v100/admin/purchases/${id}/editor`, {
    method: 'PATCH',
    body: JSON.stringify(patch)
  });
}

export async function lookupPurchaseEditorChoices(
  id: number,
  field: string,
  search: string,
  signal: AbortSignal
) {
  const response = await posRequest<{ choices: DocumentChoice[] }>(
    `api/v100/admin/purchases/${id}/editor/choices`,
    { query: { field, search }, signal }
  );
  return response.choices;
}

export async function lookupPurchaseEditorProducts(
  id: number,
  search: string,
  signal: AbortSignal
) {
  const response = await posRequest<{ products: DocumentProductChoice[] }>(
    `api/v100/admin/purchases/${id}/editor/products`,
    { query: { search }, signal }
  );
  return response.products;
}

export async function createPurchase(values: PurchaseInput, submissionKey: string): Promise<void> {
  const supplier = Number(values.supplierId);
  if (!Number.isInteger(supplier) || supplier < 1) throw new Error('Select a POS supplier');
  const warehouse = Number(values.warehouse);
  if (!Number.isInteger(warehouse) || warehouse < 1) throw new Error('Select a POS warehouse');
  const productId = values.products.map((item) => item.productId);
  const quantity = values.products.map((item) => item.orderQuantity);
  const price = values.products.map((item) => item.purchasePrice);
  const subTotal = values.products.map((item) => item.orderQuantity * item.purchasePrice);
  await posRequest('api/v100/admin/purchases', {
    method: 'POST',
    body: JSON.stringify({
      submission_key: submissionKey,
      supplier,
      warehouse,
      date: values.date,
      company: values.company || null,
      address_line_1: values.addressLine1 || null,
      address_line_2: values.addressLine2 || null,
      country: values.country || null,
      state: values.region || null,
      city: values.city || null,
      zipcode: values.postalCode || null,
      short_address: values.shortAddress || null,
      note: values.note || null,
      purchase_flow: values.purchaseFlow,
      purchase_payment_mode: values.purchaseType,
      paid_amount: values.purchaseType === 'partial' ? values.paidAmount : undefined,
      payment_type: values.paymentMethod,
      product_id: productId,
      product_variant_id: values.products.map((item) => item.variantId ?? null),
      product_info_id: values.products.map((item) => item.infoId ?? null),
      quantity,
      price,
      sub_total: subTotal,
      sale_price: values.products.map((item) => item.salePrice),
      product_note: values.products.map((item) => item.note || ''),
      is_batch_product: values.products.map((item) => item.batchRequired),
      ...(values.purchaseFlow === 'direct' && {
        batch: values.products.map((item) => item.batch || null),
        expiry_date: values.products.map((item) => item.expiry || null)
      }),
      total: subTotal.reduce((sum, current) => sum + current, 0)
    })
  });
}

export async function importPurchases(file: File): Promise<PurchaseResponse> {
  const body = new FormData();
  body.append('import_file', file);
  body.append('submission_key', crypto.randomUUID());
  await posRequest('api/v100/admin/purchases/import', { method: 'POST', body });
  return getPurchases('list');
}

export async function downloadPurchaseImportTemplate(): Promise<{
  blob: Blob;
  fileName: string;
}> {
  const response = await posRawRequest('api/v100/admin/purchases/import-template');
  const disposition = response.headers.get('Content-Disposition') ?? '';
  const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const quotedName = disposition.match(/filename="([^"]+)"/i)?.[1];
  return {
    blob: await response.blob(),
    fileName: encodedName ? decodeURIComponent(encodedName) : (quotedName ?? 'purchase-import.xlsx')
  };
}
