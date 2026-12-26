import type { ImageSource } from 'expo-image';
import * as Network from 'expo-network';

import { clearToken, currentToken, loadToken } from './session';

const TIMEOUT_MS = 20_000;

function readBaseUrl() {
  const url = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (!url) throw new Error('EXPO_PUBLIC_API_BASE_URL is not set. Copy .env.example to .env.');
  return url.replace(/\/+$/, '');
}
const BASE_URL = readBaseUrl();

export type ApiErrorKind = 'offline' | 'signedOut' | 'notAllowed' | 'failed';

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

type Params = Record<string, string | number | undefined>;

/** Calls a Frappe GET method as the signed-in user and returns its `message`. */
export async function apiGet<T>(method: string, params: Params, signal?: AbortSignal): Promise<T> {
  const token = await loadToken();
  if (!token) throw new ApiError('signedOut');

  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join('&');

  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, TIMEOUT_MS);
  signal?.addEventListener('abort', abort);

  try {
    const response = await fetch(`${BASE_URL}/api/method/${method}?${query}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      signal: controller.signal,
    });
    const body: unknown = await response.json().catch(() => null);

    if (response.ok && body && typeof body === 'object' && 'message' in body) {
      return body.message as T;
    }
    if (response.status === 401) {
      await clearToken();
      throw new ApiError('signedOut', readServerMessage(body));
    }
    throw new ApiError(response.status === 403 ? 'notAllowed' : 'failed', readServerMessage(body));
  } catch (error) {
    if (error instanceof ApiError || signal?.aborted) throw error;
    throw new ApiError((await isOffline()) ? 'offline' : 'failed');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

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
