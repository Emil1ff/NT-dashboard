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
  paymentType?: SalePaymentType;
  status: SaleStatus;
  deliveryStatus: SaleDeliveryStatus;
}

export interface SaleInput {
  customerId: number;
  warehouseId: number;
  items: SaleLineInput[];
  discountPercent: number;
  notes?: string;
  date: string;
  dueDate?: string;
  total: number;
  paid: number;
  paymentType: SalePaymentType;
  status: SaleStatus;
  deliveryStatus: SaleDeliveryStatus;
}

export interface SaleLineInput {
  productStockId: number;
  productInfoId: number;
  productId: number;
  productName: string;
  code: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
}

export interface SaleCreateResult {
  id: number;
}

export interface SaleOptions {
  products: Array<{
    id: number;
    productId: number;
    infoId?: number;
    warehouseId: number;
    name: string;
    code: string;
    stock: number;
    price: number;
  }>;
  customers: Array<{ id: number; name: string }>;
  warehouses: Array<{ id: number; name: string }>;
}

export interface SalesResponse {
  success: boolean;
  items: SaleRecord[];
  total: number;
}
