import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  CatalogAttribute,
  CatalogAttributeInput,
  CatalogResponse,
  CatalogUnit,
  CatalogUnitInput,
  CatalogUnitKind
} from './catalogTypes';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { requiredId, requiredText, rows, status, text } from '@services/api/pos/posPayload';

const unitPath: Record<CatalogUnitKind, string> = {
  weight: 'weight-units',
  measurement: 'measurement-units'
};

function unitUrl(kind: CatalogUnitKind): string {
  return `api/v100/admin/${unitPath[kind]}`;
}

const unitDefaults: Record<CatalogUnitKind, CatalogUnit[]> = {
  weight: [{ id: 1, name: 'kg' }],
  measurement: [{ id: 1, name: 'ədəd' }]
};

const unitStores = new Map<CatalogUnitKind, CatalogUnit[]>();
let attributeStore: CatalogAttribute[] | null = null;

function nextId(items: Array<{ id: number }>): number {
  return items.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
}

function unitRecords(kind: CatalogUnitKind): CatalogUnit[] {
  const current = unitStores.get(kind);
  if (current) return current;
  const loaded = readLocalRecords(`nt_dashboard_catalog_${kind}_units`, unitDefaults[kind]);
  unitStores.set(kind, loaded);
  return loaded;
}

function attributeRecords(): CatalogAttribute[] {
  if (attributeStore) return attributeStore;
  attributeStore = readLocalRecords<CatalogAttribute>('nt_dashboard_catalog_attributes', []).map(
    (attribute) => ({
      ...attribute,
      elements: attribute.elements.map((element) => ({ ...element }))
    })
  );
  return attributeStore;
}

export async function getCatalogUnits(
  kind: CatalogUnitKind
): Promise<CatalogResponse<CatalogUnit>> {
  if (isPosConfigured()) {
    const data = await posCollection(unitUrl(kind));
    return {
      success: true,
      items: data.map((item) => ({
        id: requiredId(item.id, 'Catalog unit'),
        name: requiredText(item.name, 'Catalog unit')
      }))
    };
  }
  return { success: true, items: unitRecords(kind).map((item) => ({ ...item })) };
}

export async function saveCatalogUnit(
  kind: CatalogUnitKind,
  values: CatalogUnitInput,
  id?: number
): Promise<CatalogResponse<CatalogUnit>> {
  if (isPosConfigured()) {
    await posRequest(unitUrl(kind) + (id ? `/${id}` : ''), {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify({ name: values.name })
    });
    return getCatalogUnits(kind);
  }
  const items = unitRecords(kind);
  if (id) {
    const index = items.findIndex((item) => item.id === id);
    if (index !== -1) items[index] = { id, name: values.name };
  } else {
    items.unshift({ id: nextId(items), name: values.name });
  }
  saveLocalRecords(`nt_dashboard_catalog_${kind}_units`, items);
  return getCatalogUnits(kind);
}

export async function deleteCatalogUnit(
  kind: CatalogUnitKind,
  id: number
): Promise<CatalogResponse<CatalogUnit>> {
  if (isPosConfigured()) {
    await posRequest(`${unitUrl(kind)}/${id}`, { method: 'DELETE' });
    return getCatalogUnits(kind);
  }
  const items = unitRecords(kind);
  const index = items.findIndex((item) => item.id === id);
  if (index !== -1) items.splice(index, 1);
  saveLocalRecords(`nt_dashboard_catalog_${kind}_units`, items);
  return getCatalogUnits(kind);
}

export async function getCatalogAttributes(): Promise<CatalogResponse<CatalogAttribute>> {
  if (isPosConfigured()) {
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
  return {
    success: true,
    items: attributeRecords().map((item) => ({
      ...item,
      elements: item.elements.map((element) => ({ ...element }))
    }))
  };
}

export async function saveCatalogAttribute(
  values: CatalogAttributeInput,
  id?: number
): Promise<CatalogResponse<CatalogAttribute>> {
  if (isPosConfigured()) {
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
  const items = attributeRecords();
  const record = {
    ...values,
    elements: values.elements.map((element) => ({ ...element }))
  };
  if (id) {
    const index = items.findIndex((item) => item.id === id);
    if (index !== -1) items[index] = { ...record, id };
  } else {
    items.unshift({ ...record, id: nextId(items) });
  }
  saveLocalRecords('nt_dashboard_catalog_attributes', items);
  return getCatalogAttributes();
}

export async function deleteCatalogAttribute(
  id: number
): Promise<CatalogResponse<CatalogAttribute>> {
  if (isPosConfigured()) {
    await posRequest(`api/v100/admin/attributes/${id}`, { method: 'DELETE' });
    return getCatalogAttributes();
  }
  const items = attributeRecords();
  const index = items.findIndex((item) => item.id === id);
  if (index !== -1) items.splice(index, 1);
  saveLocalRecords('nt_dashboard_catalog_attributes', items);
  return getCatalogAttributes();
}
