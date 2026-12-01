import type {
  CatalogAttribute,
  CatalogAttributeInput,
  CatalogResponse,
  CatalogUnit,
  CatalogUnitInput,
  CatalogUnitKind
} from './catalogTypes';
import { posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { requiredId, requiredText, rows, status, text } from '@services/api/pos/posPayload';

const unitPath: Record<CatalogUnitKind, string> = {
  weight: 'weight-units',
  measurement: 'measurement-units'
};

function unitUrl(kind: CatalogUnitKind): string {
  return `api/v100/admin/${unitPath[kind]}`;
}

export async function getCatalogUnits(
  kind: CatalogUnitKind
): Promise<CatalogResponse<CatalogUnit>> {
  const data = await posCollection(unitUrl(kind));
  return {
    success: true,
    items: data.map((item) => ({
      id: requiredId(item.id, 'Catalog unit'),
      name: requiredText(item.name, 'Catalog unit')
    }))
  };
}

export async function saveCatalogUnit(
  kind: CatalogUnitKind,
  values: CatalogUnitInput,
  id?: number
): Promise<CatalogResponse<CatalogUnit>> {
  await posRequest(unitUrl(kind) + (id ? `/${id}` : ''), {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify({ name: values.name })
  });
  return getCatalogUnits(kind);
}

export async function deleteCatalogUnit(
  kind: CatalogUnitKind,
  id: number
): Promise<CatalogResponse<CatalogUnit>> {
  await posRequest(`${unitUrl(kind)}/${id}`, { method: 'DELETE' });
  return getCatalogUnits(kind);
}

export async function getCatalogAttributes(): Promise<CatalogResponse<CatalogAttribute>> {
  const data = await posCollection('api/v100/admin/attributes');
  return {
    success: true,
    items: data.map((item) => ({
      id: requiredId(item.id, 'Catalog attribute'),
      name: requiredText(item.name, 'Catalog attribute'),
      status: status(item.status),
      elements: rows(item.item_data ?? item.attribute_items ?? item.items).map((element) => ({
        id: String(requiredId(element.id, 'Catalog attribute item')),
        name: requiredText(element.name, 'Catalog attribute item'),
        color: text(element.color),
        imageName: text(element.image ?? element.image_url) || null
      }))
    }))
  };
}

export async function saveCatalogAttribute(
  values: CatalogAttributeInput,
  id?: number
): Promise<CatalogResponse<CatalogAttribute>> {
  await posRequest(`api/v100/admin/attributes${id ? `/${id}` : ''}`, {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify({
      name: values.name,
      status: values.status,
      item_data: values.elements.map((item) => ({
        ...(Number.isInteger(Number(item.id)) && Number(item.id) > 0
          ? { id: Number(item.id) }
          : {}),
        name: item.name,
        color: item.color || null
      }))
    })
  });
  return getCatalogAttributes();
}

export async function deleteCatalogAttribute(
  id: number
): Promise<CatalogResponse<CatalogAttribute>> {
  await posRequest(`api/v100/admin/attributes/${id}`, { method: 'DELETE' });
  return getCatalogAttributes();
}
