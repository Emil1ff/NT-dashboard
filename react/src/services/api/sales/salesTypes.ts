export type SalePaymentType = 'cash' | 'card' | 'bank';
export type SaleStatus = 'completed' | 'draft';
export type SaleDeliveryStatus = 'delivered' | 'pending';

export interface SaleRecord {
  id: number;
  invoiceNumber: string;
  warehouse: string;
  date: string;
  customerName: string;
  total: number;
  paid: number;
  debt: number;
  paymentType: SalePaymentType;
  status: SaleStatus;
  deliveryStatus: SaleDeliveryStatus;
}

export interface SaleInput {
  warehouse: string;
  date: string;
  customerName: string;
  total: number;
  paid: number;
  paymentType: SalePaymentType;
  status: SaleStatus;
  deliveryStatus: SaleDeliveryStatus;
}

export interface SalesResponse {
  success: boolean;
  items: SaleRecord[];
  total: number;
}
