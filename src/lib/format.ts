import { moneyFormat } from './moneyFormat';

type Style = { group: string; decimal: string; indian: boolean };

/** Separators and grouping from Frappe's pattern: "#,###.##", "#.###,##", "# ###.##", "#,##,###.##" ... */
function styleOf(pattern: string, decimals: number): Style {
  const indian = pattern.startsWith('#,##,###');
  const decimal = decimals > 0 ? pattern.charAt(pattern.length - decimals - 1) : '.';
  const body = decimals > 0 ? pattern.slice(0, pattern.length - decimals - 1) : pattern;
  const firstGap = body.slice(1).search(/[^#]/);
  const group = firstGap >= 0 ? (body.slice(1 + firstGap).match(/^[^#]+/)?.[0] ?? ',') : '';
  return { group, decimal, indian };
}

function groupDigits(digits: string, style: Style) {
  if (!style.group) return digits;
  if (style.indian) {
    const head = digits.slice(0, -3);
    const tail = digits.slice(-3);
    return head ? `${head.replace(/\B(?=(\d{2})+$)/g, style.group)}${style.group}${tail}` : tail;
  }
  return digits.replace(/\B(?=(\d{3})+$)/g, style.group);
}

const currentStyle = () => {
  const f = moneyFormat();
  return styleOf(f.number_format, f.decimals);
};

/** A whole number with the company's grouping: 12,400 or 12.400 or 12,34,567. */
export const formatCount = (count: number) => {
  const sign = count < 0 ? '-' : '';
  return `${sign}${groupDigits(String(Math.round(Math.abs(count))), currentStyle())}`;
};

function number(amount: number, decimals: number, style: Style) {
  const [whole, fraction = ''] = Math.abs(amount).toFixed(decimals).split('.');
  const grouped = groupDigits(whole, style);
  // Whole amounts drop their zeros: 12,400 rather than 12,400.00.
  return fraction && /[^0]/.test(fraction) ? `${grouped}${style.decimal}${fraction}` : grouped;
}

function withSymbol(text: string, negative: boolean, currency?: string | null) {
  const f = moneyFormat();
  const sign = negative ? '-' : '';
  // An amount in another currency than the company's is written with its code: USD 1,200.
  if (currency && f.currency && currency !== f.currency) return `${sign}${currency} ${text}`;
  if (!f.symbol) return `${sign}${text}`;
  if (f.symbol_on_right) return `${sign}${text} ${f.symbol}`;
  // Letter symbols get a space (AED 1,200, CHF 50); signs like ₹ $ € sit close.
  return `${sign}${f.symbol}${/[A-Za-z]$/.test(f.symbol) ? ' ' : ''}${text}`;
}

/** An amount in the company's currency and number format: ₹12,400, $1,500.50, 1.500,50 €. */
export function formatMoney(amount: number, currency?: string | null) {
  const f = moneyFormat();
  return withSymbol(number(amount, f.decimals, currentStyle()), amount < 0, currency);
}

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${formatCount(count)} ${count === 1 ? one : many}`;

/** Short amounts for tiles: 1.13 L / 2.4 Cr with Indian grouping, else 12.4K / 1.2M / 3B. */
export function formatShortMoney(amount: number, currency?: string | null) {
  const size = Math.abs(amount);
  const style = currentStyle();
  const trim = (value: number) => {
    const text = value.toFixed(2).replace(/\.?0+$/, '');
    return style.decimal === '.' ? text : text.replace('.', style.decimal);
  };
  const steps: [number, string][] = style.indian
    ? [
        [1e7, ' Cr'],
        [1e5, ' L'],
      ]
    : [
        [1e9, 'B'],
        [1e6, 'M'],
        [1e4, 'K'],
      ];
  const step = steps.find(([limit]) => size >= limit);
  if (!step) return formatMoney(Math.round(amount), currency);
  return withSymbol(`${trim(size / step[0])}${step[1]}`, amount < 0, currency);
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
