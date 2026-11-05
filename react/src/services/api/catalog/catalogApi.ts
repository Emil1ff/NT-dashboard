import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  CatalogAttribute,
  CatalogAttributeInput,
  CatalogResponse,
  CatalogUnit,
  CatalogUnitInput,
  CatalogUnitKind
} from './catalogTypes';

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
  return { success: true, items: unitRecords(kind).map((item) => ({ ...item })) };
}

export async function saveCatalogUnit(
  kind: CatalogUnitKind,
  values: CatalogUnitInput,
  id?: number
): Promise<CatalogResponse<CatalogUnit>> {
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
  const items = unitRecords(kind);
  const index = items.findIndex((item) => item.id === id);
  if (index !== -1) items.splice(index, 1);
  saveLocalRecords(`nt_dashboard_catalog_${kind}_units`, items);
  return getCatalogUnits(kind);
}

export async function getCatalogAttributes(): Promise<CatalogResponse<CatalogAttribute>> {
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
  const items = attributeRecords();
  const index = items.findIndex((item) => item.id === id);
  if (index !== -1) items.splice(index, 1);
  saveLocalRecords('nt_dashboard_catalog_attributes', items);
  return getCatalogAttributes();
}
