import { LOCALE } from "../text/locale.ts";

const PLAIN_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const PLAIN_TIME = /^(\d{2}):(\d{2})$/;

/** Spec #21: a reading given a date but no time is taken at 12:00 in the user's timezone. */
const DATE_ONLY_TIME = "12:00";

/** Wall-clock fields of `instant` in `timeZone`, as if they were UTC: the zone's local reading. */
function wallClockMillis(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const field = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  return Date.UTC(
    field("year"),
    field("month") - 1,
    field("day"),
    field("hour"),
    field("minute"),
    field("second"),
  );
}

/** The zone's offset from UTC at `instant`, in milliseconds (positive east of Greenwich). */
function offsetAt(instant: Date, timeZone: string): number {
  const whole = new Date(Math.floor(instant.getTime() / 1000) * 1000);
  return wallClockMillis(whole, timeZone) - whole.getTime();
}

/**
 * The instant a wall-clock `date` ("2026-03-01") and `time` ("07:15") name in `timeZone`. A
 * `null` time means 12:00. A time the clocks skip resolves to the instant after the gap.
 */
export function instantAt(date: string, time: string | null, timeZone: string): Date {
  const day = PLAIN_DATE.exec(date);
  if (!day) throw new Error(`Not a calendar date: ${date}`);
  const clock = PLAIN_TIME.exec(time ?? DATE_ONLY_TIME);
  if (!clock) throw new Error(`Not a time of day: ${time}`);
  const asUtc = Date.UTC(
    Number(day[1]),
    Number(day[2]) - 1,
    Number(day[3]),
    Number(clock[1]),
    Number(clock[2]),
  );
  // The offset at the guess may differ from the offset at the answer across a DST change, so
  // correct once with the offset found at the first estimate.
  const estimate = asUtc - offsetAt(new Date(asUtc), timeZone);
  return new Date(asUtc - offsetAt(new Date(estimate), timeZone));
}

/** The calendar date ("2026-03-01") `instant` falls on in `timeZone`. */
export function plainDateIn(instant: Date, timeZone: string): string {
  return new Date(wallClockMillis(instant, timeZone)).toISOString().slice(0, 10);
}

/** The wall-clock time ("07:15", 24-hour) `instant` shows in `timeZone`, to the minute. */
export function plainTimeIn(instant: Date, timeZone: string): string {
  return new Date(wallClockMillis(instant, timeZone)).toISOString().slice(11, 16);
}

/** A date for display ("Mar 1, 2026"), on the user's calendar. */
export function formatDate(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone, dateStyle: "medium" }).format(instant);
}

/**
 * A span of dates for display ("Feb 1 – Mar 1, 2026"), on the user's calendar: a year the two
 * share is written once, and a span within one day is that day.
 */
export function formatDateRange(from: Date, to: Date, timeZone: string): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone, dateStyle: "medium" }).formatRange(from, to);
}

/** A time of day for display ("7:15 AM"), on the user's clock. */
export function formatTime(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone, timeStyle: "short" }).format(instant);
}
