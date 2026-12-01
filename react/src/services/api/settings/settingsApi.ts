import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { record, rows, text, type PosRecord } from '@services/api/pos/posPayload';

export interface SettingsOption {
  id: number;
  name: string;
  status: 'active' | 'inactive';
  sortOrder: number;
}

export interface SystemSettingsResponse {
  settings: PosRecord;
  visibleSections: string[];
  snapshot: string;
  roles: SettingsRole[];
  socialNetworks: SettingsOption[];
  partnerStores: SettingsOption[];
}

export interface SettingsRole {
  id: number;
  name: string;
}

const localSettingsKey = 'nt_dashboard_system_settings';

interface LocalSettingsState {
  settings: PosRecord;
  socialNetworks: SettingsOption[];
  partnerStores: SettingsOption[];
}

function localState(): LocalSettingsState {
  if (typeof window === 'undefined') {
    return { settings: {}, socialNetworks: [], partnerStores: [] };
  }
  try {
    const value = JSON.parse(
      localStorage.getItem(localSettingsKey) ?? '{}'
    ) as Partial<LocalSettingsState>;
    return {
      settings: record(value.settings),
      socialNetworks: Array.isArray(value.socialNetworks) ? value.socialNetworks : [],
      partnerStores: Array.isArray(value.partnerStores) ? value.partnerStores : []
    };
  } catch {
    return { settings: {}, socialNetworks: [], partnerStores: [] };
  }
}

function roles(value: unknown): SettingsRole[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  return Object.entries(value)
    .map(([roleId, name]) => ({ id: Number(roleId), name: text(name) }))
    .filter((role) => Number.isInteger(role.id) && role.id > 0 && role.name.length > 0);
}

function option(value: PosRecord): SettingsOption {
  return {
    id: Number(value.id),
    name: text(value.name),
    status: value.status === 'inactive' ? 'inactive' : 'active',
    sortOrder: Number(value.sort_order) || 0
  };
}

export async function getSystemSettings(): Promise<SystemSettingsResponse> {
  if (!isPosConfigured()) {
    const local = localState();
    return {
      settings: local.settings,
      visibleSections: [],
      snapshot: '',
      roles: [],
      socialNetworks: local.socialNetworks,
      partnerStores: local.partnerStores
    };
  }
  const payload = record(await posRequest<unknown>('api/v100/admin/system-settings'));
  return {
    settings: record(payload.settings),
    visibleSections: Array.isArray(payload.visible_sections)
      ? payload.visible_sections.map(String)
      : [],
    snapshot: text(payload.settings_snapshot),
    roles: roles(payload.roles),
    socialNetworks: rows(payload.customer_acquisition_social_networks).map(option),
    partnerStores: rows(payload.customer_acquisition_partner_stores).map(option)
  };
}

function mergeSettings(current: PosRecord, update: PosRecord): PosRecord {
  const merged = { ...current };
  for (const [key, value] of Object.entries(update)) {
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      merged[key] &&
      typeof merged[key] === 'object' &&
      !Array.isArray(merged[key])
    ) {
      merged[key] = { ...record(merged[key]), ...record(value) };
    } else {
      merged[key] = value;
    }
  }
  return merged;
}

function localOptions(value: unknown, existing: SettingsOption[]): SettingsOption[] {
  const payload = record(value);
  const updates = record(payload.existing);
  const updated = existing.map((item) => {
    const row = record(updates[String(item.id)]);
    return Object.keys(row).length > 0
      ? {
          ...item,
          name: text(row.name, item.name),
          status: row.status === 'inactive' ? ('inactive' as const) : ('active' as const),
          sortOrder: Number(row.sort_order) || 0
        }
      : item;
  });
  const nextId = Math.max(0, ...updated.map((item) => item.id)) + 1;
  const additions = rows(payload.new).map((row, index) => ({
    id: nextId + index,
    name: text(row.name),
    status: row.status === 'inactive' ? ('inactive' as const) : ('active' as const),
    sortOrder: Number(row.sort_order) || updated.length + index
  }));
  return [...updated, ...additions].filter((item) => item.name.length > 0);
}

export async function updateSystemSettings(values: PosRecord, snapshot?: string): Promise<void> {
  if (!isPosConfigured()) {
    const current = localState();
    const next: LocalSettingsState = {
      settings: mergeSettings(current.settings, values),
      socialNetworks: localOptions(
        values.customer_acquisition_social_networks,
        current.socialNetworks
      ),
      partnerStores: localOptions(values.customer_acquisition_partner_stores, current.partnerStores)
    };
    next.settings = { ...next.settings };
    delete next.settings.customer_acquisition_social_networks;
    delete next.settings.customer_acquisition_partner_stores;
    localStorage.setItem(localSettingsKey, JSON.stringify(next));
    return;
  }
  if (containsFile(values)) {
    const body = new FormData();
    body.set('_method', 'PUT');
    appendFormData(body, values);
    if (snapshot) body.set('_settings_snapshot', snapshot);
    await posRequest('api/v100/admin/system-settings', { method: 'POST', body });
    return;
  }
  await posRequest('api/v100/admin/system-settings', {
    method: 'PUT',
    body: JSON.stringify({
      ...values,
      ...(snapshot ? { _settings_snapshot: snapshot } : {})
    })
  });
}

function containsFile(value: unknown): boolean {
  if (typeof File !== 'undefined' && value instanceof File) return true;
  if (Array.isArray(value)) return value.some(containsFile);
  return value !== null && typeof value === 'object' && Object.values(value).some(containsFile);
}

function appendFormData(form: FormData, value: unknown, prefix = ''): void {
  if (typeof File !== 'undefined' && value instanceof File) {
    form.append(prefix, value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => appendFormData(form, item, `${prefix}[]`));
    return;
  }
  if (value !== null && typeof value === 'object') {
    Object.entries(value).forEach(([key, item]) =>
      appendFormData(form, item, prefix ? `${prefix}[${key}]` : key)
    );
    return;
  }
  form.append(prefix, value === null || value === undefined ? '' : String(value));
}
