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
