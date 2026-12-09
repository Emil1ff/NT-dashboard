export const warehouseTransferStatuses = [
  'requested',
  'sent',
  'partially_received',
  'received',
  'confirmed',
  'canceled'
] as const;
export const warehouseTransferKinds = ['direct', 'request'] as const;

export type WarehouseTransferStatus = (typeof warehouseTransferStatuses)[number];
export type WarehouseTransferKind = (typeof warehouseTransferKinds)[number];
export type WarehouseTransferAction = 'send' | 'receive' | 'confirm' | 'cancel';

export interface WarehouseTransfer {
  id: number;
  date: string;
  type?: WarehouseTransferKind;
  sourceWarehouse: string;
  destinationWarehouse: string;
  status?: WarehouseTransferStatus;
  createdBy: string;
  canView: boolean;
}

export interface WarehouseTransferLine {
  id: number;
  productId: number;
  productName: string;
  stockLabel: string;
  quantity: number;
  received: number;
  returned: number;
}

export interface WarehouseTransferDetail extends WarehouseTransfer {
  notes: string;
  linkedInvoiceId?: number;
  abilities: Partial<Record<WarehouseTransferAction, true>>;
  supportsPartialReceipt: boolean;
  items: WarehouseTransferLine[];
  history: { id: number; status?: WarehouseTransferStatus; at: string; by: string; note: string }[];
  milestones: { action: 'sent' | 'received' | 'confirmed'; by: string; at: string }[];
}

export interface TransferWarehouse {
  id: number;
  name: string;
  directSource: boolean;
  directDestination: boolean;
}

export interface TransferStock {
  id: number;
  productId: number;
  productName: string;
  label: string;
  availableQuantity: number;
}

export interface WarehouseTransferInput {
  type: WarehouseTransferKind;
  date: string;
  notes: string;
  sourceId: number;
  destinationId: number;
  items: { stock: TransferStock; quantity: string }[];
}

export interface TransferReceiptInput {
  operationKey: string;
  quantities?: Record<number, string>;
}
