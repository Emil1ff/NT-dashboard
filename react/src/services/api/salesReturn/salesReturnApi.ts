import type { SalesReturnPageKind, SalesReturnResponse } from './salesReturnTypes';
import { posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { id, number, relationName, text, type PosRecord } from '@services/api/pos/posPayload';

export async function getSalesReturns(kind: SalesReturnPageKind): Promise<SalesReturnResponse> {
  const path = kind === 'requests' ? 'sale-return-requests' : 'sale-return-list';
  const items = await posCollection(`api/v100/admin/${path}`);
  return {
    success: true,
    items: items.map((item) => ({
      id: id(item.id),
      invoiceNumber: text(item.invoice_number ?? item.invoice_no),
      customerName: relationName(item.customer),
      date: text(item.date ?? item.created_at),
      totalProducts: number(item.total_products ?? item.total_product),
      returnWarehouse: relationName(item.warehouse),
      status: item.status === 'approved' || item.status === 'rejected' ? item.status : 'pending',
      deliveryStatus: item.delivery_status === 'received' ? 'received' : 'pending'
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
