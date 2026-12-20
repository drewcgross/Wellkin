import { instantAt, plainDateIn } from "../time/zoned.ts";

/** The ranges a time-series chart offers (spec #21 "Charting"). Never persisted. */
export const ChartRange = {
  Month: "1M",
  ThreeMonths: "3M",
  Year: "1Y",
  All: "All",
} as const;
export type ChartRange = (typeof ChartRange)[keyof typeof ChartRange];

export const CHART_RANGES: readonly ChartRange[] = Object.values(ChartRange);

/** Every chart opens on 3M and returns to it on each visit. */
export const DEFAULT_CHART_RANGE: ChartRange = ChartRange.ThreeMonths;

const MONTHS_BACK: Record<Exclude<ChartRange, "All">, number> = {
  "1M": 1,
  "3M": 3,
  "1Y": 12,
};

/**
 * The instants a range covers: rolling, ending `now`, starting at the start of the user's day
 * that many calendar months back. `from` is `null` for All, which starts at the first reading.
 */
export function rangeWindow(
  range: ChartRange,
  now: Date,
  timeZone: string,
): { from: Date | null; to: Date } {
  if (range === ChartRange.All) return { from: null, to: now };
  const today = plainDateIn(now, timeZone);
  return { from: instantAt(monthsBefore(today, MONTHS_BACK[range]), "00:00", timeZone), to: now };
}

/** The calendar date `months` before `date`, clamped to the end of a shorter month. */
function monthsBefore(date: string, months: number): string {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  const firstOfTarget = new Date(Date.UTC(year, month - 1 - months, 1));
  const daysInTarget = new Date(
    Date.UTC(firstOfTarget.getUTCFullYear(), firstOfTarget.getUTCMonth() + 1, 0),
  ).getUTCDate();
  firstOfTarget.setUTCDate(Math.min(day, daysInTarget));
  return firstOfTarget.toISOString().slice(0, 10);
}

/** A sparkline always covers this many calendar days (spec #21 "Charting"). */
export const SPARKLINE_DAYS = 90;

/**
 * The instants a sparkline covers: fixed at 90 days, ending `now`, starting at the start of the
 * user's day 90 calendar days back. Stable through the day, so it can key a cached query.
 */
export function sparklineWindow(now: Date, timeZone: string): { from: Date; to: Date } {
  const [year = 0, month = 1, day = 1] = plainDateIn(now, timeZone).split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, day - SPARKLINE_DAYS));
  return { from: instantAt(start.toISOString().slice(0, 10), "00:00", timeZone), to: now };
}

/**
 * Whether a sparkline's window of `points` readings shows a trend: fewer than three draw a dot or a
 * bare segment, which says nothing about one, so a card shows its latest value alone until then.
 */
export const showsTrend = (points: number): boolean => points >= 3;
