export interface ManagementRecord {
  id: string;
  [key: string]: string;
}

export interface ManagementOption {
  value: string;
  label: string;
}

export interface ManagementStoreOptions {
  managers: ManagementOption[];
  cashiers: ManagementOption[];
  warehouses: ManagementOption[];
}

export interface ManagementStoreData {
  records: ManagementRecord[];
  options: ManagementStoreOptions;
  warnings: string[];
}
