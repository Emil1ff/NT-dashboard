import { posRawRequest, posRequest } from '@services/api/pos/posClient';

export type ApiQuery = Record<string, string | number | boolean | undefined>;

export interface ApiRequestOptions extends Omit<RequestInit, 'body' | 'method'> {
  query?: ApiQuery;
  preserveEnvelope?: boolean;
}

function requestBody(value: unknown): BodyInit | undefined {
  if (value === undefined) return undefined;
  if (
    typeof value === 'string' ||
    value instanceof FormData ||
    value instanceof URLSearchParams ||
    value instanceof Blob ||
    value instanceof ArrayBuffer
  ) {
    return value;
  }
  return JSON.stringify(value);
}

function mutation<T>(
  method: 'POST' | 'PUT' | 'PATCH',
  path: string,
  body?: unknown,
  options: ApiRequestOptions = {}
): Promise<T> {
  return posRequest<T>(path, { ...options, method, body: requestBody(body) });
}

export function apiGet<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  return posRequest<T>(path, { ...options, method: 'GET' });
}

export function apiPost<T>(
  path: string,
  body?: unknown,
  options: ApiRequestOptions = {}
): Promise<T> {
  return mutation<T>('POST', path, body, options);
}

export function apiPut<T>(
  path: string,
  body?: unknown,
  options: ApiRequestOptions = {}
): Promise<T> {
  return mutation<T>('PUT', path, body, options);
}

export function apiPatch<T>(
  path: string,
  body?: unknown,
  options: ApiRequestOptions = {}
): Promise<T> {
  return mutation<T>('PATCH', path, body, options);
}

export function apiUpdate<T>(
  path: string,
  body?: unknown,
  options: ApiRequestOptions = {}
): Promise<T> {
  return apiPut<T>(path, body, options);
}

export function apiDelete<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  return posRequest<T>(path, { ...options, method: 'DELETE' });
}

export function apiDownload(
  path: string,
  options: Omit<ApiRequestOptions, 'preserveEnvelope'> = {}
): Promise<Response> {
  return posRawRequest(path, options);
}
