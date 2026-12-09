import type {
  CatalogAttribute,
  CatalogAttributeInput,
  CatalogAttributeProduct,
  CatalogResponse,
  CatalogUnit,
  CatalogUnitInput,
  CatalogUnitKind
} from './catalogTypes';
import { posRequest } from '@services/api/pos/posClient';
import { posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import {
  number,
  requiredId,
  rows,
  status,
  text,
  type PosRecord
} from '@services/api/pos/posPayload';

const unitPath: Record<CatalogUnitKind, string> = {
  weight: 'weight-units',
  measurement: 'measurement-units'
};

function unitUrl(kind: CatalogUnitKind): string {
  return `api/v100/admin/${unitPath[kind]}`;
}

export async function getCatalogUnits(
  kind: CatalogUnitKind,
  options: PosPageOptions = { perPage: 100 }
): Promise<CatalogResponse<CatalogUnit>> {
  const { items: data, total } = await posPage(unitUrl(kind), options);
  return {
    success: true,
    total,
    items: data.map((item) => ({
      id: requiredId(item.id, 'Catalog unit'),
      name: text(item.name)
    }))
  };
}

export async function saveCatalogUnit(
  kind: CatalogUnitKind,
  values: CatalogUnitInput,
  id?: number
): Promise<void> {
  await posRequest(unitUrl(kind) + (id ? `/${id}` : ''), {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify({ name: values.name })
  });
}

export async function deleteCatalogUnit(kind: CatalogUnitKind, id: number): Promise<void> {
  await posRequest(`${unitUrl(kind)}/${id}`, { method: 'DELETE' });
}

const attributePath = 'api/v100/admin/attributes';

function catalogAttribute(item: PosRecord): CatalogAttribute {
  return {
    id: requiredId(item.id, 'Catalog attribute'),
    name: text(item.name),
    status: item.status == null ? undefined : status(item.status),
    elements: rows(item.item_data ?? item.attribute_items ?? item.items).map((element) => ({
      id: String(requiredId(element.id, 'Catalog attribute item')),
      name: text(element.name),
      color: text(element.color),
      imageName: text(element.image ?? element.image_url) || null,
      imageUrl: text(element.file_url) || undefined
    }))
  };
}

export async function getCatalogAttributes(
  options: PosPageOptions = { perPage: 100 }
): Promise<CatalogResponse<CatalogAttribute>> {
  const { items, total } = await posPage(attributePath, options);
  return { success: true, total, items: items.map(catalogAttribute) };
}

export async function getCatalogAttribute(id: number, signal?: AbortSignal) {
  return catalogAttribute(await posRequest<PosRecord>(attributePath + '/' + id, { signal }));
}

export async function getCatalogAttributeProducts(id: number, options: PosPageOptions) {
  const page = await posPage(attributePath + '/' + id + '/products', options);
  return {
    total: page.total,
    items: page.items.map((item): CatalogAttributeProduct => ({
      id: requiredId(item.id, 'Attribute product'),
      name: text(item.name),
      code: text(item.code),
      category: text(item.category),
      stockQuantity: item.stock_quantity == null ? undefined : number(item.stock_quantity)
    }))
  };
}

export async function saveCatalogAttribute(
  values: CatalogAttributeInput,
  id?: number
): Promise<void> {
  await posRequest(`api/v100/admin/attributes${id ? `/${id}` : ''}`, {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify({
      name: values.name,
      status: values.status,
      item_data: values.elements?.map((item) => ({
        ...(Number.isInteger(Number(item.id)) && Number(item.id) > 0
          ? { id: Number(item.id) }
          : {}),
        name: item.name,
        color: item.color || null
      }))
    })
  });
}

export async function deleteCatalogAttribute(id: number): Promise<void> {
  await posRequest(`api/v100/admin/attributes/${id}`, { method: 'DELETE' });
}
