import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';

const TOKEN_KEY = 'session_token';
const PROFILE_KEY = 'session_profile';
const DEVICE_KEY = 'device_id';

/** Who is signed in, as the login API returned it. Kept small: secure storage values are limited in size. */
export type Profile = {
  user: string;
  full_name: string | null;
  email: string | null;
  sales_person: string | null;
};

export type SessionStatus = 'loading' | 'signedIn' | 'signedOut';

type State = { status: SessionStatus; token: string | null; profile: Profile | null };

let state: State = { status: 'loading', token: null, profile: null };
const listeners = new Set<() => void>();

function setState(next: State) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The current session; screens re-render when it changes. */
export function useSession() {
  return useSyncExternalStore(subscribe, () => state);
}

// Android can lose the key that unlocks secure storage. That simply means signing in again.
const read = (key: string) => SecureStore.getItemAsync(key).catch(() => null);

/** Reads the saved session once, when the app opens. */
export async function restoreSession() {
  const [token, profileText] = await Promise.all([read(TOKEN_KEY), read(PROFILE_KEY)]);
  let profile: Profile | null = null;
  try {
    profile = profileText ? (JSON.parse(profileText) as Profile) : null;
  } catch {
    profile = null;
  }
  setState(token ? { status: 'signedIn', token, profile } : { status: 'signedOut', token: null, profile: null });
}

export async function saveSession(token: string, profile: Profile) {
  await Promise.all([
    SecureStore.setItemAsync(TOKEN_KEY, token),
    SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify(profile)),
  ]).catch(() => undefined); // Still signed in for this run of the app if saving fails.
  setState({ status: 'signedIn', token, profile });
}

/** Forgets the token on this phone. The sign in screen takes over. */
export async function clearSession() {
  setState({ status: 'signedOut', token: null, profile: null });
  await Promise.all([
    SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined),
    SecureStore.deleteItemAsync(PROFILE_KEY).catch(() => undefined),
  ]);
}

/** The token in memory, for API calls and image headers. */
export const currentToken = () => state.token;

/**
 * One ID per install, sent with every sign in. The server keeps one session per device and
 * signs out the oldest device after five, so the ID must not change between sign ins.
 */
export async function deviceId(): Promise<string> {
  const saved = await read(DEVICE_KEY);
  if (saved) return saved;
  // Only needs to be unique, not secret, so Math.random is enough and needs no native module.
  const id = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
  await SecureStore.setItemAsync(DEVICE_KEY, id).catch(() => undefined);
  return id;
}
