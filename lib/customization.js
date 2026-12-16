export const PRINT_FEE = 250;
export const MAX_REFERENCE_BYTES = 1024 * 1024;
export const MAX_ORDER_REFERENCE_LENGTH = 3_000_000;
export const REFERENCE_ACCEPT = 'image/jpeg,image/png,image/webp';
const referencePattern = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

export function isPrintReference(value) {
  return typeof value === 'string' && value.length <= Math.ceil(MAX_REFERENCE_BYTES / 3) * 4 + 32
    && referencePattern.test(value);
}

export function customizationTotal(items) {
  return items.reduce((total, item) => total + (item.customizationFee || 0) * item.qty, 0);
}
