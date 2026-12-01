export type ProductionStatus = 'draft' | 'planned' | 'active' | 'completed';

export interface ProductionOrder {
  id: number;
  code: string;
  productName: string;
  sku: string;
  muk: string;
  templateCode: string;
  warehouse: string;
  status: ProductionStatus;
  planQuantity: number;
  priority: string;
  responsible: string;
  remoteId: string;
  templateRemoteId: string;
  versionRemoteId: string;
  versionCode: string;
  completedQuantity: number;
  remainingQuantity: number;
  unit: string;
  planStart: string;
  planEnd: string;
  notes: string;
}

export type ProductionOrderInput = Omit<ProductionOrder, 'id' | 'remainingQuantity'>;

export interface ProductionOrderOption {
  value: string;
  label: string;
}

export interface ProductionOrderOptions {
  warehouses: ProductionOrderOption[];
  responsibles: ProductionOrderOption[];
}

export interface ProductionBatch {
  id: number;
  code: string;
  productName: string;
  warehouse: string;
  status: ProductionStatus;
  quantities: string;
  operatorDevice: string;
}

export interface ProductionStockReceipt {
  id: number;
  externalReceipt: string;
  batchCode: string;
  warehouse: string;
  lines: number;
  usable: number;
  defective: number;
  loss: number;
  status: ProductionStatus;
  syncedAt: string;
}

export interface ProductionDevice {
  id: number;
  code: string;
  device: string;
  workshop: string;
  identity: string;
  status: ProductionStatus;
  performance: string;
}

export interface ProductionPackage {
  id: number;
  code: string;
  trace: string;
  productName: string;
  batchOrder: string;
  warehouse: string;
  quantity: number;
  status: ProductionStatus;
  label: string;
  date: string;
  type: string;
}

export interface ProductionResponse<T> {
  success: boolean;
  items: T[];
  total: number;
  syncStatus?: string;
}
