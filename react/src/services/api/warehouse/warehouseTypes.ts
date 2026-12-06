export type WarehouseStatus = 'active' | 'inactive';

export interface Warehouse {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: string;
  addressLine1: string;
  addressLine2: string;
  stores: string;
  barcode: string;
  priority: number;
  isMain: boolean;
  status: WarehouseStatus;
  createdAt: string;
}

export type WarehouseInput = Omit<Warehouse, 'id' | 'createdAt'>;

export interface WarehouseTransfer {
  id: number;
  date: string;
  type: string;
  sourceWarehouse: string;
  destinationWarehouse: string;
  status: 'pending' | 'completed' | 'cancelled';
  createdBy: string;
}

export interface WarehouseDataResponse {
  success: boolean;
  message: string;
  warehouses: Warehouse[];
  transfers: WarehouseTransfer[];
}

export interface WarehouseResponse {
  success: boolean;
  message: string;
  warehouse?: Warehouse;
}

export interface WarehouseDeleteResponse {
  success: boolean;
  message: string;
  id: number;
}

export interface UpdateWarehouseRequest {
  id: number;
  values: Omit<WarehouseInput, 'barcode'> & { barcode?: string };
}
