import { navGroups } from '@core/config/navConfig';

type ModuleLike = {
  key: string;
};

export type PermissionModuleGroup<T extends ModuleLike> = {
  id: string;
  title: string;
  modules: T[];
};

// Permission modules use backend registry keys, while the sidebar uses routes.
// This bridge keeps every registry screen under the same entry users know from
// the sidebar. Group and child ordering are always read from navGroups.
const MODULE_KEYS_BY_ROUTE: Readonly<Record<string, readonly string[]>> = {
  '/dashboard/overview': ['dashboard'],

  '/dashboard/users': ['users', 'user_detail', 'user_create_edit'],
  '/dashboard/management/roles': ['roles', 'role_detail', 'role_create_edit'],
  '/dashboard/management/stores': ['stores', 'store_detail', 'store_create_edit'],
  '/dashboard/management/sales-representatives': [
    'sale_representatives',
    'sale_representative_detail',
    'sale_representative_create_edit',
    'sale_representative_bonus_payments'
  ],

  '/dashboard/customers': ['customers', 'customer_detail', 'customer_create_edit'],
  '/dashboard/suppliers': ['suppliers', 'supplier_detail', 'supplier_create_edit'],

  '/dashboard/warehouse/warehouses': [
    'warehouses',
    'warehouse_detail',
    'warehouse_create_edit',
    'warehouse_stock_history'
  ],
  '/dashboard/warehouse/transfers': ['warehouse_transfers'],

  '/dashboard/product': ['products', 'product_detail', 'product_create_edit', 'product_stocks'],
  '/dashboard/product/defective-products': [
    'unusable_products',
    'product_unusable_list',
    'product_unusable_detail'
  ],
  '/dashboard/product/low-stock-products': ['low_stock_products'],
  '/dashboard/product/categories': ['product_categories', 'product_category_create_edit'],
  '/dashboard/product/brands': ['brands', 'brand_create_edit'],
  '/dashboard/product/manufacturers': ['manufacturers', 'manufacturer_create_edit'],

  '/dashboard/catalog/weight-units': ['weight_units', 'weight_unit_create_edit'],
  '/dashboard/catalog/measurement-units': ['measurement_units', 'measurement_unit_create_edit'],
  '/dashboard/catalog/attributes': ['attributes', 'attribute_detail', 'attribute_create_edit'],

  '/dashboard/sales-returns/list': [
    'sales_returns',
    'sales_return_detail',
    'sales_return_create_edit',
    'sales_return_create_list'
  ],
  '/dashboard/sales-returns/requests': ['sales_return_requests', 'sales_return_request_detail'],

  '/dashboard/purchases/list': ['purchases', 'purchase_detail', 'purchase_create_edit'],
  '/dashboard/purchases/orders': ['purchase_orders'],
  '/dashboard/purchases/receipts': [
    'purchase_receives',
    'purchase_receive_detail',
    'purchase_receive_create'
  ],
  '/dashboard/purchases/returns': [
    'purchase_returns',
    'purchase_return_detail',
    'purchase_return_create'
  ],

  '/dashboard/marketing/coupons': ['coupons', 'coupon_create_edit'],
  '/dashboard/marketing/customer-cards': [
    'customer_cards',
    'customer_card_detail',
    'customer_card_create_edit'
  ],
  '/dashboard/marketing/gift-cards': ['gift_cards', 'gift_card_detail', 'gift_card_create_edit'],

  '/dashboard/production/orders': ['production_orders', 'production_integration'],
  '/dashboard/production/batches': ['production_batches'],
  '/dashboard/production/stock-receipts': ['production_stock_receipts'],
  '/dashboard/production/devices': ['production_devices'],
  '/dashboard/production/trace-packages': ['production_trace'],

  '/dashboard/accounting/sales': [
    'invoices',
    'invoice_detail',
    'invoice_create_edit',
    'invoice_make_payment'
  ],
  '/dashboard/accounting/order-sales': ['invoice_backorders', 'invoice_backorder_create'],
  '/dashboard/accounting/all-sales': ['cashbox_all_sales'],
  '/dashboard/accounting/receivables': ['cashbox_receivables'],
  '/dashboard/accounting/payables': ['cashbox_payables'],
  '/dashboard/accounting/cash-transactions': [
    'cashbox',
    'cash_operations',
    'cash_operation_detail',
    'cash_operation_create'
  ],
  '/dashboard/accounting/cashier-shifts': ['cashier_shifts'],
  '/dashboard/accounting/expense-categories': [
    'expense_categories',
    'expense_category_create_edit'
  ],
  '/dashboard/accounting/expenses': [
    'expenses',
    'expense_detail',
    'expense_create',
    'expense_create_edit'
  ],

  '/dashboard/reports/expenses': ['reports', 'expense_reports'],
  '/dashboard/reports/sales': ['sales_reports'],
  '/dashboard/reports/expired-products': ['expired_products_report'],
  '/dashboard/reports/purchases': ['purchases_report'],
  '/dashboard/reports/defective-products': ['unusable_products_report'],
  '/dashboard/reports/payments': ['payments_report'],
  '/dashboard/reports/warehouse-stock': ['warehouse_stock_report'],
  '/dashboard/reports/warehouse-sale-price': ['warehouse_price_report'],
  '/dashboard/accounting/cash-report': [
    'cashbox_reports',
    'cashbox_report_cash_method',
    'cashbox_report_accounting_method'
  ],
  '/dashboard/reports/profit-loss': ['loss_profit_report'],
  '/dashboard/reports/pos-production': ['combined_report'],
  '/dashboard/reports/production-summary': ['production_summary_report'],
  '/dashboard/reports/production-stock': ['production_stock_report'],
  '/dashboard/reports/production-cost': ['production_cost_report'],
  '/dashboard/reports/production-devices': ['production_devices_report'],
  '/dashboard/reports/production-defective-loss': ['production_defective_loss_report'],

  '/dashboard/settings/general': ['settings'],
  '/dashboard/settings/production-integration-logs': ['production_integration_logs'],
  '/dashboard/settings/countries': ['countries', 'country_create_edit'],
  '/dashboard/settings/economic-zones': ['states', 'state_create_edit'],
  '/dashboard/settings/cities': ['cities', 'city_create_edit']
};

type NavigationSection = {
  id: string;
  title: string;
  moduleKeys: readonly string[];
};

const navigationSections: NavigationSection[] = navGroups.flatMap((navigationGroup) =>
  navigationGroup.items.map((item) => {
    const routes = item.items.length > 0 ? item.items.map((child) => child.url) : [item.url];
    const moduleKeys = routes.flatMap((route) => MODULE_KEYS_BY_ROUTE[route] ?? []);

    return {
      id: `${navigationGroup.label}:${item.title}`,
      title: item.title,
      moduleKeys: [...new Set(moduleKeys)]
    };
  })
);

const modulePlacement = new Map<string, { sectionIndex: number; moduleIndex: number }>();

navigationSections.forEach((section, sectionIndex) => {
  section.moduleKeys.forEach((moduleKey, moduleIndex) => {
    if (!modulePlacement.has(moduleKey)) {
      modulePlacement.set(moduleKey, { sectionIndex, moduleIndex });
    }
  });
});

export function groupPermissionModules<T extends ModuleLike>(
  modules: readonly T[]
): PermissionModuleGroup<T>[] {
  const grouped = new Map<number, Array<{ module: T; sourceIndex: number; moduleIndex: number }>>();
  const unmatched: Array<{ module: T; sourceIndex: number }> = [];

  modules.forEach((module, sourceIndex) => {
    const placement = modulePlacement.get(module.key);
    if (!placement) {
      unmatched.push({ module, sourceIndex });
      return;
    }

    const sectionModules = grouped.get(placement.sectionIndex) ?? [];
    sectionModules.push({ module, sourceIndex, moduleIndex: placement.moduleIndex });
    grouped.set(placement.sectionIndex, sectionModules);
  });

  const result = navigationSections.flatMap((section, sectionIndex) => {
    const sectionModules = grouped.get(sectionIndex);
    if (!sectionModules?.length) return [];

    const sortedModules = sectionModules.toSorted(
      (left, right) => left.moduleIndex - right.moduleIndex || left.sourceIndex - right.sourceIndex
    );

    return [
      {
        id: section.id,
        title: section.title,
        modules: sortedModules.map(({ module }) => module)
      }
    ];
  });

  if (unmatched.length > 0) {
    result.push({
      id: 'other-permission-modules',
      title: 'Digər modullar',
      modules: unmatched
        .toSorted((left, right) => left.sourceIndex - right.sourceIndex)
        .map(({ module }) => module)
    });
  }

  return result;
}
