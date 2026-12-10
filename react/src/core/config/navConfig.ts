import type { NavGroup, NavItem } from '@shared/types/appTypes';

export const navGroups = [
  {
    label: 'Əsas',
    items: [
      {
        title: 'Dashboard',
        url: '/dashboard/overview',
        icon: 'dashboard',
        shortcut: ['d', 'd'],
        items: []
      },
      {
        title: 'Modul mağazası',
        url: '/dashboard/module-store',
        icon: 'store',
        items: []
      },
      { title: 'Modul idarəetməsi', url: '/dashboard/module-management', icon: 'store', items: [] },
      { title: 'Kök icazələr', url: '/dashboard/root-permissions', icon: 'lock', items: [] }
    ]
  },
  {
    label: 'Biznes modulları',
    items: [
      {
        title: 'İdarəetmə',
        url: '/dashboard/management',
        icon: 'management',
        items: [
          { title: 'İstifadəçilər', url: '/dashboard/users' },
          { title: 'Rollar', url: '/dashboard/management/roles' },
          { title: 'Filial icazələri', url: '/dashboard/management/permissions' },
          { title: 'Mağaza', url: '/dashboard/management/stores' },
          {
            title: 'Satış nümayəndələri',
            url: '/dashboard/management/sales-representatives'
          }
        ]
      },
      {
        title: 'Müştərilər',
        url: '/dashboard/customers',
        icon: 'customers',
        items: []
      },
      {
        title: 'Təchizatçılar',
        url: '/dashboard/suppliers',
        icon: 'suppliers',
        items: []
      },
      {
        title: 'Anbar',
        url: '/dashboard/warehouse',
        icon: 'warehouse',
        items: [
          { title: 'Anbarlar', url: '/dashboard/warehouse/warehouses' },
          {
            title: 'Anbar transferləri',
            url: '/dashboard/warehouse/transfers'
          }
        ]
      },
      {
        title: 'Məhsul',
        url: '/dashboard/product',
        icon: 'inventory',
        items: [
          { title: 'Məhsullar', url: '/dashboard/product' },
          {
            title: 'Yararsız məhsullar',
            url: '/dashboard/product/defective-products'
          },
          {
            title: 'Stoku azalan məhsullar',
            url: '/dashboard/product/low-stock-products'
          },
          {
            title: 'Məhsul Kateqoriyası',
            url: '/dashboard/product/categories'
          },
          { title: 'Brend', url: '/dashboard/product/brands' },
          { title: 'İstehsalçı', url: '/dashboard/product/manufacturers' }
        ]
      },
      {
        title: 'Kataloq',
        url: '/dashboard/catalog',
        icon: 'catalog',
        items: [
          { title: 'Çəki vahidi', url: '/dashboard/catalog/weight-units' },
          { title: 'Ölçü Vahidi', url: '/dashboard/catalog/measurement-units' },
          { title: 'Atribut', url: '/dashboard/catalog/attributes' }
        ]
      },
      {
        title: 'Satış Qaytarma',
        url: '/dashboard/sales-returns',
        icon: 'salesReturn',
        items: [
          {
            title: 'Satış Qaytarma Siyahısı',
            url: '/dashboard/sales-returns/list'
          },
          {
            title: 'Qaytarma Sorğuları',
            url: '/dashboard/sales-returns/requests'
          }
        ]
      },
      {
        title: 'Alışlar',
        url: '/dashboard/purchases',
        icon: 'purchases',
        items: [
          { title: 'Alışlar', url: '/dashboard/purchases/list' },
          {
            title: 'Alış Sifarişi Siyahı',
            url: '/dashboard/purchases/orders'
          },
          {
            title: 'Alış Qəbulu Siyahısı',
            url: '/dashboard/purchases/receipts'
          },
          {
            title: 'Alış Qaytarma Siyahısı',
            url: '/dashboard/purchases/returns'
          }
        ]
      },

      {
        title: 'Marketing',
        url: '/dashboard/marketing',
        icon: 'marketing',
        items: [
          { title: 'Kupon', url: '/dashboard/marketing/coupons' },
          { title: 'Müştəri kartları', url: '/dashboard/marketing/customer-cards' },
          { title: 'Hədiyyə kartları', url: '/dashboard/marketing/gift-cards' }
        ]
      },
      {
        title: 'İstehsal',
        url: '/dashboard/production',
        icon: 'production',
        items: [
          { title: 'Sifarişlər', url: '/dashboard/production/orders' },
          { title: 'Partiyalar', url: '/dashboard/production/batches' },
          { title: 'Stok qəbulları', url: '/dashboard/production/stock-receipts' },
          { title: 'Cihazlar', url: '/dashboard/production/devices' },
          { title: 'Texniki qulluq', url: '/dashboard/production/maintenance' },
          { title: 'Trace / packages', url: '/dashboard/production/trace-packages' }
        ]
      },
      {
        title: 'Mühasibatlıq',
        url: '#',
        icon: 'accounting',
        items: [
          { title: 'Yeni satış', url: '/dashboard/accounting/sales/create' },
          { title: 'Satış', url: '/dashboard/accounting/sales' },
          {
            title: 'Satış qiyməti təsdiqi',
            url: '/dashboard/accounting/price-approvals',
            icon: 'check'
          },
          { title: 'Sifarişli satış', url: '/dashboard/accounting/order-sales' },
          { title: 'Bütün satışlar', url: '/dashboard/accounting/all-sales' },
          { title: 'Alacaqlar', url: '/dashboard/accounting/receivables' },
          { title: 'Öhdəliklər', url: '/dashboard/accounting/payables' },
          {
            title: 'Kassa əməliyyatları',
            url: '/dashboard/accounting/cash-transactions'
          },
          { title: 'Kassa növbələri', url: '/dashboard/accounting/cashier-shifts' },
          { title: 'Kassa növbəsi ayarları', url: '/dashboard/accounting/cashier-shifts/settings' },
          {
            title: 'Xərc Kateqoriyası',
            url: '/dashboard/accounting/expense-categories'
          },
          { title: 'Xərclər', url: '/dashboard/accounting/expenses' }
        ]
      },
      {
        title: 'Hesabatlar',
        url: '#',
        icon: 'reports',
        items: [
          { title: 'Xərclər Hesabatı', url: '/dashboard/reports/expenses' },
          { title: 'Satış Hesabatı', url: '/dashboard/reports/sales' },
          {
            title: 'Müddəti Bitmiş Məhsullar Hesabatı',
            url: '/dashboard/reports/expired-products'
          },
          { title: 'Alış Hesabatı', url: '/dashboard/reports/purchases' },
          {
            title: 'Yararsız məhsul hesabatı',
            url: '/dashboard/reports/defective-products'
          },
          { title: 'Ödənişlər Hesabatı', url: '/dashboard/reports/payments' },
          { title: 'Anbar Stok Hesabatı', url: '/dashboard/reports/warehouse-stock' },
          {
            title: 'Anbar Satış Qiyməti Hesabatı',
            url: '/dashboard/reports/warehouse-sale-price'
          },
          { title: 'Kassa hesabatı', url: '/dashboard/accounting/cash-report' },
          {
            title: 'Mənfəət-Zərər Hesabatı',
            url: '/dashboard/reports/profit-loss'
          },
          {
            title: 'POS + Production report',
            url: '/dashboard/reports/pos-production'
          },
          {
            title: 'Production summary',
            url: '/dashboard/reports/production-summary'
          },
          {
            title: 'Production stock',
            url: '/dashboard/reports/production-stock'
          },
          {
            title: 'Production cost',
            url: '/dashboard/reports/production-cost'
          },
          {
            title: 'Production devices',
            url: '/dashboard/reports/production-devices'
          },
          {
            title: 'Production defective loss',
            url: '/dashboard/reports/production-defective-loss'
          }
        ]
      },
      {
        title: 'Tənzimləmələr',
        url: '/dashboard/settings',
        icon: 'settings',
        items: [
          { title: 'Tənzimləmələr', url: '/dashboard/settings/general' },
          { title: 'Çap şablonları', url: '/dashboard/settings/print-templates' },
          {
            title: 'Production integration logs',
            url: '/dashboard/settings/production-integration-logs'
          },
          { title: 'Ölkə', url: '/dashboard/settings/countries' },
          {
            title: 'İqtisadi zona/Ştat',
            url: '/dashboard/settings/economic-zones'
          },
          { title: 'Şəhər', url: '/dashboard/settings/cities' },
          { title: 'Digər', url: '/dashboard/settings/other' }
        ]
      }
    ]
  }
] satisfies NavGroup[];

export interface NavigationEntry {
  groupLabel: string;
  parentTitle?: string;
  parentUrl?: string;
  item: NavItem;
}

export function findNavigationEntry(url: string): NavigationEntry | undefined {
  for (const group of navGroups) {
    for (const item of group.items) {
      if (item.url === url) return { groupLabel: group.label, item };

      const child = item.items?.find((candidate) => candidate.url === url);
      if (child) {
        return {
          groupLabel: group.label,
          parentTitle: item.title,
          parentUrl: item.url === '#' ? undefined : item.url,
          item: child
        };
      }
    }
  }

  return undefined;
}

// Real parent URLs identify modules whose children are in-page navigation tabs.
export function findTabbedNavigation(pathname: string): NavItem | undefined {
  for (const group of navGroups) {
    for (const item of group.items) {
      if (item.url !== '#' && item.items.some((child) => child.url === pathname)) {
        return item;
      }
    }
  }

  return undefined;
}
