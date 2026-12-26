/** Groups digits the Indian way: 1234567 becomes 12,34,567. */
function groupDigits(digits: string) {
  const head = digits.slice(0, -3);
  const tail = digits.slice(-3);
  return head ? `${head.replace(/\B(?=(\d{2})+$)/g, ',')},${tail}` : tail;
}

export const formatCount = (count: number) => groupDigits(String(count));

/** ₹12,400, or ₹1,500.50 when there are paise. */
export function formatMoney(amount: number) {
  const [rupees, paise] = Math.abs(amount).toFixed(2).split('.');
  return `${amount < 0 ? '-' : ''}₹${groupDigits(rupees)}${paise === '00' ? '' : `.${paise}`}`;
}

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${formatCount(count)} ${count === 1 ? one : many}`;

/** Short amounts for tiles: ₹1.13 L, ₹2.4 Cr; under a lakh the full amount. */
export function formatShortMoney(amount: number) {
  const size = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  const trim = (value: number) => value.toFixed(2).replace(/\.?0+$/, '');
  if (size >= 1e7) return `${sign}₹${trim(size / 1e7)} Cr`;
  if (size >= 1e5) return `${sign}₹${trim(size / 1e5)} L`;
  return formatMoney(Math.round(amount));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "2026-12-26" read as a local date, never shifted by time zone. */
function parseDay(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

/** Whole days from today to the date: negative in the past. */
export const daysFromToday = (iso: string) =>
  Math.round((parseDay(iso).getTime() - startOfToday().getTime()) / 86_400_000);

/** Today, Yesterday, Tomorrow, 28 Nov, or 28 Nov 2025 in another year. */
export function formatDay(iso: string | null) {
  if (!iso) return '';
  const offset = daysFromToday(iso);
  if (offset === 0) return 'Today';
  if (offset === -1) return 'Yesterday';
  if (offset === 1) return 'Tomorrow';
  const date = parseDay(iso);
  const day = `${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return date.getFullYear() === new Date().getFullYear() ? day : `${day} ${date.getFullYear()}`;
}

/** "2026-03" as Mar or March. */
export function formatMonth(key: string, long = false) {
  const month = Number(key.slice(5, 7)) - 1;
  return (long ? MONTH_NAMES : MONTHS)[month] ?? key;
}

/** Digits and a leading plus, for tel: and WhatsApp links. Ten digits get India's code for WhatsApp. */
export const dialNumber = (number: string) => number.replace(/[^\d+]/g, '');
export function whatsappNumber(number: string) {
  const digits = number.replace(/\D/g, '');
  return digits.length === 10 ? `91${digits}` : digits;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Thursday 24 December, with the year when it is not this year. */
export function formatLongDay(iso: string | null) {
  if (!iso) return '';
  const date = parseDay(iso);
  const day = `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`;
  return date.getFullYear() === new Date().getFullYear() ? day : `${day} ${date.getFullYear()}`;
}
