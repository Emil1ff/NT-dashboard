import type { OverviewData } from './overviewTypes';

export const overviewMock: OverviewData = {
  metrics: [
    { id: 'totalProducts', value: 11, format: 'number' },
    { id: 'totalSuppliers', value: 10, format: 'number' },
    { id: 'totalCustomers', value: 10, format: 'number' },
    { id: 'totalSales', value: 86, format: 'number' },
    { id: 'totalPurchases', value: 24, format: 'number' },
    { id: 'totalIncome', value: 12840, format: 'currency' },
    { id: 'salesAmount', value: 15200, format: 'currency' },
    { id: 'purchaseAmount', value: 6740, format: 'currency' },
    { id: 'expenseAmount', value: 1190, format: 'currency' },
    { id: 'salesReturns', value: 3, format: 'number' },
    { id: 'returnAmount', value: 240, format: 'currency' },
    { id: 'pendingReturns', value: 0, format: 'number' },
    { id: 'totalDebt', value: 157, format: 'currency' },
    { id: 'expiredProducts', value: 10, format: 'number' },
    { id: 'outOfStock', value: 6, format: 'number' },
    { id: 'lowStock', value: 8, format: 'number' },
    { id: 'totalWarehouses', value: 2, format: 'number' },
    { id: 'totalDiscounts', value: 4, format: 'number' },
    { id: 'customerCards', value: 18, format: 'number' },
    { id: 'giftCards', value: 7, format: 'number' },
    { id: 'activeCustomerCards', value: 12, format: 'number' },
    { id: 'receivables', value: 825, format: 'currency' }
  ],
  monthlySales: [
    { month: 1, sales: 720, purchases: 360 },
    { month: 2, sales: 860, purchases: 410 },
    { month: 3, sales: 1040, purchases: 520 },
    { month: 4, sales: 930, purchases: 470 },
    { month: 5, sales: 1210, purchases: 610 },
    { month: 6, sales: 1180, purchases: 560 },
    { month: 7, sales: 1340, purchases: 640 },
    { month: 8, sales: 1270, purchases: 590 },
    { month: 9, sales: 1460, purchases: 720 },
    { month: 10, sales: 1390, purchases: 680 },
    { month: 11, sales: 1580, purchases: 760 },
    { month: 12, sales: 1620, purchases: 820 }
  ],
  salesByChannel: [
    { channel: 'cash', value: 6840 },
    { channel: 'card', value: 6120 },
    { channel: 'credit', value: 2240 }
  ],
  topProducts: [
    {
      id: '1',
      code: 'MHS-0011',
      name: 'Premium məhsul',
      category: 'Əsas məhsullar',
      quantity: 28,
      purchasePrice: 42,
      salePrice: 65
    },
    {
      id: '2',
      code: 'MHS-0007',
      name: 'Standart məhsul',
      category: 'Gündəlik məhsullar',
      quantity: 21,
      purchasePrice: 18,
      salePrice: 29
    },
    {
      id: '3',
      code: 'MHS-0004',
      name: 'Ekonom məhsul',
      category: 'Endirimli məhsullar',
      quantity: 17,
      purchasePrice: 9,
      salePrice: 15
    }
  ],
  generatedAt: '2026-11-02T08:00:00.000Z'
};
