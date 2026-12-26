import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'session_token';

let token: string | null | undefined;

/**
 * The sign-in token, kept in the phone's secure storage.
 * While developing, `npm run dev:login` can supply one. Release builds never read it.
 */
export async function loadToken(): Promise<string | null> {
  if (token !== undefined) return token;
  // Android can lose the key that unlocks secure storage. That simply means signing in again.
  const stored = await SecureStore.getItemAsync(TOKEN_KEY).catch(() => null);
  const loaded = stored ?? (__DEV__ ? process.env.EXPO_PUBLIC_DEV_TOKEN : undefined) ?? null;
  token = loaded;
  return loaded;
}

/** The token already in memory, for places that cannot wait, such as image headers. */
export const currentToken = () => token ?? null;

export async function clearToken() {
  token = null;
  await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
}
