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
  billing?: SaleAddress;
  shipping?: SaleAddress & { printOnReceipt?: boolean };
}

export interface SaleAddress {
  name: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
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
    imageUrl?: string;
    categoryId?: number;
  }>;
  customers: Array<{ id: number; name: string }>;
  warehouses: Array<{ id: number; name: string }>;
  categories: Array<{ id: number; name: string }>;
}

export interface HeldSaleDraft {
  customerId: number;
  warehouseId: number;
  items: Array<SaleLineInput & { stock: number }>;
  date: string;
  dueDate: string;
  discountPercent: number;
  paid: number;
  paymentType: SalePaymentType;
  creditSale: boolean;
  delivery: boolean;
  notes: string;
  billing: SaleAddress;
  shipping: SaleAddress & { printOnReceipt?: boolean };
}

export interface HeldSale {
  id: string;
  version: number;
  createdAt: string;
  expiresAt: string | null;
  durationMinutes: number;
  customerName: string;
  itemCount: number;
  total: number;
  canRestore: boolean;
  draft?: HeldSaleDraft;
}

export interface SalesResponse {
  success: boolean;
  items: SaleRecord[];
  total: number;
}
