import { posRequest } from './posClient';
import { posCollection } from './posCollection';
import { lastPage, record, rows, type PosRecord } from './posPayload';

export interface BusinessModuleSource {
  path: string;
  columns: readonly string[];
  secondaryColumns?: readonly string[];
  key?: string;
  nested?: string;
  pageKey?: string;
  editableFields?: readonly string[];
  dependency?: string;
  filters?: readonly ('from_date' | 'to_date' | 'warehouse')[];
}

export interface BusinessModuleMetric {
  label: string;
  value: unknown;
}

export interface BusinessModuleQuery {
  page: number;
  perPage: number;
  secondaryPage: number;
  secondaryPerPage: number;
  refresh?: number;
  filters?: Record<string, string | number | boolean | undefined>;
}

export interface BusinessModuleResult {
  source: BusinessModuleSource;
  items: PosRecord[];
  metrics: BusinessModuleMetric[];
  secondaryItems: PosRecord[];
  pages: number;
  secondaryPages: number;
}

const sources: Record<string, BusinessModuleSource> = {
  '/dashboard/accounting/cash-report': {
    path: 'cashbox/report/data',
    key: 'transactions',
    filters: ['from_date', 'to_date'],
    columns: [
      'date',
      'type',
      'reference',
      'party',
      'payment_types',
      'cash_inflow',
      'non_cash_inflow',
      'non_cash_receivable_collections',
      'recognized_revenue',
      'cogs',
      'gross_profit',
      'net_profit',
      'receivable_increase',
      'context'
    ]
  },
  '/dashboard/accounting/all-sales': {
    path: 'cashbox/all-sales',
    columns: ['date', 'reference', 'invoice_id', 'sale_type', 'sale_mode', 'total', 'payment_types']
  },
  '/dashboard/accounting/receivables': {
    path: 'cashbox/receivables',
    key: 'invoice_receivables',
    nested: 'data',
    columns: [
      'reference',
      'invoice_id',
      'customer_name',
      'warehouse_name',
      'date',
      'total',
      'total_paid',
      'due_amount',
      'status'
    ],
    secondaryColumns: [
      'customer_name',
      'customer_id',
      'invoice_count',
      'total',
      'total_paid',
      'due_amount'
    ]
  },
  '/dashboard/accounting/payables': {
    path: 'cashbox/payables',
    pageKey: 'cards',
    columns: ['id', 'type', 'customer_name', 'email', 'barcode', 'balance', 'status'],
    secondaryColumns: [
      'date',
      'liability_type',
      'direction',
      'reference',
      'customer_name',
      'amount',
      'balance_after',
      'note'
    ]
  },
  '/dashboard/accounting/add-expense': {
    path: 'expenses',
    columns: ['id', 'title', 'date', 'category', 'notes', 'total', 'expenseBy']
  },
  '/dashboard/accounting/order-sales': {
    path: 'ordered-sale-drafts',
    key: 'data',
    columns: [
      'id',
      'version',
      'updated_at',
      'customer_name',
      'warehouse_name',
      'total',
      'planned_payment'
    ]
  },
  '/dashboard/accounting/cash-transactions': {
    path: 'cash-operations',
    columns: ['id', 'operation_date', 'direction', 'payment_type', 'amount', 'warehouse_id']
  },
  '/dashboard/accounting/expense-categories': {
    path: 'expenses-categories',
    columns: ['id', 'name', 'description', 'status'],
    editableFields: ['name', 'desc', 'status']
  },
  '/dashboard/accounting/expenses': {
    path: 'expenses',
    columns: ['id', 'title', 'date', 'category', 'notes', 'total', 'expenseBy']
  },
  '/dashboard/settings/countries': {
    path: 'countries',
    columns: ['id', 'name', 'shortname', 'phonecode'],
    editableFields: ['name', 'shortname', 'phonecode']
  },
  '/dashboard/settings/cities': {
    path: 'cities',
    columns: ['id', 'name', 'state_id', 'state', 'country_id', 'country'],
    editableFields: ['name', 'state_id'],
    dependency: 'states'
  },
  '/dashboard/settings/economic-zones': {
    path: 'states',
    columns: ['id', 'name', 'country_id'],
    editableFields: ['name', 'country_id'],
    dependency: 'countries'
  },
  '/dashboard/reports/expired-products': {
    path: 'expired-products-report',
    columns: ['id', 'product', 'warehouse', 'batch', 'expiry_date', 'quantity'],
    dependency: 'warehouses',
    filters: ['from_date', 'to_date', 'warehouse']
  },
  '/dashboard/settings/production-integration-logs': {
    path: 'production-dashboard/logs',
    key: 'data',
    nested: 'items',
    columns: ['id', 'direction', 'scope', 'status', 'status_code', 'occurred_at']
  }
};

export function getBusinessModuleSource(route: string): BusinessModuleSource | undefined {
  return sources[route];
}

function metrics(value: unknown): BusinessModuleMetric[] {
  const container = record(value);
  const cards = rows(container.summary_cards);
  if (cards.length > 0) {
    return cards
      .map((card) => ({
        label: String(card.label ?? card.name ?? ''),
        value: card.value ?? card.total
      }))
      .filter((card) => card.label !== '');
  }
  const summary = record(container.summary);
  const result = Object.entries(summary)
    .filter(([, metric]) => typeof metric !== 'object')
    .map(([label, value]) => ({ label, value }));
  if (container.total_receivables !== undefined) {
    result.unshift({ label: 'total_receivables', value: container.total_receivables });
  }
  return result;
}

function secondaryRows(path: string, value: unknown): PosRecord[] {
  const container = record(value);
  if (path === 'cashbox/receivables') return rows(container.customer_receivables);
  if (path === 'cashbox/payables') return rows(container.transactions);
  return [];
}

export async function loadBusinessModule(
  route: string,
  query: BusinessModuleQuery
): Promise<BusinessModuleResult> {
  const source = getBusinessModuleSource(route);
  if (!source) throw new Error(`Dashboard API source is not registered: ${route}`);
  const parameters: Record<string, string | number | boolean | undefined> =
    source.path === 'cashbox/payables'
      ? {
          cards_page: query.page,
          cards_per_page: query.perPage,
          backorder_per_page: query.perPage,
          ledger_page: query.secondaryPage,
          ledger_per_page: query.secondaryPerPage,
          refresh: query.refresh,
          ...query.filters
        }
      : {
          page: query.page,
          per_page: query.perPage,
          refresh: query.refresh,
          ...query.filters
        };
  const payload = await posRequest<unknown>(`api/v100/admin/${source.path}`, {
    query: parameters,
    preserveEnvelope: true
  });
  const outer = record(payload);
  const body =
    typeof outer.status === 'boolean' || typeof outer.success === 'boolean' ? outer.data : payload;
  const parent = source.key ? record(body)[source.key] : body;
  const result = source.nested ? record(parent)[source.nested] : parent;
  const groupedPage = source.pageKey
    ? record(record(record(body).pages)[source.pageKey]).last_page
    : undefined;
  const ledgerPages = record(record(record(body).pages).ledger).last_page;
  const hasMore = outer.has_more ?? record(body).has_more;
  const resolvedPages =
    typeof hasMore === 'boolean'
      ? query.page + (hasMore ? 1 : 0)
      : Number(groupedPage ?? lastPage(source.key ? parent : body));
  const resolvedSecondaryPages = Number(ledgerPages);
  return {
    source,
    items: rows(result),
    metrics: metrics(body),
    secondaryItems: secondaryRows(source.path, body),
    pages: Math.max(1, Number.isFinite(resolvedPages) ? resolvedPages : 1),
    secondaryPages: Math.max(
      1,
      Number.isFinite(resolvedSecondaryPages) ? resolvedSecondaryPages : 1
    )
  };
}

export function loadBusinessModuleOptions(route: string): Promise<PosRecord[]> {
  const dependency = getBusinessModuleSource(route)?.dependency;
  return dependency ? posCollection(`api/v100/admin/${dependency}`) : Promise.resolve([]);
}

export function saveBusinessModuleResource(
  route: string,
  values: Record<string, unknown>,
  id?: string | number
): Promise<unknown> {
  const source = getBusinessModuleSource(route);
  if (!source?.editableFields) throw new Error(`Dashboard resource is read-only: ${route}`);
  const body = Object.fromEntries(source.editableFields.map((field) => [field, values[field]]));
  return posRequest(`api/v100/admin/${source.path}${id ? `/${id}` : ''}`, {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(body)
  });
}

export function deleteBusinessModuleResource(route: string, id: string | number): Promise<unknown> {
  const source = getBusinessModuleSource(route);
  if (!source?.editableFields) throw new Error(`Dashboard resource is read-only: ${route}`);
  return posRequest(`api/v100/admin/${source.path}/${id}`, { method: 'DELETE' });
}
