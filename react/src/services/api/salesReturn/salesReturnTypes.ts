export type SalesReturnPageKind = 'list' | 'requests';
export type SalesReturnStatus = 'pending' | 'approved' | 'rejected';
export type SalesReturnDeliveryStatus = 'pending' | 'received';

export interface SalesReturnRecord {
  id: number;
  invoiceNumber: string;
  customerName: string;
  date: string;
  totalProducts?: number;
  canAccept?: boolean;
  canReject?: boolean;
  returnWarehouse?: string;
  status?: SalesReturnStatus;
  deliveryStatus?: SalesReturnDeliveryStatus;
}

export interface SalesReturnResponse {
  success: true;
  items: SalesReturnRecord[];
  lastPage: number;
}
