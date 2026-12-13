export const isInvalidStr = (val: unknown): boolean => {
  if (val === undefined) return false;
  return typeof val !== 'string' || val.trim().length === 0;
};

export const isInvalidInt = (val: unknown): boolean => {
  if (val === undefined) return false;
  return typeof val !== 'number' || !Number.isInteger(val) || val < 1;
};

export const isInvalidPrice = (val: unknown): boolean => {
  if (val === undefined) return false;
  return typeof val !== 'number' || Number.isNaN(val) || val < 0;
};

export const isInvalidDate = (val: unknown): boolean => {
  if (val === undefined) return false;
  if (typeof val !== 'string' || val.trim().length === 0) return true;
  return Number.isNaN(new Date(val).getTime());
};

export const isInvalidEmail = (val: unknown): boolean => {
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (val === undefined) return false;
  return typeof val !== 'string' || !EMAIL_REGEX.test(val?.trim());
};

