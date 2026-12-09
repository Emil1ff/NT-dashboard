export interface LookupOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export type LookupPageLoader = (request: {
  search: string;
  page: number;
  signal?: AbortSignal;
}) => Promise<{ options: LookupOption[]; lastPage: number }>;
