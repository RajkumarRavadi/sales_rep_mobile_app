import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { ApiError, apiPost, guestPost } from '@/lib/api';
import { queryClient } from '@/lib/query';
import { clearSession, deviceId, type Profile, saveSession } from '@/lib/session';

type LoginResponse = Profile & { token: string };

function deviceName() {
  if (Platform.OS === 'android') {
    const { Brand, Model } = Platform.constants;
    return [Brand, Model].filter(Boolean).join(' ') || 'Android phone';
  }
  if (Platform.OS === 'ios') return Platform.constants.interfaceIdiom === 'pad' ? 'iPad' : 'iPhone';
  return 'Phone';
}

const platform = () => (Platform.OS === 'android' ? 'Android' : Platform.OS === 'ios' ? 'iOS' : 'Other');

/**
 * Signs this phone in. `usr` can be the username, email or mobile number.
 * No company step: the server works in the user's default company.
 */
export async function signIn(usr: string, pwd: string) {
  const result = await guestPost<LoginResponse>('sales_rep.api.auth.login', {
    usr,
    pwd,
    device_id: await deviceId(),
    device_name: deviceName(),
    platform: platform(),
    app_version: Constants.expoConfig?.version,
  });
  queryClient.clear();
  await saveSession(result.token, {
    user: result.user,
    full_name: result.full_name,
    email: result.email,
    sales_person: result.sales_person,
  });
}

/** Signs this phone out on the server, then forgets the token even if the server could not be reached. */
export async function signOut() {
  await apiPost('sales_rep.api.auth.logout', {}).catch(() => undefined);
  await clearSession();
  queryClient.clear();
}

/**
 * Asks ERPNext to email a reset link. ERPNext answers 404 for an unknown account; that is
 * treated as sent, so the screen never tells strangers which accounts exist.
 */
export async function sendResetLink(email: string) {
  try {
    await guestPost('frappe.core.doctype.user.user.reset_password', { user: email });
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'notFound') return;
    throw error;
  }
}

/** Words for a failed sign in. The server's own message is used when it sent one. */
export function signInProblem(error: unknown) {
  if (!(error instanceof ApiError)) return 'Something went wrong. Try again.';
  switch (error.kind) {
    case 'offline':
      return 'No internet. Check your connection and try again.';
    case 'tooMany':
      return 'Too many tries. Wait a few minutes, then try again.';
    case 'signedOut':
      return error.serverMessage ?? 'Wrong username or password.';
    case 'notAllowed':
      return error.serverMessage ?? 'This account cannot use the Sales Rep app. Ask your manager.';
    default:
      return error.serverMessage ?? 'Something went wrong. Try again.';
  }
}
