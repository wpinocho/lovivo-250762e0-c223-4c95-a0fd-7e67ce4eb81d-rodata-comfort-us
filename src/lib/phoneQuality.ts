/**
 * Phone quality checks for delivery contact.
 *
 * Carriers need a reachable number. Checkout lets placeholders like
 * 5555555555 through, so the thank-you page re-asks when the number is fake.
 */

/** Digits only, with a country prefix removed ONLY when the number is longer
 *  than 10 digits (so a US area code like 520 is never mistaken for +52). */
export function normalizePhoneDigits(phone?: string | null): string {
  let digits = (phone || '').replace(/\D/g, '')
  if (digits.length === 13 && digits.startsWith('521')) digits = digits.slice(3)
  else if (digits.length === 12 && digits.startsWith('52')) digits = digits.slice(2)
  else if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1)
  return digits
}

export function isFakeOrMissingPhone(phone?: string | null): boolean {
  const digits = normalizePhoneDigits(phone)
  if (digits.length < 10) return true
  if (/^(\d)\1+$/.test(digits)) return true
  if (digits === '1234567890' || digits === '0123456789') return true
  return false
}

/** (212) 555-1234 for 10 digits; anything else is returned untouched. */
export function formatPhoneForDisplay(phone?: string | null): string {
  const digits = normalizePhoneDigits(phone)
  if (digits.length !== 10) return phone || ''
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
}