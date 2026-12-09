export interface ProductionOrder {
  id: number;
  code: string;
  productName: string;
  sku: string;
  muk: string;
  templateCode: string;
  warehouse: string;
  status: string;
  planQuantity: number;
  priority: string;
  responsible: string;
  warehouseId?: string;
  responsibleUserId?: string;
  productionClientId?: string;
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

export type ProductionAction =
  | 'start'
  | 'pause'
  | 'resume'
  | 'finish'
  | 'cancel'
  | 'confirm'
  | 'reject'
  | 'reverse';

export interface ProductionBatch {
  id: number;
  code: string;
  productName: string;
  warehouse: string;
  status: string;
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
  status: string;
  syncedAt: string;
}

export interface ProductionDevice {
  id: number;
  code: string;
  device: string;
  workshop: string;
  identity: string;
  status: string;
  performance: string;
}

export interface ProductionPackage {
  id: number;
  code: string;
  trace: string;
  productName: string;
  batchOrder: string;
  warehouse: string;
  quantity?: number;
  status: string;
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

export type ProductionFields = Record<string, string | number | null>;
export type ProductionHistoryRow = { id: number } & ProductionFields;

export interface ProductionHistory {
  columns: string[];
  items: ProductionHistoryRow[];
  total: number;
  last_page: number;
}

export interface ProductionBatchDetail {
  fields: ProductionFields;
  usage?: boolean;
}

export interface ProductionDeviceDetail {
  fields: ProductionFields;
  maintenance: boolean;
}

export interface ProductionPackageDetail {
  fields: ProductionFields;
  trace_available: boolean;
  movements: boolean;
}

export interface ProductionTraceDetail {
  id: number;
  fields: ProductionFields;
  package_id: number | null;
}
