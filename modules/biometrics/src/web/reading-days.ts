import { instantAt, plainDateIn } from "@wellkin/core";
import type { Reading } from "./display.ts";

/** A `listReadings` call for one measurement: only readings taken before `to`, paged by `cursor`. */
export interface ReadingsRequest {
  to?: string;
  cursor?: string;
  limit: number;
}

const dayOf = (reading: Reading, timeZone: string) =>
  plainDateIn(new Date(reading.takenAt), timeZone);

type FetchReadings = (
  request: ReadingsRequest,
) => Promise<{ items: Reading[]; nextCursor: string | null }>;

/** A row of the readings table: the reading, and whether its day needs its time to tell it apart. */
export interface ReadingRow {
  reading: Reading;
  /** Its day in the user's timezone has more than one reading. */
  showTime: boolean;
}

/** Newest-first `readings` as rows, timed only on a day (in `timeZone`) with more than one. */
export function readingRows(readings: readonly Reading[], timeZone: string): ReadingRow[] {
  const perDay = new Map<string, number>();
  for (const reading of readings) {
    const day = dayOf(reading, timeZone);
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }
  return readings.map((reading) => ({
    reading,
    showTime: (perDay.get(dayOf(reading, timeZone)) ?? 0) > 1,
  }));
}

/** Whole days of readings, and where the page after them starts. */
export interface DaysPage {
  /** Newest first; every day present is complete. */
  readings: Reading[];
  /** The start of the oldest day here, as the next page's `before`; null on the last page. */
  before: string | null;
}

/**
 * A page of whole days taken before `before` (or ever): about `limit` readings, extended to the
 * end of the oldest day so a day is never split across pages and a day's reading count (which
 * decides whether times are shown) is known.
 */
export async function fetchDays(
  fetchPage: FetchReadings,
  { timeZone, limit, before }: { timeZone: string; limit: number; before?: string | null },
): Promise<DaysPage> {
  const range = before === null || before === undefined ? {} : { to: before };
  const first = await fetchPage({ ...range, limit });
  const readings = [...first.items];
  const oldest = readings.at(-1);
  let cursor = first.nextCursor;
  if (oldest === undefined || cursor === null) return { readings, before: null };
  const oldestDay = dayOf(oldest, timeZone);
  // Bounded by the readings of one day; each call fetches a page of them.
  while (cursor !== null) {
    const page = await fetchPage({ ...range, cursor, limit });
    for (const reading of page.items) {
      if (dayOf(reading, timeZone) !== oldestDay) {
        return { readings, before: instantAt(oldestDay, "00:00", timeZone).toISOString() };
      }
      readings.push(reading);
    }
    cursor = page.nextCursor;
  }
  return { readings, before: null };
}
