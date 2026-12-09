import type {
  ProductCatalogInput,
  ProductCatalogKind,
  ProductCatalogResponse
} from './productCatalogTypes';
import { posRequest } from '@services/api/pos/posClient';
import { posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import { record, requiredId, status, text } from '@services/api/pos/posPayload';

const posCatalogPath: Record<ProductCatalogKind, string> = {
  categories: 'categories',
  brands: 'brands',
  manufacturers: 'manufacturers'
};

function posCatalogUrl(kind: ProductCatalogKind): string {
  return `api/v100/admin/${posCatalogPath[kind]}`;
}

export async function getProductCatalog(
  kind: ProductCatalogKind,
  options: PosPageOptions = { perPage: 100 }
): Promise<ProductCatalogResponse> {
  const { items: data, total } = await posPage(posCatalogUrl(kind), options);
  const byId = new Map(
    data.map((item) => [requiredId(item.id, 'Product catalog option'), text(item.name)])
  );
  return {
    success: true,
    message: 'Catalog loaded',
    total,
    items: data.map((item) => {
      const parentId = Number(item.parent_id);
      return {
        id: requiredId(item.id, 'Product catalog option'),
        name: text(item.name),
        parent:
          (parentId > 0 ? byId.get(requiredId(parentId, 'Product catalog parent')) : '') ??
          text(item.parent_name ?? record(item.parent).name),
        description: text(item.desc),
        imageName: text(item.image_url ?? item.image) || null,
        status: status(item.status)
      };
    })
  };
}

export async function saveProductCatalogEntity(
  kind: ProductCatalogKind,
  values: Partial<ProductCatalogInput> & { image?: File },
  id?: number
): Promise<void> {
  const list = kind === 'categories' && values.parent ? await getProductCatalog(kind) : null;
  const parentId = list?.items.find((item) => item.name === values.parent)?.id;
  const path = posCatalogUrl(kind) + (id ? `/${id}` : '');
  const payload = {
    name: values.name,
    desc: values.description,
    status: values.status,
    ...(kind === 'categories' && values.parent !== undefined ? { parent_id: parentId ?? null } : {})
  };
  if (values.image) {
    const body = new FormData();
    for (const [key, value] of Object.entries(payload)) {
      if (value !== undefined) body.append(key, value === null ? '' : String(value));
    }
    if (id) body.append('_method', 'PUT');
    body.append('image', values.image);
    await posRequest(path, { method: 'POST', body });
  } else {
    await posRequest(path, { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) });
  }
}

export async function importProductCatalog(kind: ProductCatalogKind, file: File) {
  const body = new FormData();
  body.append('import_file', file);
  const path = kind === 'categories' ? 'product-categories' : posCatalogPath[kind];
  await posRequest(`api/v100/admin/${path}/import`, { method: 'POST', body });
}

export async function deleteProductCatalogEntity(
  kind: ProductCatalogKind,
  id: number
): Promise<void> {
  await posRequest(`${posCatalogUrl(kind)}/${id}`, { method: 'DELETE' });
}
