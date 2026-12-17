import { LOCALE } from "../text/locale.ts";
import { plainDateIn } from "./zoned.ts";

/** How a user's dates are written. It never changes what is recorded. */
export const DateFormat = {
  /** "Dec 16, 2026", "Dec 16" in the current year. */
  MonthFirst: "month-first",
  /** "16 Dec 2026", "16 Dec" in the current year. */
  DayFirst: "day-first",
  /** "2026-12-16", always with the year. */
  Iso: "iso",
} as const;
export type DateFormat = (typeof DateFormat)[keyof typeof DateFormat];

/** How a user's times of day are written: "7:15 PM" or "19:15". */
export const TimeFormat = { TwelveHour: "12h", TwentyFourHour: "24h" } as const;
export type TimeFormat = (typeof TimeFormat)[keyof typeof TimeFormat];

/** The day a user's week starts on. Stored for weekly views; nothing reads it yet. */
export const Weekday = {
  Monday: "monday",
  Tuesday: "tuesday",
  Wednesday: "wednesday",
  Thursday: "thursday",
  Friday: "friday",
  Saturday: "saturday",
  Sunday: "sunday",
} as const;
export type Weekday = (typeof Weekday)[keyof typeof Weekday];

/** What writing a date needs: the user's calendar and date format. */
export interface DateDisplay {
  /** IANA timezone name; it decides which day an instant falls on. */
  timeZone: string;
  dateFormat: DateFormat;
}

/** What writing a time of day needs: the user's clock and time format. */
export interface TimeDisplay {
  /** IANA timezone name. */
  timeZone: string;
  timeFormat: TimeFormat;
}

/** What writing dates and times needs: the user's calendar, clock and formats. */
export type DateTimeDisplay = DateDisplay & TimeDisplay;

// Formatted by hand from the calendar date, so the day-first and ISO orders do not depend on
// another locale's data (en-GB writes "Sept").
const RANGE_SEPARATOR = " – ";

const monthName = (month: number) =>
  new Intl.DateTimeFormat(LOCALE, { month: "short", timeZone: "UTC" }).format(
    Date.UTC(2000, month - 1, 1),
  );

/** `instant`'s calendar date in `prefs`' format, with or without its year. */
function writeDate(instant: Date, prefs: DateDisplay, withYear: boolean): string {
  const date = plainDateIn(instant, prefs.timeZone);
  if (prefs.dateFormat === DateFormat.Iso) return date;
  // plainDateIn's "YYYY-MM-DD".
  const year = date.slice(0, 4);
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  if (prefs.dateFormat === DateFormat.DayFirst) {
    return withYear ? `${day} ${monthName(month)} ${year}` : `${day} ${monthName(month)}`;
  }
  return withYear ? `${monthName(month)} ${day}, ${year}` : `${monthName(month)} ${day}`;
}

const yearIn = (instant: Date, timeZone: string) => plainDateIn(instant, timeZone).slice(0, 4);

/** Whether every date falls in `now`'s year on `timeZone`'s calendar. */
const allInYearOf = (dates: readonly Date[], timeZone: string, now: Date) =>
  dates.every((date) => yearIn(date, timeZone) === yearIn(now, timeZone));

/** A date for display, with its year ("Mar 1, 2026"), on the user's calendar. */
export function formatDate(instant: Date, prefs: DateDisplay): string {
  return writeDate(instant, prefs, true);
}

/**
 * A date for display on the user's calendar, its year written only when it is not the current
 * year as of `now` ("Dec 14" this year, "Dec 14, 2025" before). ISO always writes the year.
 */
export function formatDateAsOf(instant: Date, prefs: DateDisplay, now: Date): string {
  return writeDate(instant, prefs, !allInYearOf([instant], prefs.timeZone, now));
}

/** A date for a chart axis: never a year, except in ISO, which always writes one. */
export function formatShortDate(instant: Date, prefs: DateDisplay): string {
  return writeDate(instant, prefs, false);
}

/**
 * A span of dates for display on the user's calendar ("Feb 1 – Mar 1, 2026"): a year the two
 * share is written once, and a span within one day is that day.
 */
export function formatDateRange(from: Date, to: Date, prefs: DateDisplay): string {
  return writeRange(from, to, prefs, true);
}

/**
 * A span of dates for display, as `formatDateRange`, but with no year when both dates are in the
 * current year as of `now` ("Feb 1 – Mar 1").
 */
export function formatDateRangeAsOf(from: Date, to: Date, prefs: DateDisplay, now: Date): string {
  return writeRange(from, to, prefs, !allInYearOf([from, to], prefs.timeZone, now));
}

function writeRange(from: Date, to: Date, prefs: DateDisplay, withYear: boolean): string {
  const { timeZone } = prefs;
  if (plainDateIn(from, timeZone) === plainDateIn(to, timeZone)) {
    return writeDate(from, prefs, withYear);
  }
  const sharedYear = yearIn(from, timeZone) === yearIn(to, timeZone);
  const start = writeDate(from, prefs, withYear && !sharedYear);
  return `${start}${RANGE_SEPARATOR}${writeDate(to, prefs, withYear)}`;
}

/** A time of day for display ("7:15 AM" or "07:15"), on the user's clock. */
export function formatTime(instant: Date, prefs: TimeDisplay): string {
  const twelveHour = prefs.timeFormat === TimeFormat.TwelveHour;
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: prefs.timeZone,
    hour: twelveHour ? "numeric" : "2-digit",
    minute: "2-digit",
    hourCycle: twelveHour ? "h12" : "h23",
  }).format(instant);
}
