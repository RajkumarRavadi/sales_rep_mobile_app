import * as SecureStore from 'expo-secure-store';

/**
 * How money is written for the signed-in company: its currency and number format, from
 * sales_rep.api.settings.get_app_settings. Nothing about a currency is built into the app.
 */
export type MoneyFormat = {
  currency: string;
  symbol: string;
  symbol_on_right: boolean;
  number_format: string;
  decimals: number;
};

const KEY = 'money_format';

/** Until the server has answered once: plain numbers, no symbol. */
export const NEUTRAL: MoneyFormat = { currency: '', symbol: '', symbol_on_right: false, number_format: '#,###.##', decimals: 2 };

let format: MoneyFormat = NEUTRAL;

export const moneyFormat = () => format;

/** Reads the format saved on this phone, so amounts look right from the first screen. */
export async function loadMoneyFormat() {
  try {
    const saved = await SecureStore.getItemAsync(KEY);
    if (saved) format = { ...NEUTRAL, ...(JSON.parse(saved) as MoneyFormat) };
  } catch {
    format = NEUTRAL;
  }
}

/** Uses a new format; true when it differs from the one in use (screens should redraw). */
export function setMoneyFormat(next: MoneyFormat): boolean {
  const changed = JSON.stringify(next) !== JSON.stringify(format);
  format = next;
  if (changed) SecureStore.setItemAsync(KEY, JSON.stringify(next)).catch(() => undefined);
  return changed;
}
