export type PermissionDecision = 'inherit' | 'allow' | 'deny';

export interface PermissionBranch {
  id: number;
  name: string;
  code: string;
}

export interface PermissionCapabilities {
  adminPermissions: boolean;
  employeePermissions: boolean;
  audit: boolean;
}

export interface PermissionContext {
  branches: PermissionBranch[];
  capabilities: PermissionCapabilities;
  selectedBranchId: number | null;
}

export interface BranchPermissionModule {
  id: number;
  key: string;
  name: string;
  systemActive: boolean;
  active: boolean;
  expiresAt: string | null;
  status?: string;
  allowedActions?: number;
  totalActions?: number;
  hasAccess?: boolean;
}

export interface PermissionItem {
  id: number;
  actionId?: number;
  label: string;
  decision: PermissionDecision;
  decisionRecorded?: boolean;
  allowed: boolean;
  selectable: boolean;
  maximumOpen?: boolean;
  inheritedOpen?: boolean;
  reason?: string | null;
  preview?: string | null;
  dependencies: PermissionDependency[];
}

export interface PermissionDependency {
  type: 'actions' | 'options';
  id: number;
  label: string;
  moduleId: number;
  moduleKey: string;
  moduleName: string;
  kind: 'parent' | 'prerequisite' | 'destination';
  scope?: 'branch' | 'admin' | 'target';
  automatic: boolean;
  satisfied: boolean;
  alternative?: Pick<PermissionDependency, 'type' | 'id' | 'label' | 'satisfied'>;
}

export interface PermissionItems {
  actions: PermissionItem[];
  options: PermissionItem[];
}

export interface AdminPermissionDetail {
  storeId: number;
  module: { id: number; key: string; name: string };
  active: boolean;
  systemActive: boolean;
  expiresAt: string | null;
  mode: string;
  revision: number;
  items: PermissionItems;
}

export interface PermissionTarget {
  id: number;
  name: string;
  status: number | null;
  roles: string[];
}

export interface EmployeePermissionOverview {
  storeId: number;
  kind: 'role' | 'user';
  targetId: number | null;
  targetScope: 'branch' | 'admin';
  mode: string;
  installed: boolean;
  revision: number;
  targets: PermissionTarget[];
  modules: BranchPermissionModule[];
}

export interface EmployeePermissionDetail {
  storeId: number;
  kind: 'role' | 'user';
  targetId: number;
  targetScope: 'branch' | 'admin';
  module: { id: number; key: string; name: string };
  mode: string;
  installed: boolean;
  revision: number;
  items: PermissionItems;
}

export interface PermissionRolloutModule {
  id: number;
  key: string;
  name: string;
  count: number;
}

export interface PermissionRolloutStatus {
  storeId: number;
  mode: string;
  revision: number;
  canActivate: boolean;
  proposalHash: string | null;
  unresolvedCount: number;
  unresolvedModules: PermissionRolloutModule[];
  legacyPersonalAllows: number;
  blockers: string[];
}

export interface PermissionAuditRow {
  id: number;
  action: string;
  status: string;
  summary: string;
  actor: string;
  targetType: string;
  targetId: number | null;
  createdAt: string | null;
}

export interface PermissionAuditPage {
  rows: PermissionAuditRow[];
  page: number;
  lastPage: number;
  total: number;
}
