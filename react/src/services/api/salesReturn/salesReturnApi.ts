import type { SalesReturnPageKind, SalesReturnResponse } from './salesReturnTypes';
import { posRequest } from '@services/api/pos/posClient';
import { posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import { apiGet, apiPost } from '@services/api/core/apiClient';
import {
  id,
  number,
  record,
  relationName,
  text,
  type PosRecord
} from '@services/api/pos/posPayload';

export interface ReturnableSale {
  id: number;
  invoiceNumber: string;
  customer: string;
  date: string;
}

export interface SalesReturnForm {
  return_date: string;
  options?: { date?: boolean; note?: boolean; code?: boolean; requires_code?: boolean };
  warehouse_id?: number;
  warehouses?: { id: number; name: string }[];
  refund_destinations?: ('cash' | 'gift_card' | 'customer_card')[];
  refund_cards?: { id: number; name: string; type: string }[];
  returnable_items?: {
    invoice_item_id: number;
    product_id: number | null;
    product_stock_id: number | null;
    product_info_id: number | null;
    product_name?: string;
    sku?: string;
    available_quantity?: number;
    return_price?: number;
  }[];
}

export async function getReturnableSales(options: PosPageOptions, search: string) {
  const result = await posPage('api/v100/admin/sale-return-creatable-list', {
    ...options,
    query: { ...options.query, search: search || undefined }
  });
  return {
    ...result,
    items: result.items
      .map((item): ReturnableSale => ({
        id: id(item.id),
        invoiceNumber: text(item.invoice_number),
        customer: text(item.customer_name),
        date: text(item.date)
      }))
      .filter((item) => item.id > 0)
  };
}

export function getSalesReturnForm(invoiceId: number, signal?: AbortSignal) {
  return apiGet<SalesReturnForm>(`api/v100/admin/sales-return/${invoiceId}/create`, { signal });
}

export function createSalesReturn(payload: {
  invoice_id: number;
  total: number;
  return_date: string;
  invoice_details_id: number[];
  product_id: (number | null)[];
  product_stock_id: (number | null)[];
  product_info_id: (number | null)[];
  return_qty: string[];
  request_key: string;
  return_note?: string;
  return_security_code?: string;
  refund_destination_type?: string;
  refund_destination_card_id?: number;
  warehouse_id?: number;
}) {
  return apiPost<{ id: number }>('api/v100/admin/sales-returns', payload);
}

export function respondToSalesReturn(id: number, action: 'accept' | 'reject') {
  return apiPost(`api/v100/admin/sale-return-request/${action}/${id}`);
}

export async function getSalesReturns(
  kind: SalesReturnPageKind,
  page: number,
  perPage: number,
  search: string,
  signal?: AbortSignal,
  tableQuery?: import('@shared/lib/listPageRequest').ListPageRequest['query']
): Promise<SalesReturnResponse> {
  const path = kind === 'requests' ? 'sale-return-requests' : 'sale-return-list';
  const result = await posPage(`api/v100/admin/${path}`, {
    page,
    perPage,
    query: { ...tableQuery, search: search || undefined },
    signal
  });
  return {
    success: true,
    lastPage: result.lastPage,
    items: result.items.map((item) => ({
      id: id(item.id),
      invoiceNumber: text(
        item.invoice_number ?? item.invoice_no ?? record(item.invoice).invoice_number
      ),
      customerName: text(
        item.customer_name ?? record(item.invoice).customer_name,
        relationName(item.customer)
      ),
      date: text(item.return_date ?? item.date ?? item.created_at),
      totalProducts:
        item.total_products == null && item.total_product == null
          ? undefined
          : number(item.total_products ?? item.total_product),
      returnWarehouse: relationName(item.warehouse),
      canAccept: item.can_accept === true,
      canReject: item.can_reject === true,
      status:
        item.status === 'approved' || item.status === 'accepted'
          ? 'approved'
          : item.status === 'rejected' || item.status === 'pending'
            ? item.status
            : undefined,
      deliveryStatus:
        item.delivery_status === 'received' || item.delivery_status === 'pending'
          ? item.delivery_status
          : undefined
    }))
  };
}

export function getSalesReturnDetail(
  kind: SalesReturnPageKind,
  returnId: number
): Promise<PosRecord> {
  const path =
    kind === 'requests' ? `sale-return-request/${returnId}` : `sale-return-show/${returnId}`;
  return posRequest<PosRecord>(`api/v100/admin/${path}`);
}
