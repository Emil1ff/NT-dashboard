import type {
  PosProductionReport,
  ProfitLossReport,
  ProductionReportItem,
  ProductionReportKind,
  ReportSuiteKind,
  ReportSuiteResponse
} from './reportSuiteTypes';

const reports: Record<ReportSuiteKind, ReportSuiteResponse> = {
  purchases: {
    items: [
      {
        id: 3,
        date: '2026-11-11',
        warehouse: 'central',
        searchText: 'PUR-00003 Tech Distribution MMC',
        values: {
          purchaseNumber: 'PUR-00003',
          supplier: 'Tech Distribution MMC',
          orderTotal: 1820,
          receivedTotal: 1765,
          defectiveCost: 55,
          cancelledTotal: 0,
          returnedTotal: 55,
          netCost: 1710,
          productKinds: 4,
          totalQuantity: 12,
          note: '@reportSuite.note.partialReturn'
        }
      },
      {
        id: 2,
        date: '2026-11-07',
        warehouse: 'central',
        searchText: 'PUR-00002 Baku Electronics',
        values: {
          purchaseNumber: 'PUR-00002',
          supplier: 'Baku Electronics',
          orderTotal: 3240,
          receivedTotal: 3240,
          defectiveCost: 0,
          cancelledTotal: 0,
          returnedTotal: 0,
          netCost: 3240,
          productKinds: 6,
          totalQuantity: 20,
          note: '@reportSuite.note.completed'
        }
      },
      {
        id: 1,
        date: '2026-11-02',
        warehouse: 'default',
        searchText: 'PUR-00001 Smart Supply',
        values: {
          purchaseNumber: 'PUR-00001',
          supplier: 'Smart Supply',
          orderTotal: 980,
          receivedTotal: 930,
          defectiveCost: 0,
          cancelledTotal: 50,
          returnedTotal: 0,
          netCost: 930,
          productKinds: 3,
          totalQuantity: 8,
          note: '@reportSuite.note.cancelledItem'
        }
      }
    ]
  },
  defectiveProducts: {
    items: [
      {
        id: 2,
        date: '2026-11-10',
        warehouse: 'central',
        searchText: 'Sony WH-1000XM5 DEMO-TECH-007',
        values: {
          product: 'Sony WH-1000XM5 Black',
          sku: 'DEMO-TECH-007',
          defectiveQuantity: 2,
          returnedDefective: 1,
          remainingDefective: 1,
          defectiveCost: 349,
          remainingDefectiveCost: 174.5
        }
      },
      {
        id: 1,
        date: '2026-11-06',
        warehouse: 'central',
        searchText: 'Xiaomi Redmi Note 13 Pro DEMO-TECH-003',
        values: {
          product: 'Xiaomi Redmi Note 13 Pro 8/256GB',
          sku: 'DEMO-TECH-003',
          defectiveQuantity: 1,
          returnedDefective: 0,
          remainingDefective: 1,
          defectiveCost: 505,
          remainingDefectiveCost: 505
        }
      }
    ]
  },
  payments: {
    items: [
      {
        id: 3,
        date: '2026-11-12',
        warehouse: 'central',
        searchText: 'INV-00004',
        values: { invoiceId: 'INV-00004', paymentType: '@reportSuite.payment.cash', total: 420 }
      },
      {
        id: 2,
        date: '2026-11-11',
        warehouse: 'central',
        searchText: 'INV-00003',
        values: { invoiceId: 'INV-00003', paymentType: '@reportSuite.payment.card', total: 825.99 }
      },
      {
        id: 1,
        date: '2026-11-08',
        warehouse: 'default',
        searchText: 'INV-00002',
        values: { invoiceId: 'INV-00002', paymentType: '@reportSuite.payment.bank', total: 1000 }
      }
    ]
  },
  warehouseStock: {
    items: [
      {
        id: 1,
        warehouse: 'central',
        searchText: 'Samsung 55 QLED Smart TV Q70C DEMO-TECH-010',
        values: {
          product: 'Samsung 55 QLED 4K Smart TV Q70C',
          sku: 'DEMO-TECH-010',
          stockWarning: 5,
          attribute: '55″ / QLED',
          stock: 6
        }
      },
      {
        id: 2,
        warehouse: 'central',
        searchText: 'Logitech MX Master 3S Graphite DEMO-TECH-009',
        values: {
          product: 'Logitech MX Master 3S Graphite',
          sku: 'DEMO-TECH-009',
          stockWarning: 8,
          attribute: 'Graphite',
          stock: 30
        }
      },
      {
        id: 3,
        warehouse: 'central',
        searchText: 'Apple Watch Series 9 GPS 45mm DEMO-TECH-008',
        values: {
          product: 'Apple Watch Series 9 GPS 45mm',
          sku: 'DEMO-TECH-008',
          stockWarning: 6,
          attribute: '45 mm',
          stock: 16
        }
      },
      {
        id: 4,
        warehouse: 'central',
        searchText: 'Sony WH-1000XM5 Black DEMO-TECH-007',
        values: {
          product: 'Sony WH-1000XM5 Black',
          sku: 'DEMO-TECH-007',
          stockWarning: 7,
          attribute: 'Black',
          stock: 20
        }
      },
      {
        id: 5,
        warehouse: 'central',
        searchText: 'ASUS TUF Gaming A15 FA507NV DEMO-TECH-006',
        values: {
          product: 'ASUS TUF Gaming A15 FA507NV',
          sku: 'DEMO-TECH-006',
          stockWarning: 5,
          attribute: '16 GB / 512 GB',
          stock: 7
        }
      }
    ]
  },
  warehouseSalePrice: {
    items: [
      {
        id: 1,
        warehouse: 'default',
        values: { productCount: 0, totalValue: 0 }
      },
      {
        id: 2,
        warehouse: 'central',
        values: { productCount: 157, totalValue: 175348.43 }
      }
    ]
  }
};

const productionReports: Record<ProductionReportKind, ProductionReportItem[]> = {
  productionSummary: [
    {
      id: 2,
      remoteId: 'PRD-SUM-002',
      date: '2026-11-11',
      status: 'completed',
      quantity: 48,
      total: 48
    },
    {
      id: 1,
      remoteId: 'PRD-SUM-001',
      date: '2026-11-04',
      status: 'completed',
      quantity: 36,
      total: 36
    }
  ],
  productionStock: [
    {
      id: 2,
      remoteId: 'PRD-STK-002',
      date: '2026-11-11',
      status: 'completed',
      quantity: 157,
      total: 182698.43
    },
    {
      id: 1,
      remoteId: 'PRD-STK-001',
      date: '2026-11-04',
      status: 'completed',
      quantity: 149,
      total: 174210.2
    }
  ],
  productionCost: [
    {
      id: 2,
      remoteId: 'PRD-CST-002',
      date: '2026-11-11',
      status: 'completed',
      quantity: 24,
      total: 12840
    },
    {
      id: 1,
      remoteId: 'PRD-CST-001',
      date: '2026-11-04',
      status: 'completed',
      quantity: 18,
      total: 9340
    }
  ],
  productionDevices: [
    {
      id: 2,
      remoteId: 'PRD-DEV-002',
      date: '2026-11-11',
      status: 'completed',
      quantity: 9,
      total: 9
    },
    {
      id: 1,
      remoteId: 'PRD-DEV-001',
      date: '2026-11-04',
      status: 'processing',
      quantity: 8,
      total: 8
    }
  ],
  productionDefectiveLoss: [
    {
      id: 2,
      remoteId: 'PRD-DFL-002',
      date: '2026-11-11',
      status: 'completed',
      quantity: 2,
      total: 410
    },
    {
      id: 1,
      remoteId: 'PRD-DFL-001',
      date: '2026-11-04',
      status: 'completed',
      quantity: 1,
      total: 185
    }
  ]
};

export async function getReportSuite(kind: ReportSuiteKind): Promise<ReportSuiteResponse> {
  return reports[kind];
}

export async function getProductionReport(kind: ProductionReportKind) {
  return productionReports[kind];
}

export async function getProfitLossReport(): Promise<ProfitLossReport> {
  return {
    current: { sales: 3265.48, services: 420, other: 85, cogs: 2420 },
    previous: { sales: 2890.2, services: 360, other: 50, cogs: 2195 }
  };
}

export async function getPosProductionReport(): Promise<PosProductionReport> {
  return {
    grossSales: 3265.48,
    saleReturns: 54.9,
    paid: 2915.98,
    due: 349.5,
    payments: 2915.98,
    orderedPurchases: 6040,
    receivedPurchases: 5935,
    purchaseCost: 5880,
    expenses: 990,
    stockQuantity: 157,
    stockValue: 182698.43
  };
}
