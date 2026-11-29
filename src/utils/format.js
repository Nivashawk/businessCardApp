// Display helpers for money and dates from the API (§1.5 data conventions).

const SYMBOLS = {INR: '₹'};

const groupIndian = intPart => {
  // 1234567 -> 12,34,567
  const s = String(intPart);
  if (s.length <= 3) {
    return s;
  }
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
};

/** formatMoney(588.82) -> "₹588.82", formatMoney(499) -> "₹499" */
export const formatMoney = (amount, currency = 'INR') => {
  const n = Number(amount);
  if (!Number.isFinite(n)) {
    return '';
  }
  const sign = n < 0 ? '−' : '';
  const abs = Math.abs(n);
  const [intPart, dec] = abs.toFixed(2).split('.');
  const symbol = SYMBOLS[currency] ?? `${currency} `;
  const grouped = currency === 'INR' ? groupIndian(intPart) : intPart;
  return `${sign}${symbol}${grouped}${dec === '00' ? '' : `.${dec}`}`;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-27" or "2026-11-27 12:02:26" (UTC) -> "27 Nov 2026" */
export const formatDate = value => {
  if (!value) {
    return '';
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  if (!m) {
    return String(value);
  }
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
};

export const capitalize = s =>
  s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : '';
