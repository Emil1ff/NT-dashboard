import type { PosPageOptions } from '@services/api/pos/posCollection';
import { posRawRequest, posRequest } from '@services/api/pos/posClient';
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

export interface OrderedSaleDraftDetail {
  id: string;
  version: number;
  warehouseId: number;
  snapshot: PosRecord;
  customerId?: number;
  customerName: string;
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
  total: number;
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

export async function getOrderedSaleDrafts(
  options: PosPageOptions = {}
): Promise<OrderedSaleDraftPage> {
  const payload = record(
    await posRequest<unknown>('api/v100/admin/ordered-sale-drafts', {
      signal: options.signal,
      query: { ...options.query, page: options.page ?? 1, per_page: options.perPage ?? 50 },
      preserveEnvelope: true
    })
  );
  return {
    items: rows(payload.data).map(summary),
    page: number(payload.page, options.page ?? 1),
    total: number(payload.total),
    hasMore: payload.has_more === true
  };
}

export async function getOrderedSaleDraft(id: string, signal?: AbortSignal): Promise<OrderedSaleDraftDetail> {
  const payload = record(await posRequest<unknown>(`api/v100/admin/ordered-sale-drafts/${id}`, { signal }));
  const warehouseId = number(payload.warehouse_id);
  const projectedSnapshot = record(payload.snapshot);
  return {
    id: text(payload.id, id),
    version: number(payload.version),
    warehouseId,
    snapshot: projectedSnapshot,
    customerId: number(record(projectedSnapshot.form).customer_id) || undefined,
    customerName: text(projectedSnapshot.customer_name ?? record(projectedSnapshot.form).customer_name)
  };
}

export function saveCheckoutOrderedDraft(
  id: string,
  warehouseId: number,
  snapshot: PosRecord,
  version?: number,
  reservation?: { id: string; version: number }
): Promise<{ id: string; version: number }> {
  const path = 'api/v100/admin/ordered-sale-drafts';
  return posRequest(version ? `${path}/${id}` : path, {
    method: version ? 'PUT' : 'POST',
    body: JSON.stringify({
      ...(version ? { version } : { id }),
      warehouse_id: warehouseId,
      snapshot,
      ...(!version && reservation && { cart_id: reservation.id, cart_version: reservation.version })
    })
  });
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
