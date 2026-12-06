export type SalePaymentType = 'cash' | 'card' | 'bank';
export type SaleStatus = 'completed' | 'draft';
export type SaleDeliveryStatus = 'delivered' | 'pending';
export type SaleMode = 'normal' | 'ordered';
export interface SaleOption {
  id: number;
  name: string;
}

export interface SaleRecord {
  id: number;
  invoiceNumber: string;
  warehouse: string;
  warehouseId: number;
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
  mode: SaleMode;
  customerId?: number;
  walkIn?: { name: string; phone: string };
  storeId?: number;
  warehouseId?: number;
  items: SaleLineInput[];
  discountPercent?: number;
  notes?: string;
  date?: string;
  dueDate?: string;
  paid?: number;
  received?: number;
  creditSale: boolean;
  paymentType: SalePaymentType;
  deliveryStatus?: SaleDeliveryStatus;
  billing?: SaleAddress;
  shipping?: SaleAddress & { printOnReceipt?: boolean };
  reservation?: Pick<HeldSale, 'id' | 'version'>;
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
  productInfoId?: number;
  productId: number;
  productName: string;
  code: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  orderFromSupplier?: boolean;
  supplierId?: number;
  expectedDate?: string;
}

export interface SaleCreateResult {
  id: number;
  stockAvailability: Map<number, number>;
}

export interface SaleOptions {
  products: Array<{
    id: number;
    productId: number;
    infoId?: number;
    warehouseId: number;
    name: string;
    code: string;
    barcode: string;
    stock: number | null;
    inStock: boolean;
    price: number;
    imageUrl?: string;
    categoryId?: number;
  }>;
  customers: Array<{ id: number; name: string }>;
  categories: Array<{ id: number; name: string }>;
}

export interface HeldSaleDraft {
  customerId: number;
  walkIn?: SaleInput['walkIn'];
  warehouseId: number;
  items: Array<SaleLineInput & { stock: number | null }>;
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
  page: number;
  lastPage: number;
}
