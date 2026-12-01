import { posRawRequest, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { number, record, rows, text, type PosRecord } from '@services/api/pos/posPayload';

export interface OrderedSaleDraftSummary {
  id: string;
  version: number;
  updatedAt: string;
  customerName: string;
  warehouseName: string;
  total?: number;
  plannedPayment?: number;
}

export interface OrderedSaleDraftItemInput {
  name: string;
  quantity: number;
  price: number;
  source?: PosRecord;
}

export interface OrderedSaleDraftFormValues {
  warehouseId: number;
  customerId?: number;
  customerName?: string;
  items: OrderedSaleDraftItemInput[];
  paymentType: 'cash' | 'bank' | 'online';
  plannedPayment: number;
  notes: string;
}

export interface OrderedSaleDraftDetail {
  id: string;
  version: number;
  warehouseId: number;
  snapshot: PosRecord;
  form: OrderedSaleDraftFormValues;
}

export interface OrderedSaleDraftHistoryEvent {
  action: string;
  version: number;
  actorName: string;
  createdAt: string;
  changed: string[];
  amounts?: number[] | null;
}

export interface OrderedSaleDraftPage {
  items: OrderedSaleDraftSummary[];
  page: number;
  hasMore: boolean;
}

export interface OrderedSaleDraftOption {
  id: number;
  name: string;
}

function summary(item: PosRecord): OrderedSaleDraftSummary {
  return {
    id: text(item.id),
    version: number(item.version),
    updatedAt: text(item.updated_at),
    customerName: text(item.customer_name),
    warehouseName: text(item.warehouse_name),
    ...(item.total !== null && item.total !== undefined ? { total: number(item.total) } : {}),
    ...(item.planned_payment !== null && item.planned_payment !== undefined
      ? { plannedPayment: number(item.planned_payment) }
      : {})
  };
}

function formValues(snapshot: PosRecord, warehouseId: number): OrderedSaleDraftFormValues {
  const form = record(snapshot.form);
  const payment = rows(form.payment_breakdowns)[0] ?? {};
  const paymentTypeValue = text(payment.payment_type ?? form.payment_type);
  return {
    warehouseId,
    customerId: number(form.customer_id) || undefined,
    customerName: text(snapshot.customer_name ?? form.customer_name),
    items: rows(form.items).map((item) => ({
      name: text(item.name),
      quantity: number(item.quantity),
      price: number(item.price),
      source: item
    })),
    paymentType:
      paymentTypeValue === 'bank' || paymentTypeValue === 'online' ? paymentTypeValue : 'cash',
    plannedPayment: number(payment.received_amount ?? form.received_amount),
    notes: text(form.notes)
  };
}

function snapshot(values: OrderedSaleDraftFormValues, existing: PosRecord = {}): PosRecord {
  const existingForm = record(existing.form);
  const total = values.items.reduce((sum, item) => sum + item.quantity * item.price, 0);
  return {
    ...existing,
    total,
    customer_name: values.customerName ?? text(existing.customer_name),
    form: {
      ...existingForm,
      customer_id: values.customerId ?? null,
      customer_name: values.customerName ?? '',
      items: values.items.map((item) => ({
        ...item.source,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        stock_quantity: number(item.source?.stock_quantity)
      })),
      payment_type: values.paymentType,
      payment_breakdowns:
        values.plannedPayment > 0
          ? [{ payment_type: values.paymentType, received_amount: values.plannedPayment }]
          : [],
      notes: values.notes
    }
  };
}

export async function getOrderedSaleDrafts(page = 1): Promise<OrderedSaleDraftPage> {
  const payload = record(
    await posRequest<unknown>('api/v100/admin/ordered-sale-drafts', {
      query: { page },
      preserveEnvelope: true
    })
  );
  return {
    items: rows(payload.data).map(summary),
    page: number(payload.page, page),
    hasMore: payload.has_more === true
  };
}

export async function getOrderedSaleDraft(id: string): Promise<OrderedSaleDraftDetail> {
  const payload = record(await posRequest<unknown>(`api/v100/admin/ordered-sale-drafts/${id}`));
  const warehouseId = number(payload.warehouse_id);
  const projectedSnapshot = record(payload.snapshot);
  return {
    id: text(payload.id, id),
    version: number(payload.version),
    warehouseId,
    snapshot: projectedSnapshot,
    form: formValues(projectedSnapshot, warehouseId)
  };
}

export async function getOrderedSaleDraftHistory(
  id: string
): Promise<OrderedSaleDraftHistoryEvent[]> {
  const payload = await posRequest<unknown>(`api/v100/admin/ordered-sale-drafts/${id}/history`);
  return rows(payload).map((item) => ({
    action: text(item.action),
    version: number(item.version),
    actorName: text(item.actor_name),
    createdAt: text(item.created_at),
    changed: Array.isArray(item.changed) ? item.changed.map(String) : [],
    amounts: Array.isArray(item.amounts) ? item.amounts.map((value) => number(value)) : null
  }));
}

export async function createOrderedSaleDraft(
  values: OrderedSaleDraftFormValues
): Promise<{ id: string; version: number }> {
  return posRequest('api/v100/admin/ordered-sale-drafts', {
    method: 'POST',
    body: JSON.stringify({
      id: crypto.randomUUID(),
      warehouse_id: values.warehouseId,
      snapshot: snapshot(values)
    })
  });
}

export async function updateOrderedSaleDraft(
  draft: OrderedSaleDraftDetail,
  values: OrderedSaleDraftFormValues
): Promise<{ id: string; version: number }> {
  return posRequest(`api/v100/admin/ordered-sale-drafts/${draft.id}`, {
    method: 'PUT',
    body: JSON.stringify({
      version: draft.version,
      warehouse_id: values.warehouseId,
      snapshot: snapshot(values, draft.snapshot)
    })
  });
}

export async function deleteOrderedSaleDraft(id: string, version: number): Promise<void> {
  await posRequest(`api/v100/admin/ordered-sale-drafts/${id}`, {
    method: 'DELETE',
    body: JSON.stringify({ version })
  });
}

export async function getOrderedSaleDraftPrintHtml(id: string): Promise<string> {
  const response = await posRawRequest(`api/v100/admin/ordered-sale-drafts/${id}/print`, {
    headers: { Accept: 'text/html' }
  });
  return response.text();
}

async function options(path: string): Promise<OrderedSaleDraftOption[]> {
  return (await posCollection(`api/v100/admin/${path}`))
    .map((item) => ({ id: number(item.id), name: text(item.name) }))
    .filter((item) => item.id > 0 && item.name.length > 0);
}

export async function getOrderedSaleDraftOptions(): Promise<{
  warehouses: OrderedSaleDraftOption[];
  customers: OrderedSaleDraftOption[];
}> {
  const [warehouses, customers] = await Promise.all([
    options('warehouses'),
    options('dropdown-customers')
  ]);
  return { warehouses, customers };
}
