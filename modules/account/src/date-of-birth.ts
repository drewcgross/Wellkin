// A date of birth is a calendar date (YYYY-MM-DD). ISO dates compare correctly as strings. Shared
// by the module's capability, which enforces these rules, and its form, which shows them early.

/** How many years before today a date of birth may be, at most. */
export const DATE_OF_BIRTH_MAX_YEARS = 130;

/** The rules a date of birth keeps, reported on `dateOfBirth` as a `rule_violation`. */
export const DateOfBirthRule = {
  /** After today in the user's timezone. */
  InFuture: "in_future",
  /** More than `DATE_OF_BIRTH_MAX_YEARS` years before today. */
  TooLongAgo: "too_long_ago",
} as const;
export type DateOfBirthRule = (typeof DateOfBirthRule)[keyof typeof DateOfBirthRule];

function yearOf(date: string): number {
  return Number(date.slice(0, 4));
}

/** `today` moved back `years`, keeping its month and day, as an ISO date string. */
function yearsBefore(today: string, years: number): string {
  return `${String(yearOf(today) - years).padStart(4, "0")}${today.slice(4)}`;
}

/** The rule `dateOfBirth` breaks on `today` (the user's calendar date), if any. */
export function dateOfBirthViolation(dateOfBirth: string, today: string): DateOfBirthRule | null {
  if (dateOfBirth > today) return DateOfBirthRule.InFuture;
  if (dateOfBirth < yearsBefore(today, DATE_OF_BIRTH_MAX_YEARS)) return DateOfBirthRule.TooLongAgo;
  return null;
}

/**
 * Whole years from `dateOfBirth` to `today`. Someone born on 29 February turns a year older on
 * 1 March in a year without one.
 */
export function ageOn(dateOfBirth: string, today: string): number {
  const years = yearOf(today) - yearOf(dateOfBirth);
  return today.slice(5) < dateOfBirth.slice(5) ? years - 1 : years;
}
