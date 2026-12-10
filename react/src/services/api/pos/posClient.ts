/** Transport shared by the dashboard's POS API adapters. */
import { DEFAULT_LOCALE, isLocale, translate } from '@core/i18n/i18n';

declare const POS_DEV_PROXY_ENABLED: boolean;

const baseUrl =
  (import.meta.env.VITE_POS_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';
const apiKey = (import.meta.env.VITE_POS_API_KEY as string | undefined) ?? '';
const tokenKey = 'pos_access_token';
const branchKey = 'pos_branch_id';
const defaultBranchId = import.meta.env.VITE_POS_BRANCH_ID as string | undefined;
const pendingJsonGets = new Map<string, Promise<unknown>>();
export const POS_ACCESS_DENIED_EVENT = 'pos:access-denied';

type PosQuery = Record<string, string | number | boolean | undefined>;

function posUrl(path: string, query?: PosQuery) {
  const resource = path.replace(/^\//, '');
  const proxied =
    POS_DEV_PROXY_ENABLED &&
    resource.startsWith('api/') &&
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  const url = new URL(resource, proxied ? window.location.origin : baseUrl + '/');
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return { url, proxied };
}

function reportAccessDenial(response: Response, path: string, token: string | null) {
  if (
    response.status === 403 &&
    token &&
    !path.includes('/session/') &&
    typeof window !== 'undefined'
  ) {
    window.dispatchEvent(new Event(POS_ACCESS_DENIED_EVENT));
  }
}

function readSessionValue(key: string): string | null {
  if (typeof window === 'undefined') return null;
  const persisted = localStorage.getItem(key);
  if (persisted !== null) return persisted;

  // One-time migration for users who logged in before sessions became
  // browser-wide. Their current tab remains authenticated and the next tab
  // can immediately reuse the same session.
  const legacy = sessionStorage.getItem(key);
  if (legacy !== null) {
    localStorage.setItem(key, legacy);
    sessionStorage.removeItem(key);
  }
  return legacy;
}

function writeSessionValue(key: string, value: string): void {
  localStorage.setItem(key, value);
  sessionStorage.removeItem(key);
}

export function isPosConfigured(): boolean {
  return baseUrl.length > 0 && apiKey.length > 0;
}

export function setPosSession(token: string, branchId?: number | string): void {
  writeSessionValue(tokenKey, token);
  if (branchId !== undefined) setPosBranch(branchId);
}

export function setPosBranch(branchId: number | string): void {
  const value = String(branchId);
  sessionStorage.setItem(branchKey, value);
  localStorage.setItem(branchKey, value);
}

export function getPosBranch(): string | null {
  if (typeof window === 'undefined') return defaultBranchId || null;
  const current = sessionStorage.getItem(branchKey);
  if (current !== null) return current;

  const preferred = localStorage.getItem(branchKey) || defaultBranchId || null;
  if (preferred !== null) sessionStorage.setItem(branchKey, preferred);
  return preferred;
}

export function getPosSessionFingerprint(): string {
  return `${readSessionValue(tokenKey) ?? ''}|${getPosBranch() ?? ''}`;
}

export function clearPosSession(): void {
  localStorage.removeItem(tokenKey);
  localStorage.removeItem(branchKey);
  sessionStorage.removeItem(tokenKey);
  sessionStorage.removeItem(branchKey);
}

export function hasPosSession(): boolean {
  return Boolean(readSessionValue(tokenKey));
}

interface PosEnvelope<T> {
  status?: boolean;
  success?: boolean;
  message?: string;
  error?: string;
  data?: T;
  errors?: Record<string, string[]>;
  price_approval_required?: boolean;
  can_request_price_approval?: boolean;
}

function requestLocale() {
  const language = typeof document === 'undefined' ? undefined : document.documentElement.lang;
  return isLocale(language) ? language : DEFAULT_LOCALE;
}

function responseMessage(status: number, message?: string) {
  if (
    status === 403 &&
    (!message || /^(forbidden|this action is unauthorized)\.?$/i.test(message.trim()))
  ) {
    return translate(requestLocale(), 'common.actionDenied');
  }
  return message || `POS API error ${status}`;
}

export class PosApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly canRequestPriceApproval = false,
    public readonly invalidPriceApproval = false
  ) {
    super(message);
    this.name = 'PosApiError';
  }
}

export async function posRequest<T>(
  path: string,
  options: RequestInit & {
    query?: PosQuery;
    preserveEnvelope?: boolean;
  } = {}
): Promise<T> {
  if (!isPosConfigured()) throw new Error('POS API configuration is missing');
  const { url, proxied } = posUrl(path, options.query);
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (!headers.has('Accept-Language')) headers.set('Accept-Language', requestLocale());
  headers.set('Api-Key', apiKey);
  const token = readSessionValue(tokenKey);
  const branch = getPosBranch();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (branch) {
    headers.set('X-Branch-Id', branch);
    headers.set('X-Store-Id', branch);
  }
  if (options.body && !(options.body instanceof FormData))
    headers.set('Content-Type', 'application/json');
  const { query: _query, preserveEnvelope, ...requestOptions } = options;
  const execute = async (): Promise<T> => {
    const response = await fetch(url, {
      credentials: proxied ? 'omit' : undefined,
      ...requestOptions,
      headers
    });
    reportAccessDenial(response, url.pathname, token);
    const responseBody = await response.text();
    let envelope: PosEnvelope<T>;
    try {
      envelope = responseBody ? (JSON.parse(responseBody) as PosEnvelope<T>) : {};
    } catch {
      throw new PosApiError(
        response.ok
          ? 'POS API returned an invalid JSON response'
          : responseMessage(response.status),
        response.status
      );
    }
    if (!response.ok || envelope.status === false || envelope.success === false) {
      const validation = envelope.errors ?? recordErrors(envelope.data) ?? undefined;
      const firstError = validation && Object.values(validation)[0]?.[0];
      throw new PosApiError(
        responseMessage(response.status, firstError ?? envelope.message ?? envelope.error),
        response.status,
        envelope.price_approval_required === true && envelope.can_request_price_approval === true,
        Boolean(validation?.price_approval?.length)
      );
    }
    return (preserveEnvelope ? envelope : (envelope.data ?? envelope)) as T;
  };

  const method = (requestOptions.method ?? 'GET').toUpperCase();
  if (method !== 'GET' || requestOptions.body) return execute();
  if (requestOptions.signal) {
    // A superseded effect can cancel a scheduled read before it reaches the network.
    await Promise.resolve();
    requestOptions.signal.throwIfAborted();
    return execute();
  }

  const requestKey = [
    url.toString(),
    token ?? '',
    branch ?? '',
    preserveEnvelope ? 'envelope' : 'data',
    [...headers.entries()].toSorted(([left], [right]) => left.localeCompare(right))
  ].join('|');
  const pending = pendingJsonGets.get(requestKey) as Promise<T> | undefined;
  if (pending) return pending;

  const request = execute();
  pendingJsonGets.set(requestKey, request);
  try {
    return await request;
  } finally {
    if (pendingJsonGets.get(requestKey) === request) pendingJsonGets.delete(requestKey);
  }
}

/** Authorized POS request for HTML, files, and other non-JSON responses. */
export async function posRawRequest(
  path: string,
  options: RequestInit & {
    query?: PosQuery;
  } = {}
): Promise<Response> {
  if (!isPosConfigured()) throw new Error('POS API configuration is missing');
  const { url, proxied } = posUrl(path, options.query);
  const headers = new Headers(options.headers);
  if (!headers.has('Accept')) headers.set('Accept', '*/*');
  if (!headers.has('Accept-Language')) headers.set('Accept-Language', requestLocale());
  headers.set('Api-Key', apiKey);
  const token = readSessionValue(tokenKey);
  const branch = getPosBranch();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (branch) {
    headers.set('X-Branch-Id', branch);
    headers.set('X-Store-Id', branch);
  }
  if (options.body && !(options.body instanceof FormData))
    headers.set('Content-Type', 'application/json');
  const { query: _query, ...requestOptions } = options;
  const response = await fetch(url, {
    credentials: proxied ? 'omit' : undefined,
    ...requestOptions,
    headers
  });
  reportAccessDenial(response, url.pathname, token);
  if (!response.ok) {
    const responseBody = await response.text();
    let message: string | undefined;
    try {
      const envelope = JSON.parse(responseBody) as PosEnvelope<unknown>;
      message = envelope.message ?? envelope.error;
    } catch {
      // Keep the status-based fallback for non-JSON responses.
    }
    throw new PosApiError(responseMessage(response.status, message), response.status);
  }
  return response;
}

function recordErrors(value: unknown): Record<string, string[]> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const entries = Object.entries(value).filter(
    (entry): entry is [string, string[]] =>
      Array.isArray(entry[1]) && entry[1].every((item) => typeof item === 'string')
  );
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}
