import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  ProductCatalogEntity,
  ProductCatalogInput,
  ProductCatalogKind,
  ProductCatalogResponse
} from './productCatalogTypes';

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
  const items = records(kind);
  const index = items.findIndex((item) => item.id === id);
  if (index !== -1) items.splice(index, 1);
  saveLocalRecords(`nt_dashboard_product_${kind}`, items);
  return getProductCatalog(kind);
}
