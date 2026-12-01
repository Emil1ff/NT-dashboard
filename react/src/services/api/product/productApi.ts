import { fakeProducts } from './productMock';
import type {
  ProductFilters,
  ProductFormAccess,
  ProductMutationPayload,
  ProductResponse,
  ProductStockPriceDetails,
  ProductStockPriceMutation,
  ProductsResponse,
  UpdateProductPayload
} from './productTypes';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import {
  number,
  record,
  relationName,
  requiredId,
  requiredText,
  rows,
  status,
  text,
  type PosRecord
} from '@services/api/pos/posPayload';

function flag(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'Yes' || value === 'yes';
}

function formOptions(value: unknown): Array<{ id: number; name: string }> {
  return rows(value).map((item) => ({
    id: requiredId(item.id, 'Product form option'),
    name: requiredText(item.name, 'Product form option')
  }));
}

function productAttributeSelection(value: unknown): { attributeIds: number[]; itemIds: number[] } {
  const keyed = Object.entries(record(value)).filter(([key]) => {
    const value = Number(key);
    return Number.isInteger(value) && value > 0;
  });
  if (keyed.length > 0)
    return {
      attributeIds: keyed.map(([key]) => Number(key)),
      itemIds: keyed.flatMap(([, itemIds]) =>
        (Array.isArray(itemIds) ? itemIds : []).map((itemId) =>
          requiredId(itemId, 'Product attribute item')
        )
      )
    };

  const normalized = rows(value).map((item) => {
    const raw = item.attributes ?? item.attribute;
    const rawItems = item.attribute_items;
    return {
      attributes: (Array.isArray(raw) ? raw : []).map((entry) =>
        requiredId(record(entry).id ?? entry, 'Product attribute')
      ),
      items: (Array.isArray(rawItems) ? rawItems : []).map((entry) =>
        requiredId(record(entry).id ?? entry, 'Product attribute item')
      )
    };
  });
  return {
    attributeIds: [...new Set(normalized.flatMap(({ attributes }) => attributes))],
    itemIds: [...new Set(normalized.flatMap(({ items }) => items))]
  };
}

function formAccessFromInfo(info: PosRecord): ProductFormAccess {
  const fieldPermissions = Object.fromEntries(
    Object.entries(record(info.field_permissions)).map(([field, permission]) => {
      const values = record(permission);
      return [field, { view: flag(values.view), update: flag(values.update) }];
    })
  );
  const lookupPermissions = Object.fromEntries(
    Object.entries(record(info.lookup_permissions)).map(([lookup, allowed]) => [
      lookup,
      flag(allowed)
    ])
  );
  return {
    fieldPermissions,
    lookupPermissions,
    canSubmit: flag(info.can_submit_product_form)
  };
}

function productFormAccess(item: PosRecord): ProductFormAccess | undefined {
  if (!item.product_create_info || typeof item.product_create_info !== 'object') return undefined;
  return formAccessFromInfo(record(item.product_create_info));
}

export async function getProductCreateInfo() {
  const info = record(await posRequest('api/v100/admin/products/create'));
  return {
    formAccess: formAccessFromInfo(info),
    categories: formOptions(info.categories),
    brands: formOptions(info.brands),
    manufacturers: formOptions(info.manufacturers),
    weights: formOptions(info.weight_units),
    measurements: formOptions(info.measurement_units),
    attributes: formOptions(info.attributes),
    barcode: text(info.barcode)
  };
}

function posProduct(item: PosRecord): import('./productTypes').Product {
  const price = number(item.price);
  const salePrice = number(item.customer_buying_price, price);
  const attributeSelection = productAttributeSelection(item.old_attribute_data);
  const productInfo = record(item.product_info);
  const availability = text(item.available_for ?? item.is_available_for);
  const productInfoIdValue = item.product_info_id ?? productInfo.id;
  const productInfoId =
    productInfoIdValue === null || productInfoIdValue === undefined
      ? null
      : requiredId(productInfoIdValue, 'Product info');
  return {
    id: requiredId(item.id, 'Product'),
    productInfoId,
    productInfo:
      Object.keys(productInfo).length > 0
        ? {
            id: requiredId(productInfo.id, 'Product info'),
            ...(productInfo.sku !== undefined ? { sku: text(productInfo.sku) } : {}),
            ...(productInfo.muk !== undefined ? { muk: text(productInfo.muk) } : {}),
            ...(productInfo.barcode !== undefined ? { barcode: text(productInfo.barcode) } : {}),
            ...(productInfo.barcode_image !== undefined
              ? { barcodeImage: text(productInfo.barcode_image) }
              : {})
          }
        : null,
    photo_url: text(item.thumb_url ?? item.image),
    imageName: text(item.thumb) || null,
    name: text(item.name),
    muk: text(item.muk),
    sku: text(item.sku),
    barcode: text(item.barcode),
    category: relationName(item.category),
    brand: relationName(item.brand),
    manufacturer: relationName(item.manufacturer),
    model: text(item.model),
    salesType: text(item.sale_type),
    stockQuantity: number(item.stock),
    packageCount: number(item.package_count),
    weight: number(item.weight),
    weightUnit: relationName(item.weight_unit),
    dimensionLength: number(item.dimension_l),
    dimensionWidth: number(item.dimension_w),
    dimensionDepth: number(item.dimension_d),
    measure: relationName(item.measurement_unit),
    salePrice,
    purchasePrice: price,
    price: salePrice,
    alertQuantity: number(item.stock_alert_quantity),
    vatIncluded: text(item.tax_status ?? item.tax) === 'included',
    taxRate: number(item.custom_tax),
    notes: text(item.notes),
    description: text(item.desc),
    status: status(item.status),
    availability:
      availability === 'customer' || availability === 'warehouse' ? availability : 'both',
    installment: Boolean(item.installment),
    variant: flag(item.is_variant),
    batch: flag(item.is_batch_product),
    attributeIds: attributeSelection.attributeIds,
    attributeItemIds: attributeSelection.itemIds,
    partial: flag(item.split_sale ?? item.is_split_sale),
    formAccess: productFormAccess(item),
    created_at: text(item.created_at),
    updated_at: text(item.updated_at)
  };
}

async function catalogId(path: string, name: string): Promise<number | null> {
  if (!name.trim()) return null;
  if (/^\d+$/.test(name)) return Number(name);
  const all = await posCollection(`api/v100/admin/${path}`);
  const item = all.find(
    (entry) => text(entry.name).toLocaleLowerCase() === name.toLocaleLowerCase()
  );
  if (!item) throw new Error(`POS catalog value was not found: ${name}`);
  return requiredId(item.id, `Product ${path} option`);
}

async function productBody(values: ProductMutationPayload): Promise<Record<string, unknown>> {
  const canUpdate = (field: string) =>
    values.formAccess ? values.formAccess.fieldPermissions[field]?.update === true : true;
  const body: Record<string, unknown> = {};

  if (canUpdate('category_id')) {
    const categoryId = await catalogId('categories', values.category);
    if (!categoryId) throw new Error('Product category is required');
    body.category_id = categoryId;
  }
  if (canUpdate('name')) body.name = values.name;
  if (canUpdate('muk')) body.muk = values.muk || null;
  if (canUpdate('barcode')) body.barcode = values.barcode;
  if (canUpdate('brand_id')) body.brand_id = await catalogId('brands', values.brand ?? '');
  if (canUpdate('manufacturer_id'))
    body.manufacturer_id = await catalogId('manufacturers', values.manufacturer ?? '');
  if (canUpdate('model')) body.model = values.model || null;
  if (canUpdate('price')) body.price = values.purchasePrice ?? values.price;
  if (canUpdate('customer_buying_price'))
    body.customer_buying_price = values.salePrice ?? values.price;
  if (canUpdate('sale_type')) body.sale_type = values.salesType ?? 'piece';
  if (canUpdate('package_count')) body.package_count = values.packageCount ?? 1;
  if (values.salesType === 'weight_unit') {
    if (canUpdate('weight')) body.weight = values.weight || null;
    if (canUpdate('weight_unit_id'))
      body.weight_unit_id = await catalogId('weight-units', values.weightUnit ?? '');
  }
  if (values.salesType === 'measurement_unit') {
    if (canUpdate('dimension_l')) body.dimension_l = values.dimensionLength || null;
    if (canUpdate('dimension_w')) body.dimension_w = values.dimensionWidth || null;
    if (canUpdate('dimension_d')) body.dimension_d = values.dimensionDepth || null;
    if (canUpdate('measurement_unit_id'))
      body.measurement_unit_id = await catalogId('measurement-units', values.measure ?? '');
  }
  if (canUpdate('stock_alert_quantity')) body.stock_alert_quantity = values.alertQuantity ?? 0;
  if (canUpdate('notes')) body.notes = values.notes || null;
  if (canUpdate('desc')) body.desc = values.description || null;
  if (canUpdate('thumb') && values.imageDataUrl !== undefined) body.thumb = values.imageDataUrl;
  if (canUpdate('is_variant')) body.is_variant = values.variant ?? false;
  if (canUpdate('is_batch_product')) body.is_batch_product = values.batch ?? false;
  if (canUpdate('attribute_data'))
    body.attribute_data = JSON.stringify(
      (values.attributeData ?? []).map((row) => ({
        attributes: row.attributes,
        attribute_items: row.attributeItems ?? []
      }))
    );
  if (canUpdate('split_sale')) body.split_sale = values.partial ?? false;
  if (canUpdate('tax_status')) body.tax_status = values.vatIncluded ? 'included' : 'excluded';
  if (canUpdate('custom_tax')) body.custom_tax = values.taxRate ?? 0;
  if (canUpdate('status')) body.status = values.status ?? 'active';
  if (canUpdate('available_for'))
    body.available_for = values.availability === 'both' ? 'all' : (values.availability ?? 'all');

  return body;
}

/** Product transport layer. Redux state and request lifecycles belong to productSlice. */
export async function getProducts(filters: ProductFilters): Promise<ProductsResponse> {
  if (isPosConfigured()) {
    const all = (await posCollection('api/v100/admin/product-list')).map(posProduct);
    const search = filters.search?.toLocaleLowerCase();
    const filtered = all.filter(
      (item) =>
        (!search ||
          `${item.name} ${item.sku} ${item.barcode}`.toLocaleLowerCase().includes(search)) &&
        (!filters.categories || item.category === filters.categories)
    );
    const limit = filters.limit ?? 10;
    const offset = Math.max(0, (filters.page ?? 1) - 1) * limit;
    return {
      success: true,
      time: new Date().toISOString(),
      message: 'Products loaded',
      total_products: filtered.length,
      offset,
      limit,
      products: filtered.slice(offset, offset + limit)
    };
  }
  return fakeProducts.getProducts(filters);
}

export async function getProduct(id: number): Promise<ProductResponse> {
  if (isPosConfigured())
    return {
      success: true,
      message: 'Product loaded',
      product: posProduct(record(await posRequest(`api/v100/admin/products/${id}`)))
    };
  return fakeProducts.getProductById(id);
}

export async function getProductStockPriceDetails(
  productId: number
): Promise<ProductStockPriceDetails> {
  if (!isPosConfigured()) {
    const response = await fakeProducts.getProductById(productId);
    if (!response.product) throw new Error(response.message);
    return {
      productId,
      productName: response.product.name,
      isVariant: response.product.variant,
      alertQuantity: response.product.alertQuantity,
      canEdit: false,
      permissions: {},
      rows: [
        {
          id: productId,
          warehouseId: 0,
          warehouseName: '—',
          quantity: response.product.stockQuantity,
          purchasePrice: response.product.purchasePrice,
          salePrice: response.product.salePrice
        }
      ]
    };
  }

  const payload = record(await posRequest<unknown>(`api/v100/admin/product-stocks/${productId}`));
  const product = record(record(payload.product_details).product);
  const warehouseOptions = rows(payload.warehouses).map((warehouse) => ({
    id: number(warehouse.id),
    name: text(warehouse.name)
  }));
  const warehouseNames = new Map(
    warehouseOptions.map((warehouse) => [warehouse.id, warehouse.name])
  );
  const warehouseIdsByName = new Map<string, number | null>();
  for (const warehouse of warehouseOptions) {
    if (!Number.isInteger(warehouse.id) || warehouse.id <= 0 || !warehouse.name.trim()) continue;
    const normalizedName = warehouse.name.trim().toLocaleLowerCase();
    const existingId = warehouseIdsByName.get(normalizedName);
    warehouseIdsByName.set(
      normalizedName,
      existingId === undefined || existingId === warehouse.id ? warehouse.id : null
    );
  }
  const stockRows = rows(payload.old_stocks);
  const resolveWarehouseId = (stock: PosRecord): number => {
    const directId = number(stock.warehouse_id);
    if (Number.isInteger(directId) && directId > 0) return directId;
    const normalizedName = relationName(stock.warehouse).trim().toLocaleLowerCase();
    return warehouseIdsByName.get(normalizedName) ?? 0;
  };
  const isVariant = flag(product.is_variant);
  const permissions = Object.fromEntries(
    Object.entries(record(payload.permissions)).map(([field, permission]) => {
      const abilities = record(permission);
      return [field, { view: flag(abilities.view), update: flag(abilities.update) }];
    })
  );
  const hasPermissionMap = Object.keys(permissions).length > 0;
  const canEditPrice = hasPermissionMap
    ? permissions.price?.update === true || permissions.customer_buying_price?.update === true
    : true;
  return {
    productId,
    productName: text(product.name, `#${productId}`),
    isVariant,
    ...(Object.prototype.hasOwnProperty.call(product, 'stock_alert_quantity')
      ? { alertQuantity: number(product.stock_alert_quantity) }
      : {}),
    canEdit: !isVariant && stockRows.some((stock) => resolveWarehouseId(stock) > 0) && canEditPrice,
    permissions,
    rows: stockRows.map((stock) => ({
      id: number(stock.product_stock_id ?? stock.id),
      warehouseId: resolveWarehouseId(stock),
      warehouseName:
        relationName(stock.warehouse) || warehouseNames.get(number(stock.warehouse_id)) || '—',
      quantity: number(stock.quantity ?? stock.stock),
      ...(Object.prototype.hasOwnProperty.call(stock, 'price') ||
      Object.prototype.hasOwnProperty.call(stock, 'stock_price')
        ? { purchasePrice: number(stock.price ?? stock.stock_price) }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(stock, 'customer_buying_price') ||
      Object.prototype.hasOwnProperty.call(stock, 'stock_customer_buying_price')
        ? {
            salePrice: number(stock.customer_buying_price ?? stock.stock_customer_buying_price)
          }
        : {})
    }))
  };
}

export async function updateProductStockPrice(
  productId: number,
  values: ProductStockPriceMutation
): Promise<ProductStockPriceDetails> {
  if (!isPosConfigured()) throw new Error('Stock price editing requires the POS API');
  if (!values.warehouseId) throw new Error('A warehouse is required');
  const stock: Record<string, unknown> = {
    warehouse: values.warehouseId,
    ...(values.productStockId ? { product_stock_id: values.productStockId } : {}),
    ...(values.purchasePrice !== undefined ? { price: values.purchasePrice } : {}),
    ...(values.salePrice !== undefined ? { customer_buying_price: values.salePrice } : {})
  };
  await posRequest(`api/v100/admin/product-stocks/${productId}`, {
    method: 'PUT',
    body: JSON.stringify({
      ...(values.alertQuantity !== undefined ? { alert_quantity: values.alertQuantity } : {}),
      warehouse_stock: [stock]
    })
  });
  return getProductStockPriceDetails(productId);
}

export async function createProduct(values: ProductMutationPayload): Promise<ProductResponse> {
  if (isPosConfigured()) {
    if (values.variant && number(values.stockQuantity) > 0)
      throw new Error('Variant products cannot be created with initial stock from this form');
    if (number(values.stockQuantity) > 0 && !values.warehouseId)
      throw new Error('Select a warehouse for initial stock');
    const created = record(
      await posRequest('api/v100/admin/products/store', {
        method: 'POST',
        body: JSON.stringify(await productBody(values))
      })
    );
    const productId = requiredId(created.id, 'Created product');
    if (number(values.stockQuantity) > 0) {
      try {
        await posRequest('api/v100/admin/product-stocks', {
          method: 'POST',
          body: JSON.stringify({
            product_id: productId,
            alert_quantity: values.alertQuantity ?? 0,
            warehouse_stock: [
              {
                warehouse: values.warehouseId,
                quantity: values.stockQuantity,
                adjust_type: 'Add',
                price: values.purchasePrice ?? values.price,
                customer_buying_price: values.salePrice ?? values.price
              }
            ]
          })
        });
      } catch (error) {
        throw new Error(
          `Product ${productId} was created, but initial stock failed: ${error instanceof Error ? error.message : String(error)}`,
          { cause: error }
        );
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
  if (isPosConfigured())
    return {
      success: true,
      message: 'Product updated',
      product: posProduct(
        record(
          await posRequest(`api/v100/admin/products/${id}`, {
            method: 'PUT',
            body: JSON.stringify(await productBody(values))
          })
        )
      )
    };
  return fakeProducts.updateProduct(id, values);
}

export async function deleteProduct(id: number): Promise<ProductResponse> {
  if (isPosConfigured()) {
    await posRequest(`api/v100/admin/products/${id}`, { method: 'DELETE' });
    return { success: true, message: 'Product deleted' };
  }
  return fakeProducts.deleteProduct(id);
}
