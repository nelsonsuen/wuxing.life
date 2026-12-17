/**
 * Shared 100% English birth-year & calendar-date validation helpers (v6.3.1).
 * Used by both DarkElementHero.astro and ElementCalculator.tsx to replace
 * long descending year dropdowns and locale-leaking native `<input type="date">`.
 */

export const MIN_BIRTH_YEAR = 1900;

export interface BirthYearValidationResult {
  valid: boolean;
  year?: number;
  error?: string;
}

/**
 * Validates a 4-digit Gregorian birth year input between 1900 and `maxYear` (default: current year).
 */
export function validateBirthYear(
  raw: string,
  maxYear: number = new Date().getFullYear()
): BirthYearValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a 4-digit birth year (e.g., 1991).' };
  }
  if (!/^\d{4}$/.test(trimmed)) {
    return {
      valid: false,
      error: `Enter a valid 4-digit year between ${MIN_BIRTH_YEAR} and ${maxYear}.`,
    };
  }
  const year = Number(trimmed);
  if (year < MIN_BIRTH_YEAR || year > maxYear) {
    return {
      valid: false,
      error: `Choose a birth year between ${MIN_BIRTH_YEAR} and ${maxYear}.`,
    };
  }
  return { valid: true, year };
}

export function isValidGregorianDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const probe = new Date(year, month - 1, day);
  return (
    probe.getFullYear() === year &&
    probe.getMonth() === month - 1 &&
    probe.getDate() === day
  );
}
