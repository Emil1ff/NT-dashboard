import { matchSorter } from 'match-sorter';
import productPlaceholderUrl from '@shared/assets/images/product-placeholder.svg';
import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type { Product, ProductMutationPayload } from './productTypes';

const STORAGE_KEY = 'nt_dashboard_products_v2';

const initialProducts: Product[] = [
  {
    id: 1,
    productInfoId: null,
    productInfo: null,
    photo_url: productPlaceholderUrl,
    imageName: null,
    name: 'Apple iPhone 15 128GB Black',
    muk: 'DEMO-TECH-001',
    sku: 'TECH-0001',
    barcode: '1793861692',
    category: 'Smartfonlar',
    brand: 'Apple',
    manufacturer: 'Apple',
    model: 'iPhone 15',
    salesType: 'piece',
    stockQuantity: 18,
    packageCount: 18,
    weight: 0,
    weightUnit: '',
    dimensionLength: 0,
    dimensionWidth: 0,
    dimensionDepth: 0,
    measure: 'ədəd',
    salePrice: 1849.99,
    purchasePrice: 1899.99,
    price: 1849.99,
    alertQuantity: 3,
    vatIncluded: true,
    taxRate: 18,
    notes: '',
    description: 'Apple iPhone 15, 128 GB yaddaş, qara rəng.',
    status: 'active',
    availability: 'both',
    installment: true,
    variant: false,
    batch: false,
    attributeIds: [],
    attributeItemIds: [],
    partial: false,
    created_at: new Date(Date.UTC(2026, 0, 1)).toISOString(),
    updated_at: new Date(Date.UTC(2026, 0, 1)).toISOString()
  },
  {
    id: 2,
    productInfoId: null,
    productInfo: null,
    photo_url: productPlaceholderUrl,
    imageName: null,
    name: 'Apple MacBook Air 13 M3 8/256GB',
    muk: 'DEMO-TECH-004',
    sku: 'TECH-0004',
    barcode: '1793861695',
    category: 'Noutbuklar',
    brand: 'Apple',
    manufacturer: 'Apple',
    model: 'MacBook Air 13 M3',
    salesType: 'piece',
    stockQuantity: 9,
    packageCount: 9,
    weight: 0,
    weightUnit: '',
    dimensionLength: 0,
    dimensionWidth: 0,
    dimensionDepth: 0,
    measure: 'ədəd',
    salePrice: 2399.99,
    purchasePrice: 2499.99,
    price: 2399.99,
    alertQuantity: 2,
    vatIncluded: true,
    taxRate: 18,
    notes: '',
    description: 'Apple MacBook Air 13 M3, 8 GB RAM və 256 GB SSD.',
    status: 'active',
    availability: 'both',
    installment: true,
    variant: false,
    batch: false,
    attributeIds: [],
    attributeItemIds: [],
    partial: false,
    created_at: new Date(Date.UTC(2026, 0, 2)).toISOString(),
    updated_at: new Date(Date.UTC(2026, 0, 2)).toISOString()
  }
];

function fromValues(values: ProductMutationPayload, id: number): Product {
  const salePrice = values.salePrice ?? values.price;
  const now = new Date().toISOString();
  return {
    id,
    productInfoId: null,
    productInfo: null,
    photo_url: productPlaceholderUrl,
    imageName: values.imageName ?? null,
    name: values.name,
    muk: values.muk || `MUK-${String(id).padStart(4, '0')}`,
    sku: values.sku || `SKU-${String(id).padStart(4, '0')}`,
    barcode: values.barcode || `179${String(Date.now()).slice(-7)}`,
    category: values.category,
    brand: values.brand ?? '',
    manufacturer: values.manufacturer ?? '',
    model: values.model ?? '',
    salesType: values.salesType ?? 'piece',
    stockQuantity: values.stockQuantity ?? 0,
    packageCount: values.packageCount ?? 1,
    weight: values.weight ?? 0,
    weightUnit: values.weightUnit ?? '',
    dimensionLength: values.dimensionLength ?? 0,
    dimensionWidth: values.dimensionWidth ?? 0,
    dimensionDepth: values.dimensionDepth ?? 0,
    measure: values.measure ?? 'ədəd',
    salePrice,
    purchasePrice: values.purchasePrice ?? 0,
    price: salePrice,
    alertQuantity: values.alertQuantity ?? 0,
    vatIncluded: values.vatIncluded ?? true,
    taxRate: values.taxRate ?? 0,
    notes: values.notes ?? '',
    description: values.description,
    status: values.status ?? 'active',
    availability: values.availability ?? 'both',
    installment: values.installment ?? false,
    variant: values.variant ?? false,
    batch: values.batch ?? false,
    attributeIds: values.attributeData?.flatMap((row) => row.attributes) ?? [],
    attributeItemIds: values.attributeData?.flatMap((row) => row.attributeItems ?? []) ?? [],
    partial: values.partial ?? false,
    created_at: now,
    updated_at: now
  };
}

const records = readLocalRecords(STORAGE_KEY, initialProducts);

export const fakeProducts = {
  records,

  async getProducts({
    page = 1,
    limit = 100,
    categories,
    search,
    sort
  }: {
    page?: number;
    limit?: number;
    categories?: string | string[];
    search?: string;
    sort?: string;
  }) {
    let products = [...this.records];
    const categoryValues = categories
      ? Array.isArray(categories)
        ? categories
        : String(categories).split(/[.,]/)
      : [];
    if (categoryValues.length) {
      products = products.filter((product) => categoryValues.includes(product.category));
    }
    if (search) {
      products = matchSorter(products, search, {
        keys: ['name', 'muk', 'sku', 'barcode', 'category', 'brand']
      });
    }
    if (sort) {
      try {
        const [{ id, desc }] = JSON.parse(sort) as Array<{ id: keyof Product; desc: boolean }>;
        if (id) {
          products = products.toSorted((a, b) => {
            const first = a[id];
            const second = b[id];
            const comparison =
              typeof first === 'number' && typeof second === 'number'
                ? first - second
                : String(first ?? '').localeCompare(String(second ?? ''));
            return desc ? -comparison : comparison;
          });
        }
      } catch {
        // Ignore malformed client-side sort state.
      }
    }
    const offset = (page - 1) * limit;
    return {
      success: true,
      time: new Date().toISOString(),
      message: 'Products loaded',
      total_products: products.length,
      offset,
      limit,
      products: products.slice(offset, offset + limit)
    };
  },

  async getProductById(id: number) {
    const product = this.records.find((item) => item.id === id);
    return product
      ? { success: true, message: 'Product found', product: { ...product } }
      : { success: false, message: 'Product not found' };
  },

  async createProduct(values: ProductMutationPayload) {
    const id = this.records.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
    const product = fromValues(values, id);
    this.records.unshift(product);
    saveLocalRecords(STORAGE_KEY, this.records);
    return { success: true, message: 'Product created', product: { ...product } };
  },

  async updateProduct(id: number, values: ProductMutationPayload) {
    const index = this.records.findIndex((item) => item.id === id);
    if (index === -1) return { success: false, message: 'Product not found' };
    const current = this.records[index];
    const updated: Product = {
      ...current,
      ...values,
      imageName: values.imageName ?? current.imageName,
      salePrice: values.salePrice ?? values.price,
      price: values.salePrice ?? values.price,
      updated_at: new Date().toISOString()
    };
    this.records[index] = updated;
    saveLocalRecords(STORAGE_KEY, this.records);
    return { success: true, message: 'Product updated', product: { ...updated } };
  },

  async deleteProduct(id: number) {
    const index = this.records.findIndex((item) => item.id === id);
    if (index === -1) return { success: false, message: 'Product not found' };
    this.records.splice(index, 1);
    saveLocalRecords(STORAGE_KEY, this.records);
    return { success: true, message: 'Product deleted' };
  }
};
