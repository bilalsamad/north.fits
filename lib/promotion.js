export const SALE_CODE = 'NORTH1212';
export const SALE_RATE = 12;
export const SALE_START = Date.parse('2026-12-12T00:00:00+05:00');
export const SALE_END = Date.parse('2026-12-13T00:00:00+05:00');

export function salePhase(now) {
  if (now < SALE_START) return 'upcoming';
  if (now < SALE_END) return 'live';
  return 'ended';
}

export function normalizeCoupon(value) {
  return typeof value === 'string' ? value.trim().toUpperCase() : '';
}

export function couponError(code, now = Date.now()) {
  if (!code) return '';
  if (code !== SALE_CODE) return 'That coupon code is not valid.';
  const phase = salePhase(now);
  if (phase === 'upcoming') return 'The 12.12 coupon is valid from midnight on 12 December, Pakistan time.';
  if (phase === 'ended') return 'The 12.12 coupon has expired.';
  return '';
}

export function couponDiscount(subtotal, code, now = Date.now()) {
  return code && !couponError(code, now) ? Math.round(subtotal * SALE_RATE / 100) : 0;
}
