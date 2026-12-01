export type ProductStatus = 'active' | 'inactive';
export type ProductAvailability = 'customer' | 'warehouse' | 'both';
export type ProductSalesType = 'piece' | 'weight_unit' | 'measurement_unit';

export interface ProductFieldPermission {
  view: boolean;
  update: boolean;
}

export interface ProductFormAccess {
  fieldPermissions: Record<string, ProductFieldPermission>;
  lookupPermissions: Record<string, boolean>;
  canSubmit: boolean;
}

export interface ProductInfoIdentity {
  id: number;
  sku?: string;
  muk?: string;
  barcode?: string;
  barcodeImage?: string;
}

export interface Product {
  id: number;
  productInfoId: number | null;
  productInfo: ProductInfoIdentity | null;
  photo_url: string;
  imageName: string | null;
  name: string;
  muk: string;
  sku: string;
  barcode: string;
  category: string;
  brand: string;
  manufacturer: string;
  model: string;
  salesType: string;
  stockQuantity: number;
  packageCount: number;
  weight: number;
  weightUnit: string;
  dimensionLength: number;
  dimensionWidth: number;
  dimensionDepth: number;
  measure: string;
  salePrice: number;
  purchasePrice: number;
  price: number;
  alertQuantity: number;
  vatIncluded: boolean;
  taxRate: number;
  notes: string;
  description: string;
  status: ProductStatus;
  availability: ProductAvailability;
  installment: boolean;
  variant: boolean;
  batch: boolean;
  attributeIds: number[];
  attributeItemIds: number[];
  partial: boolean;
  formAccess?: ProductFormAccess;
  created_at: string;
  updated_at: string;
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  categories?: string;
  search?: string;
  sort?: string;
}

export interface ProductsResponse {
  success: boolean;
  time: string;
  message: string;
  total_products: number;
  offset: number;
  limit: number;
  products: Product[];
}

export interface ProductResponse {
  success: boolean;
  message: string;
  time?: string;
  product?: Product;
}

export interface ProductMutationPayload {
  name: string;
  category: string;
  price: number;
  description: string;
  imageName?: string | null;
  imageDataUrl?: string;
  muk?: string;
  sku?: string;
  barcode?: string;
  brand?: string;
  manufacturer?: string;
  model?: string;
  salesType?: ProductSalesType;
  stockQuantity?: number;
  warehouseId?: number;
  packageCount?: number;
  weight?: number;
  weightUnit?: string;
  dimensionLength?: number;
  dimensionWidth?: number;
  dimensionDepth?: number;
  measure?: string;
  salePrice?: number;
  purchasePrice?: number;
  alertQuantity?: number;
  vatIncluded?: boolean;
  taxRate?: number;
  notes?: string;
  status?: ProductStatus;
  availability?: ProductAvailability;
  installment?: boolean;
  variant?: boolean;
  batch?: boolean;
  attributeData?: Array<{ attributes: number[]; attributeItems?: number[] }>;
  partial?: boolean;
  formAccess?: ProductFormAccess;
}

export interface UpdateProductPayload {
  id: number;
  values: ProductMutationPayload;
}

export interface ProductStockPriceRow {
  id: number;
  warehouseId: number;
  warehouseName: string;
  quantity: number;
  purchasePrice?: number;
  salePrice?: number;
}

export interface ProductStockPriceDetails {
  productId: number;
  productName: string;
  isVariant: boolean;
  alertQuantity?: number;
  canEdit: boolean;
  permissions: Record<string, ProductFieldPermission>;
  rows: ProductStockPriceRow[];
}

export interface ProductStockPriceMutation {
  warehouseId: number;
  productStockId?: number;
  purchasePrice?: number;
  salePrice?: number;
  alertQuantity?: number;
}
