interface RoleOption {
  value: string;
  label: string;
}

export function getRoleOptions(roles: string[]): RoleOption[] {
  return [...new Set(roles.map((role) => role.trim()).filter(Boolean))]
    .toSorted((first, second) => first.localeCompare(second))
    .map((role) => ({ value: role, label: role }));
}

export function getRoleLabel(role: string): string {
  return role.trim();
}
