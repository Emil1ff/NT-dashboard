import type { ListPageRequest } from '@shared/lib/listPageRequest';
import { apiGet, apiPut } from '@services/api/core/apiClient';
import { id, number, record, rows, text, type PosRecord } from '@services/api/pos/posPayload';
import type {
  AdminPermissionDetail,
  BranchPermissionModule,
  EmployeePermissionDetail,
  EmployeePermissionOverview,
  PermissionAuditPage,
  PermissionContext,
  PermissionDecision,
  PermissionDependency,
  PermissionItem,
  PermissionItems,
  PermissionRolloutStatus,
  PermissionTarget
} from './branchPermissionTypes';

const root = 'api/v100/admin';

const moduleNameFallbacks: Record<string, string> = {
  dashboard: 'Panel',
  users: 'İstifadəçilər',
  roles: 'Rollar',
  stores: 'Filiallar',
  sale_representatives: 'Satış nümayəndələri',
  warehouses: 'Anbarlar',
  warehouse_transfers: 'Anbar transferləri',
  products: 'Məhsullar',
  unusable_products: 'Yararsız məhsullar',
  low_stock_products: 'Stoku azalan məhsullar',
  product_categories: 'Məhsul kateqoriyaları',
  brands: 'Brendlər',
  manufacturers: 'İstehsalçılar',
  weight_units: 'Çəki vahidləri',
  measurement_units: 'Ölçü vahidləri',
  attributes: 'Atributlar',
  sales_returns: 'Satış qaytarmaları',
  sales_return_requests: 'Qaytarma sorğuları',
  purchases: 'Alışlar',
  purchase_orders: 'Alış sifarişləri',
  purchase_receives: 'Alış qəbulları',
  purchase_returns: 'Alış qaytarmaları',
  coupons: 'Kuponlar',
  customer_cards: 'Müştəri kartları',
  gift_cards: 'Hədiyyə kartları',
  production_orders: 'İstehsal sifarişləri',
  production_batches: 'İstehsal partiyaları',
  production_stock_receipts: 'İstehsal stok qəbulları',
  production_devices: 'İstehsal cihazları',
  production_trace: 'İstehsal izlənməsi və paketlər',
  invoices: 'Satış fakturaları',
  invoice_backorders: 'Sifarişli satışlar',
  cashbox_all_sales: 'Bütün satışlar',
  cashbox_receivables: 'Alacaqlar',
  cashbox_payables: 'Öhdəliklər',
  cashbox_reports: 'Kassa hesabatı',
  cash_operations: 'Kassa əməliyyatları',
  cashier_shifts: 'Kassir növbələri',
  expense_categories: 'Xərc kateqoriyaları',
  expenses: 'Xərclər',
  expense_create: 'Xərc əlavə et',
  customers: 'Müştərilər',
  suppliers: 'Təchizatçılar',
  expense_reports: 'Xərclər hesabatı',
  sales_reports: 'Satış hesabatı',
  expired_products_report: 'Müddəti bitmiş məhsullar hesabatı',
  purchases_report: 'Alışlar hesabatı',
  unusable_products_report: 'Yararsız məhsullar hesabatı',
  payments_report: 'Müştərilərdən alınan ödənişlər hesabatı',
  warehouse_stock_report: 'Anbar stok hesabatı',
  warehouse_price_report: 'Anbar satış qiyməti hesabatı',
  loss_profit_report: 'Mənfəət və zərər hesabatı',
  combined_report: 'POS və istehsal üzrə birgə hesabat',
  production_summary_report: 'İstehsalın ümumi hesabatı',
  production_stock_report: 'İstehsal stok hesabatı',
  production_cost_report: 'İstehsal maya dəyəri hesabatı',
  production_devices_report: 'İstehsal cihazları hesabatı',
  production_defective_loss_report: 'İstehsal qüsurları və itkiləri hesabatı',
  settings: 'Tənzimləmələr',
  production_integration_logs: 'İstehsal inteqrasiyası tarixçəsi',
  countries: 'Ölkələr',
  states: 'Bölgələr / ştatlar',
  cities: 'Şəhərlər'
};

function moduleName(item: PosRecord): string {
  const key = text(item.key).trim();
  const suppliedName = [item.display_name, item.label, item.name]
    .map((value) => text(value).trim())
    .find((value) => value !== '' && value.toLocaleLowerCase() !== key.toLocaleLowerCase());

  if (suppliedName) return suppliedName;
  if (moduleNameFallbacks[key]) return moduleNameFallbacks[key];

  return key
    .replace(/[._-]+/g, ' ')
    .replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase())
    .trim();
}

function boolean(value: unknown): boolean {
  return value === true || value === 1 || value === '1';
}

function decision(value: unknown): PermissionDecision {
  return value === 'allow' || value === 'deny' ? value : 'inherit';
}

function permissionItem(item: PosRecord, option: boolean): PermissionItem {
  return {
    id: id(item.id),
    actionId: option ? id(item.action_id) : undefined,
    label: text(item.label),
    decision: decision(item.decision ?? item.choice),
    decisionRecorded: item.decision_recorded === undefined ? undefined : boolean(item.decision_recorded),
    allowed: boolean(item.allowed),
    selectable:
      item.selectable === undefined ? boolean(item.maximum_open ?? true) : boolean(item.selectable),
    maximumOpen: item.maximum_open === undefined ? undefined : boolean(item.maximum_open),
    inheritedOpen: item.inherited_open === undefined ? undefined : boolean(item.inherited_open),
    reason: item.reason === null || item.reason === undefined ? null : text(item.reason),
    preview: item.preview === null || item.preview === undefined ? null : text(item.preview),
    dependencies: rows(item.dependencies).map((dependency): PermissionDependency => ({
      type: text(dependency.type) === 'options' ? 'options' : 'actions',
      id: id(dependency.id),
      label: text(dependency.label),
      moduleId: id(dependency.module_id),
      moduleKey: text(dependency.module_key),
      moduleName: text(dependency.module_name),
      kind:
        text(dependency.kind) === 'parent'
          ? 'parent'
          : text(dependency.kind) === 'destination'
            ? 'destination'
            : 'prerequisite',
      automatic: boolean(dependency.automatic),
      scope: dependency.scope === 'branch' || dependency.scope === 'admin' ? dependency.scope : undefined,
      satisfied: boolean(dependency.satisfied),
      alternative: dependency.alternative
        ? {
            type: 'actions',
            id: id(record(dependency.alternative).id),
            label: text(record(dependency.alternative).label),
            satisfied: boolean(record(dependency.alternative).satisfied)
          }
        : undefined
    }))
  };
}

function permissionItems(value: unknown): PermissionItems {
  const container = record(value);
  return {
    actions: Object.values(record(container.actions)).map((item) =>
      permissionItem(record(item), false)
    ),
    options: Object.values(record(container.options)).map((item) =>
      permissionItem(record(item), true)
    )
  };
}

function moduleRecord(item: PosRecord): BranchPermissionModule {
  return {
    id: id(item.id),
    key: text(item.key),
    name: moduleName(item),
    systemActive: item.system_active === undefined ? true : boolean(item.system_active),
    active:
      item.is_active === undefined
        ? text(item.status).toLocaleLowerCase() === 'aktiv'
        : boolean(item.is_active),
    expiresAt: item.expires_at ? text(item.expires_at) : null,
    status: item.status === undefined ? undefined : text(item.status),
    allowedActions: item.allowed_actions === undefined ? undefined : number(item.allowed_actions),
    totalActions:
      item.total_actions === undefined
        ? item.action_count === undefined
          ? undefined
          : number(item.action_count)
        : number(item.total_actions),
    hasAccess: item.has_access === undefined ? undefined : boolean(item.has_access)
  };
}

export async function getPermissionContext(): Promise<PermissionContext> {
  const payload = record(await apiGet<unknown>(`${root}/permission-management/context`));
  const capabilities = record(payload.capabilities);
  return {
    branches: rows(payload.branches).map((branch) => ({
      id: id(branch.id),
      name: text(branch.name),
      code: text(branch.code)
    })),
    capabilities: {
      adminPermissions: boolean(capabilities.admin_permissions),
      employeePermissions: boolean(capabilities.employee_permissions),
      audit: boolean(capabilities.audit)
    },
    selectedBranchId: id(payload.selected_branch_id) || null
  };
}

export async function getBranchPermissionModules(
  branchId: number
): Promise<{ modules: BranchPermissionModule[]; revision: number }> {
  const payload = record(
    await apiGet<unknown>(`${root}/branches/${branchId}/modules`, { preserveEnvelope: true })
  );
  return { modules: rows(payload.data).map(moduleRecord), revision: number(payload.revision) };
}

export async function updateBranchPermissionModule(
  branchId: number,
  moduleId: number,
  body: { active: boolean; revision: number; reason?: string; expiresAt?: string | null }
): Promise<number> {
  const payload = record(
    await apiPut<unknown>(`${root}/branches/${branchId}/modules/${moduleId}`, {
      is_active: body.active,
      revision: body.revision,
      reason: body.reason,
      expires_at: body.expiresAt
    })
  );
  return number(payload.revision, body.revision);
}

export async function getAdminPermissionDetail(
  branchId: number,
  moduleId: number
): Promise<AdminPermissionDetail> {
  const payload = record(
    await apiGet<unknown>(`${root}/branches/${branchId}/admin-permissions/${moduleId}`)
  );
  const module = record(payload.module);
  return {
    storeId: id(payload.store_id),
    module: { id: id(module.id), key: text(module.key), name: moduleName(module) },
    active: boolean(payload.is_active),
    systemActive: payload.system_active === undefined || boolean(payload.system_active),
    expiresAt: payload.expires_at ? text(payload.expires_at).slice(0, 10) : null,
    mode: text(payload.mode),
    revision: number(payload.revision),
    items: permissionItems(payload.items)
  };
}

export async function updateAdminPermissionDetail(
  branchId: number,
  moduleId: number,
  body: {
    active: boolean;
    revision: number;
    changes: Partial<PermissionChanges>;
    reason?: string;
    expiresAt?: string | null;
  }
): Promise<number> {
  const payload = record(
    await apiPut<unknown>(`${root}/branches/${branchId}/admin-permissions/${moduleId}`, {
      is_active: body.active,
      revision: body.revision,
      changes: body.changes,
      reason: body.reason,
      expires_at: body.expiresAt
    })
  );
  return number(payload.revision, body.revision);
}

function permissionRolloutStatus(value: unknown): PermissionRolloutStatus {
  const payload = record(value);
  return {
    storeId: id(payload.store_id),
    mode: text(payload.mode),
    revision: number(payload.revision),
    canActivate: boolean(payload.can_activate),
    proposalHash: payload.proposal_hash ? text(payload.proposal_hash) : null,
    unresolvedCount: number(payload.unresolved_count),
    unresolvedModules: rows(payload.unresolved_modules).map((module) => ({
      id: id(module.id),
      key: text(module.key),
      name: moduleName(module),
      count: number(module.count)
    })),
    legacyPersonalAllows: number(payload.legacy_personal_allows),
    blockers: Array.isArray(payload.blockers) ? payload.blockers.map((item) => text(item)) : []
  };
}

export async function getPermissionRollout(branchId: number): Promise<PermissionRolloutStatus> {
  return permissionRolloutStatus(
    await apiGet<unknown>(`${root}/branches/${branchId}/permission-rollout`)
  );
}

export async function activatePermissionRollout(
  branchId: number,
  status: Pick<PermissionRolloutStatus, 'proposalHash' | 'revision'>
): Promise<PermissionRolloutStatus> {
  return permissionRolloutStatus(
    await apiPut<unknown>(`${root}/branches/${branchId}/permission-rollout`, {
      proposal_hash: status.proposalHash,
      revision: status.revision,
      confirm: true
    })
  );
}

export async function getEmployeePermissionOverview(
  branchId: number,
  kind: 'role' | 'user',
  targetId?: number
): Promise<EmployeePermissionOverview> {
  const payload = record(
    await apiGet<unknown>(`${root}/branches/${branchId}/employee-permissions/${kind}`, {
      query: { target: targetId }
    })
  );
  return {
    storeId: id(payload.store_id),
    kind,
    targetId: id(payload.target_id) || null,
    targetScope: text(payload.target_scope) === 'branch' ? 'branch' : 'admin',
    mode: text(payload.mode),
    installed: boolean(payload.installed),
    revision: number(payload.revision),
    targets: rows(payload.targets).map((target): PermissionTarget => ({
      id: id(target.id),
      name:
        text(target.name).trim() || `${kind === 'role' ? 'Rol' : 'İstifadəçi'} #${id(target.id)}`,
      status: target.status === null || target.status === undefined ? null : number(target.status),
      roles: Array.isArray(target.roles) ? target.roles.map((role) => text(role)) : []
    })),
    modules: rows(payload.modules).map(moduleRecord)
  };
}

export async function getEmployeePermissionDetail(
  branchId: number,
  kind: 'role' | 'user',
  targetId: number,
  moduleId: number
): Promise<EmployeePermissionDetail> {
  const payload = record(
    await apiGet<unknown>(
      `${root}/branches/${branchId}/employee-permissions/${kind}/${targetId}/${moduleId}`
    )
  );
  const module = record(payload.module);
  return {
    storeId: id(payload.store_id),
    kind,
    targetId: id(payload.target_id),
    targetScope: text(payload.target_scope) === 'branch' ? 'branch' : 'admin',
    module: {
      id: id(module.id),
      key: text(module.key),
      name: moduleName(module)
    },
    mode: text(payload.mode),
    installed: boolean(payload.installed),
    revision: number(payload.revision),
    items: permissionItems(payload.items)
  };
}

export interface PermissionChanges {
  actions: Record<string, PermissionDecision>;
  options: Record<string, PermissionDecision>;
}

export async function updateEmployeePermissionDetail(
  branchId: number,
  kind: 'role' | 'user',
  targetId: number,
  moduleId: number,
  revision: number,
  changes: Partial<PermissionChanges>
): Promise<number> {
  const payload = record(
    await apiPut<unknown>(
      `${root}/branches/${branchId}/employee-permissions/${kind}/${targetId}/${moduleId}`,
      { revision, changes }
    )
  );
  return number(payload.revision, revision);
}

export async function getPermissionAudit(
  branchId: number,
  options: ListPageRequest = {}
): Promise<PermissionAuditPage> {
  const payload = record(
    await apiGet<unknown>(`${root}/branches/${branchId}/permission-audit`, {
      preserveEnvelope: true,
      query: { ...options.query, page: options.page, per_page: options.perPage },
      signal: options.signal
    })
  );
  const meta = record(payload.meta);
  return {
    rows: rows(payload.data).map((item) => ({
      id: id(item.id),
      action: text(item.action),
      status: text(item.status),
      summary: text(item.summary),
      actor: text(item.actor),
      targetType: text(item.target_type),
      targetId: id(item.target_id) || null,
      createdAt: item.created_at ? text(item.created_at) : null
    })),
    page: number(meta.current_page, 1),
    lastPage: number(meta.last_page, 1),
    total: number(meta.total)
  };
}
