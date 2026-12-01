import { posRequest } from '@services/api/pos/posClient';
import { record, rows, text, type PosRecord } from '@services/api/pos/posPayload';

export interface SettingsOption {
  id: number;
  name: string;
  status: 'active' | 'inactive';
  sortOrder: number;
}

export interface SystemSettingsResponse {
  settings: PosRecord;
  visibleSections: string[] | null;
  snapshot: string;
  roles: SettingsRole[];
  socialNetworks: SettingsOption[];
  partnerStores: SettingsOption[];
}

export interface SettingsRole {
  id: number;
  name: string;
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
  const payload = record(await posRequest<unknown>('api/v100/admin/system-settings'));
  return {
    settings: record(payload.settings),
    visibleSections: Array.isArray(payload.visible_sections)
      ? payload.visible_sections.map(String)
      : null,
    snapshot: text(payload.settings_snapshot),
    roles: roles(payload.roles),
    socialNetworks: rows(payload.customer_acquisition_social_networks).map(option),
    partnerStores: rows(payload.customer_acquisition_partner_stores).map(option)
  };
}

export async function updateSystemSettings(values: PosRecord, snapshot?: string): Promise<void> {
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
