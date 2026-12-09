import { apiGet, apiPost, apiPut } from '@services/api/core/apiClient';
import type { ListPageRequest } from '@shared/lib/listPageRequest';

const path = 'api/v100/admin/permission-packages';
export type PackageStatus = 'active' | 'inactive';

export interface PackageMetadata {
  key: string;
  name: string;
  description: string | null;
  status: PackageStatus;
  sort_order: number;
}

export interface PermissionPackage extends PackageMetadata {
  id: number;
  assignments_count?: number;
}

type Page<T> = { data: T[]; meta: { total: number; last_page: number } };

export interface PackageAudit {
  missing_permissions?: string[];
  unknown_permissions?: string[];
  legacy_permission_rows?: string[];
  duplicate_permissions?: string[];
  missing_fields?: string[];
  unknown_fields?: string[];
}

export interface PackageSafety {
  enabled: boolean;
  active_assignments_count?: number;
  blockers?: string[];
  warnings?: string[];
}

export interface PackageDetails {
  data: PermissionPackage;
  audit: PackageAudit;
  activation_safety: PackageSafety;
}

export interface PackageFieldLimit {
  field_key: string;
  module_key: string;
  display_name: string;
  can_view: boolean;
  can_update: boolean;
  is_sensitive?: boolean;
}

export interface PackageMatrixModule {
  key: string;
  display_name: string;
  actions: Array<{ name: string; display_name: string; is_high_risk?: boolean }>;
  fields: PackageFieldLimit[];
  field_groups?: Array<{ display_name: string; fields: PackageFieldLimit[] }>;
}

export interface PackageMatrixSelection {
  permissions: Record<string, boolean>;
  fields: Record<string, Record<string, { view: boolean; update: boolean }>>;
}

export interface PackageMatrix {
  revision: string;
  matrix: Record<string, PackageMatrixModule>;
  selection: PackageMatrixSelection;
  audit: PackageAudit;
  activation_safety: PackageSafety;
}

export interface PackageAssignment {
  id: number;
  status: PackageStatus;
  assignable_id: number | null;
  assignee_name?: string | null;
  changed_by_name?: string | null;
  starts_at: string | null;
  expires_at: string | null;
}

export interface PackageAssignmentInput {
  assignment_scope: 'user' | 'global';
  user_id: number | null;
  status: PackageStatus;
  starts_at: string | null;
  expires_at: string | null;
}

function pageQuery({ page, perPage, query }: ListPageRequest) {
  return { ...query, page, per_page: perPage };
}

export function getPackageList(options: ListPageRequest) {
  return apiGet<Page<PermissionPackage>>(path, {
    signal: options.signal,
    query: pageQuery(options),
    preserveEnvelope: true
  });
}

export function getPackageDetails(id: number, signal: AbortSignal) {
  return apiGet<PackageDetails>(`${path}/${id}`, { signal, preserveEnvelope: true });
}

export function savePackage(input: PackageMetadata, id?: number) {
  return id ? apiPut(`${path}/${id}`, input) : apiPost(path, input);
}

export function getPackageMatrix(id: number, signal: AbortSignal) {
  return apiGet<PackageMatrix>(`${path}/${id}/matrix`, { signal });
}

export function savePackageMatrix(id: number, revision: string, selection: PackageMatrixSelection) {
  return apiPut<{ revision: string }>(`${path}/${id}/matrix`, { revision, ...selection });
}

export function getPackageAssignments(id: number, options: ListPageRequest) {
  return apiGet<Page<PackageAssignment> & { activation_safety: PackageSafety }>(
    `${path}/${id}/assignments`,
    { signal: options.signal, query: pageQuery(options), preserveEnvelope: true }
  );
}

export function getPackageAssigneeOptions(q: string, page: number, signal: AbortSignal) {
  return apiGet<Page<{ id: number; name: string; email: string }>>(`${path}/assignment-users`, {
    query: { q, page, per_page: 20 },
    signal,
    preserveEnvelope: true
  });
}

export function savePackageAssignment(
  packageId: number,
  input: PackageAssignmentInput,
  id?: number
) {
  const base = `${path}/${packageId}/assignments`;
  return id ? apiPut(`${base}/${id}`, input) : apiPost(base, input);
}

export function deactivatePackageAssignment(packageId: number, id: number) {
  return apiPut(`${path}/${packageId}/assignments/${id}/deactivate`);
}
