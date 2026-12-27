import { apiGet } from './api';
import { type MoneyFormat, setMoneyFormat } from './moneyFormat';
import { queryClient } from './query';

type AppSettings = MoneyFormat & { company: string | null; country: string | null };

/**
 * Asks the server how money is written for this company (currency, symbol, number format).
 * Called on each start and after sign in; if anything changed, screens load again and redraw.
 */
export async function refreshAppSettings() {
  try {
    const settings = await apiGet<AppSettings>('sales_rep.api.settings.get_app_settings', {});
    const changed = setMoneyFormat({
      currency: settings.currency ?? '',
      symbol: settings.symbol || settings.currency || '',
      symbol_on_right: !!settings.symbol_on_right,
      number_format: settings.number_format || '#,###.##',
      decimals: Number.isFinite(settings.decimals) ? settings.decimals : 2,
    });
    if (changed) queryClient.invalidateQueries();
  } catch {
    // Keep the saved format; the next start tries again.
  }
}
