import routes from './posEndpoints.json';
import { posRequest } from './posClient';

export interface PosRoute {
  method: string;
  path: string;
  handler: string;
}

/** All routes exported from the POS Laravel API. */
export const posRoutes: readonly PosRoute[] = routes;

export async function callPosEndpoint<T>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  parameters: Record<string, string | number> = {},
  body?: unknown
): Promise<T> {
  const route = posRoutes.find((item) => item.path === path && item.method.split(', ').includes(method));
  if (!route) throw new Error(`Unknown POS endpoint: ${method} ${path}`);
  const resolved = path.replace(/\{([^}]+)\}/g, (_, key: string) => {
    const value = parameters[key];
    if (value === undefined) throw new Error(`Missing POS endpoint parameter: ${key}`);
    return encodeURIComponent(String(value));
  });
  return posRequest<T>(resolved, { method, body: body === undefined ? undefined : JSON.stringify(body) });
}
