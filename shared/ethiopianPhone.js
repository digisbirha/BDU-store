export const ETHIOPIAN_PHONE_ERROR_MESSAGE =
  'Please enter a valid Ethiopian mobile number (e.g., +251912345678 or 0912345678).';

const ETHIOPIAN_PHONE_PATTERN = /^(?:(?:\+251|0)[79]\d{8})$/;

export const normalizeEthiopianPhone = (value) =>
  typeof value === 'string' ? value.trim() : '';

export const canonicalizeEthiopianPhone = (value) => {
  const normalized = normalizeEthiopianPhone(value);
  return /^0[79]\d{8}$/.test(normalized) ? `+251${normalized.slice(1)}` : normalized;
};

export const getEthiopianPhoneVariants = (value) => {
  const canonical = canonicalizeEthiopianPhone(value);
  if (!isValidEthiopianPhone(canonical)) return canonical ? [canonical] : [];
  return [canonical, `0${canonical.slice(4)}`];
};

export const isValidEthiopianPhone = (value) =>
  typeof value === 'string' && ETHIOPIAN_PHONE_PATTERN.test(value.trim());

export const validateEthiopianPhone = (value, { required = false } = {}) => {
  if (
    !required &&
    (value === undefined || value === null || (typeof value === 'string' && !value.trim()))
  ) {
    return '';
  }
  return isValidEthiopianPhone(value) ? '' : ETHIOPIAN_PHONE_ERROR_MESSAGE;
};
