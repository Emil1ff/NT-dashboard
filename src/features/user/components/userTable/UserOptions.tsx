import type { TranslationKey } from '@core/i18n/i18n';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

interface RoleOptionDefinition {
  value: string;
  labelKey: TranslationKey;
}

interface RoleOption {
  value: string;
  label: string;
}

const roleOptionDefinitions: RoleOptionDefinition[] = [
  { value: 'Admin', labelKey: 'user.role.admin' },
  { value: 'Anbar Useri', labelKey: 'user.role.warehouseUser' },
  { value: 'Manager', labelKey: 'user.role.manager' },
  { value: 'Satıcı', labelKey: 'user.role.salesperson' },
  { value: 'Super Admin', labelKey: 'user.role.superAdmin' }
];

export function getRoleOptions(t: Translate): RoleOption[] {
  return roleOptionDefinitions.map(({ value, labelKey }) => ({ value, label: t(labelKey) }));
}

export function getRoleLabel(role: string, t: Translate): string {
  const option = roleOptionDefinitions.find(({ value }) => value === role);
  return option ? t(option.labelKey) : role;
}
