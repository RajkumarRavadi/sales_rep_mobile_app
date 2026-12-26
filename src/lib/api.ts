import type { ImageSource } from 'expo-image';
import * as Network from 'expo-network';

import { clearSession, currentToken } from './session';

const TIMEOUT_MS = 20_000;

function readBaseUrl() {
  const url = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (!url) throw new Error('EXPO_PUBLIC_API_BASE_URL is not set. Copy .env.example to .env.');
  return url.replace(/\/+$/, '');
}
const BASE_URL = readBaseUrl();

export type ApiErrorKind = 'offline' | 'signedOut' | 'notAllowed' | 'notFound' | 'tooMany' | 'invalid' | 'failed';

export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    /** What the server told the user, when it said something. */
    readonly serverMessage?: string,
  ) {
    super(serverMessage ?? kind);
    this.name = 'ApiError';
  }
}

/** Frappe sends its message as JSON inside a JSON list inside JSON. */
function readServerMessage(body: unknown): string | undefined {
  try {
    const raw = (body as { _server_messages: string })._server_messages;
    const { message } = JSON.parse(JSON.parse(raw)[0]) as { message?: string };
    return message?.replace(/<[^>]*>/g, '').trim() || undefined;
  } catch {
    return undefined;
  }
}

async function isOffline() {
  const state = await Network.getNetworkStateAsync().catch(() => null);
  return state?.isConnected === false || state?.isInternetReachable === false;
}

const kindForStatus = (status: number): ApiErrorKind =>
  ({ 401: 'signedOut', 403: 'notAllowed', 404: 'notFound', 417: 'invalid', 429: 'tooMany' } as const)[
    status as 401
  ] ?? 'failed';

type Params = Record<string, string | number | undefined>;

const encode = (params: Params) =>
  Object.entries(params)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join('&');

type Request = {
  method: string;
  params: Params;
  verb: 'GET' | 'POST';
  /** Signed-in calls send the token, and a 401 signs the phone out. */
  signedIn: boolean;
  signal?: AbortSignal;
};

async function call<T>({ method, params, verb, signedIn, signal }: Request): Promise<T> {
  const token = currentToken();
  if (signedIn && !token) throw new ApiError('signedOut');

  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, TIMEOUT_MS);
  signal?.addEventListener('abort', abort);

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (signedIn && token) headers.Authorization = `Bearer ${token}`;
  const query = encode(params);
  let url = `${BASE_URL}/api/method/${method}`;
  let body: string | undefined;
  if (verb === 'GET') {
    url += query ? `?${query}` : '';
  } else {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = query;
  }

  try {
    const response = await fetch(url, { method: verb, headers, body, signal: controller.signal });
    const json: unknown = await response.json().catch(() => null);

    if (response.ok && json && typeof json === 'object' && 'message' in json) {
      return json.message as T;
    }
    const kind = kindForStatus(response.status);
    if (kind === 'signedOut' && signedIn) await clearSession();
    throw new ApiError(kind, readServerMessage(json));
  } catch (error) {
    if (error instanceof ApiError || signal?.aborted) throw error;
    throw new ApiError((await isOffline()) ? 'offline' : 'failed');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

/** Calls a Frappe GET method as the signed-in user and returns its `message`. */
export const apiGet = <T>(method: string, params: Params, signal?: AbortSignal) =>
  call<T>({ method, params, verb: 'GET', signedIn: true, signal });

/** Calls a Frappe POST method as the signed-in user. */
export const apiPost = <T>(method: string, params: Params) =>
  call<T>({ method, params, verb: 'POST', signedIn: true });

/** Calls a Frappe POST method that needs no sign in, such as sign in itself. */
export const guestPost = <T>(method: string, params: Params) =>
  call<T>({ method, params, verb: 'POST', signedIn: false });

/** Turns a Frappe file path into something an image can load. Only private files get the token. */
export function fileSource(path: string | null): ImageSource | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return { uri: path };
  const uri = `${BASE_URL}/${encodeURI(path.replace(/^\/+/, ''))}`;
  const token = currentToken();
  return path.startsWith('/private/') && token
    ? { uri, headers: { Authorization: `Bearer ${token}` } }
    : { uri };
}
