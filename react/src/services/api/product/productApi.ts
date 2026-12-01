import { fakeProducts } from './productMock';
import type {
  ProductFilters,
  ProductMutationPayload,
  ProductResponse,
  ProductsResponse,
  UpdateProductPayload
} from './productTypes';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { id, number, record, relationName, status, text, type PosRecord } from '@services/api/pos/posPayload';

function posProduct(item: PosRecord): import('./productTypes').Product {
  const price = number(item.price);
  const salePrice = number(item.customer_buying_price, price);
  return {
    id: id(item.id), photo_url: text(item.image), imageName: text(item.thumb) || null,
    name: text(item.name), muk: text(item.muk), sku: text(item.sku), barcode: text(item.barcode),
    category: relationName(item.category), brand: relationName(item.brand),
    manufacturer: relationName(item.manufacturer), model: text(item.model),
    salesType: text(item.sale_type), stockQuantity: number(item.stock),
    packageCount: number(item.package_count), measure: relationName(item.measurement_unit),
    salePrice, purchasePrice: price, price: salePrice,
    alertQuantity: number(item.stock_alert_quantity), vatIncluded: item.tax === 'included',
    taxRate: number(item.custom_tax), notes: text(item.notes), description: text(item.desc),
    status: status(item.status),
    availability: item.is_available_for === 'customer' || item.is_available_for === 'warehouse'
      ? item.is_available_for : 'both',
    installment: Boolean(item.installment), variant: item.is_variant === 'Yes' || item.is_variant === true,
    partial: item.is_split_sale === 'Yes' || item.is_split_sale === true,
    created_at: text(item.created_at), updated_at: text(item.updated_at)
  };
}

async function catalogId(path: string, name: string): Promise<number | null> {
  if (!name.trim()) return null;
  if (/^\d+$/.test(name)) return Number(name);
  const all = await posCollection(`api/v100/admin/${path}`);
  const item = all.find((entry) => text(entry.name).toLocaleLowerCase() === name.toLocaleLowerCase());
  if (!item) throw new Error(`POS catalog value was not found: ${name}`);
  return id(item.id);
}

async function productBody(values: ProductMutationPayload): Promise<Record<string, unknown>> {
  const categoryId = await catalogId('categories', values.category);
  if (!categoryId) throw new Error('Product category is required');
  return {
    category_id: categoryId, name: values.name, barcode: values.barcode,
    brand_id: await catalogId('brands', values.brand ?? ''),
    manufacturer_id: await catalogId('manufacturers', values.manufacturer ?? ''),
    model: values.model || null, price: values.purchasePrice ?? values.price,
    customer_buying_price: values.salePrice ?? values.price,
    measurement_unit_id: await catalogId('measurement-units', values.measure ?? ''),
    notes: values.notes || null, desc: values.description || null,
    is_variant: values.variant ?? false, split_sale: values.partial ?? false,
    tax_status: values.vatIncluded ? 'included' : 'excluded', custom_tax: values.taxRate ?? 0,
    status: values.status ?? 'active', available_for: values.availability === 'both' ? 'all' : values.availability ?? 'all'
  };
}

/** Product transport layer. Redux state and request lifecycles belong to productSlice. */
export async function getProducts(filters: ProductFilters): Promise<ProductsResponse> {
  if (isPosConfigured()) {
    const all = (await posCollection('api/v100/admin/product-list')).map(posProduct);
    const search = filters.search?.toLocaleLowerCase();
    const filtered = all.filter((item) =>
      (!search || `${item.name} ${item.sku} ${item.barcode}`.toLocaleLowerCase().includes(search))
      && (!filters.categories || item.category === filters.categories));
    const limit = filters.limit ?? 10;
    const offset = Math.max(0, (filters.page ?? 1) - 1) * limit;
    return { success: true, time: new Date().toISOString(), message: 'Products loaded',
      total_products: filtered.length, offset, limit, products: filtered.slice(offset, offset + limit) };
  }
  return fakeProducts.getProducts(filters);
}

export async function getProduct(id: number): Promise<ProductResponse> {
  if (isPosConfigured()) return { success: true, message: 'Product loaded',
    product: posProduct(record(await posRequest(`api/v100/admin/products/${id}`))) };
  return fakeProducts.getProductById(id);
}

export async function createProduct(values: ProductMutationPayload): Promise<ProductResponse> {
  if (isPosConfigured()) {
    if (number(values.stockQuantity) > 0 && !values.warehouseId) throw new Error('Select a warehouse for initial stock');
    const created = record(await posRequest('api/v100/admin/products/store', {
      method: 'POST', body: JSON.stringify(await productBody(values))
    }));
    const productId = id(created.id);
    if (number(values.stockQuantity) > 0) {
      try {
        await posRequest('api/v100/admin/product-stocks', { method: 'POST', body: JSON.stringify({
          product_id: productId, alert_quantity: values.alertQuantity ?? 0,
          warehouse_stock: [{ warehouse: values.warehouseId, quantity: values.stockQuantity,
            adjust_type: 'Add', price: values.purchasePrice ?? values.price,
            customer_buying_price: values.salePrice ?? values.price }]
        }) });
      } catch (error) {
        throw new Error(`Product ${productId} was created, but initial stock failed: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
      }
    }
    return { success: true, message: 'Product created', product: posProduct(created) };
  }
  return fakeProducts.createProduct(values);
}

export async function updateProduct({
  id,
  values
}: UpdateProductPayload): Promise<ProductResponse> {
  if (isPosConfigured()) return { success: true, message: 'Product updated',
    product: posProduct(record(await posRequest(`api/v100/admin/products/${id}`, {
      method: 'PUT', body: JSON.stringify(await productBody(values))
    }))) };
  return fakeProducts.updateProduct(id, values);
}

export async function deleteProduct(id: number): Promise<ProductResponse> {
  if (isPosConfigured()) {
    await posRequest(`api/v100/admin/products/${id}`, { method: 'DELETE' });
    return { success: true, message: 'Product deleted' };
  }
  return fakeProducts.deleteProduct(id);
}
