/** Thin fetch wrapper for the Node API. In dev, Vite proxies /api to the server (see vite.config.ts). */

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) { super(message); }
}

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;
export const setAuthToken = (t: string | null) => { token = t; };
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

/**
 * Always the same address as the page: the Express server hosts the website and /api together (Vite proxies /api in dev).
 * Deliberately not configurable: hosting platforms that inject an API URL at build time (e.g. a preview address)
 * would make the live site call the wrong host and be blocked by the CSP.
 */
const BASE = '/api';

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'Can’t reach the store server. Check your connection and try again.');
  }
  const data = res.headers.get('content-type')?.includes('application/json') ? await res.json().catch(() => ({})) : {};
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized?.();
    throw new ApiError(res.status, (data as { error?: string }).error ?? `Request failed (${res.status}).`, (data as { fields?: Record<string, string> }).fields);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
  /** Authenticated file download (e.g. CSV export). */
  async download(path: string, filename: string) {
    const res = await fetch(BASE + path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) throw new ApiError(res.status, 'Download failed.');
    const url = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: filename });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');

/** Apply server-side field errors to a react-hook-form instance. Returns true if any were applied. */
export function applyFieldErrors(e: unknown, setError: (name: never, err: { message: string }) => void, known: readonly string[]) {
  if (!(e instanceof ApiError) || !e.fields) return false;
  let any = false;
  for (const [k, msg] of Object.entries(e.fields)) if (known.includes(k)) { setError(k as never, { message: msg }); any = true; }
  return any;
}
