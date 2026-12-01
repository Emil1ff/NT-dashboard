import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  ProductCatalogEntity,
  ProductCatalogInput,
  ProductCatalogKind,
  ProductCatalogResponse
} from './productCatalogTypes';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { record, requiredId, requiredText, status, text } from '@services/api/pos/posPayload';

const posCatalogPath: Record<ProductCatalogKind, string> = {
  categories: 'categories',
  brands: 'brands',
  manufacturers: 'manufacturers'
};

function posCatalogUrl(kind: ProductCatalogKind): string {
  return `api/v100/admin/${posCatalogPath[kind]}`;
}

const defaults: Record<ProductCatalogKind, ProductCatalogEntity[]> = {
  categories: [
    ['Smartfonlar', '', 'Smartfonlar məhsulları'],
    ['Android telefonlar', 'Smartfonlar', 'Android telefon məhsulları'],
    ['Büdcə smartfonları', 'Smartfonlar', 'Büdcə smartfonları məhsulları'],
    ['Noutbuklar', '', 'Noutbuklar məhsulları'],
    ['Ofis noutbukları', 'Noutbuklar', 'Ofis noutbukları məhsulları'],
    ['Oyun noutbukları', 'Noutbuklar', 'Oyun noutbukları məhsulları'],
    ['Qulaqlıqlar', '', 'Qulaqlıqlar məhsulları'],
    ['Ağıllı saatlar', '', 'Ağıllı saatlar məhsulları'],
    ['Kompüter aksesuarları', '', 'Kompüter aksesuarları məhsulları'],
    ['Televizorlar', '', 'Televizorlar məhsulları']
  ].map(([name, parent, description], index) => ({
    id: index + 1,
    name,
    parent,
    description,
    imageName: null,
    status: 'active'
  })),
  brands: ['Apple', 'Samsung', 'Xiaomi', 'Lenovo', 'ASUS', 'Sony', 'Logitech'].map(
    (name, index) => ({
      id: index + 1,
      name,
      parent: '',
      description: `${name} brend məhsulları`,
      imageName: null,
      status: 'active'
    })
  ),
  manufacturers: ['Apple', 'Samsung', 'Xiaomi', 'Lenovo', 'ASUS'].map((name, index) => ({
    id: index + 1,
    name,
    parent: '',
    description: `${name} istehsalçısı`,
    imageName: null,
    status: 'active'
  }))
};

const stores = new Map<ProductCatalogKind, ProductCatalogEntity[]>();

function records(kind: ProductCatalogKind) {
  const current = stores.get(kind);
  if (current) return current;
  const loaded = readLocalRecords(`nt_dashboard_product_${kind}`, defaults[kind]);
  stores.set(kind, loaded);
  return loaded;
}

export async function getProductCatalog(kind: ProductCatalogKind): Promise<ProductCatalogResponse> {
  if (isPosConfigured()) {
    const data = await posCollection(posCatalogUrl(kind));
    const byId = new Map(
      data.map((item) => [
        requiredId(item.id, 'Product catalog option'),
        requiredText(item.name, 'Product catalog option')
      ])
    );
    return {
      success: true,
      message: 'Catalog loaded',
      items: data.map((item) => {
        const parentId = Number(item.parent_id);
        return {
          id: requiredId(item.id, 'Product catalog option'),
          name: requiredText(item.name, 'Product catalog option'),
          parent:
            (parentId > 0 ? byId.get(requiredId(parentId, 'Product catalog parent')) : '') ??
            text(record(item.parent).name),
          description: text(item.desc),
          imageName: text(item.image_url ?? item.image) || null,
          status: status(item.status)
        };
      })
    };
  }
  return {
    success: true,
    message: 'Catalog loaded',
    items: records(kind).map((item) => ({ ...item }))
  };
}

export async function saveProductCatalogEntity(
  kind: ProductCatalogKind,
  values: ProductCatalogInput,
  id?: number
): Promise<ProductCatalogResponse> {
  if (isPosConfigured()) {
    const list = kind === 'categories' && values.parent ? await getProductCatalog(kind) : null;
    const parentId = list?.items.find((item) => item.name === values.parent)?.id;
    const path = posCatalogUrl(kind) + (id ? `/${id}` : '');
    await posRequest(path, {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify({
        name: values.name,
        desc: values.description,
        status: values.status,
        ...(kind === 'categories' ? { parent_id: parentId ?? null } : {})
      })
    });
    return getProductCatalog(kind);
  }
  const items = records(kind);
  if (id) {
    const index = items.findIndex((item) => item.id === id);
    if (index !== -1) items[index] = { ...values, id };
  } else {
    items.unshift({
      ...values,
      id: items.reduce((largest, item) => Math.max(largest, item.id), 0) + 1
    });
  }
  saveLocalRecords(`nt_dashboard_product_${kind}`, items);
  return getProductCatalog(kind);
}

export async function deleteProductCatalogEntity(
  kind: ProductCatalogKind,
  id: number
): Promise<ProductCatalogResponse> {
  if (isPosConfigured()) {
    await posRequest(`${posCatalogUrl(kind)}/${id}`, { method: 'DELETE' });
    return getProductCatalog(kind);
  }
  const items = records(kind);
  const index = items.findIndex((item) => item.id === id);
  if (index !== -1) items.splice(index, 1);
  saveLocalRecords(`nt_dashboard_product_${kind}`, items);
  return getProductCatalog(kind);
}
