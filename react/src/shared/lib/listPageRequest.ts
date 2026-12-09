export interface ListPageRequest {
  page?: number;
  perPage?: number;
  query?: Record<string, string | number | boolean | undefined>;
  signal?: AbortSignal;
}
