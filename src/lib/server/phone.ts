/**
 * Normalise a Bangladesh mobile number to its 11-digit national form
 * (01XXXXXXXXX). Accepts +8801..., 8801..., 01..., and 1... with spaces or dashes.
 * Anything else is returned as bare digits so comparisons still fail safely.
 */
export function normalizeBdPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 13 && digits.startsWith('880')) return `0${digits.slice(3)}`;
  if (digits.length === 10 && digits.startsWith('1')) return `0${digits}`;
  return digits;
}

export function isValidBdMobile(input: string): boolean {
  return /^01[3-9]\d{8}$/.test(normalizeBdPhone(input));
}

export function phonesMatch(a: string, b: string): boolean {
  const na = normalizeBdPhone(a);
  const nb = normalizeBdPhone(b);
  return na.length > 0 && na === nb;
}
