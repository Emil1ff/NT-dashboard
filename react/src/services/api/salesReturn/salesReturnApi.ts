import type {
  SalesReturnPageKind,
  SalesReturnRecord,
  SalesReturnResponse
} from './salesReturnTypes';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { id, number, relationName, text, type PosRecord } from '@services/api/pos/posPayload';

const records: Record<SalesReturnPageKind, SalesReturnRecord[]> = {
  list: [],
  requests: []
};

export async function getSalesReturns(kind: SalesReturnPageKind): Promise<SalesReturnResponse> {
  if (isPosConfigured()) {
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
  return {
    success: true,
    items: records[kind].map((item) => ({ ...item }))
  };
}

export function getSalesReturnDetail(
  kind: SalesReturnPageKind,
  returnId: number
): Promise<PosRecord> {
  if (!isPosConfigured()) {
    const item = records[kind].find((record) => record.id === returnId);
    return Promise.resolve((item ?? {}) as unknown as PosRecord);
  }
  const path =
    kind === 'requests' ? `sale-return-request/${returnId}` : `sale-return-show/${returnId}`;
  return posRequest<PosRecord>(`api/v100/admin/${path}`);
}
