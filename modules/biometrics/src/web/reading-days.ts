import { instantAt, plainDateIn } from "@wellkin/core";
import type { Reading } from "./display.ts";

/** A `listReadings` call for one measure: only readings taken before `to`, paged by `cursor`. */
export interface ReadingsRequest {
  to?: string;
  cursor?: string;
  limit: number;
}

type FetchReadings = (
  request: ReadingsRequest,
) => Promise<{ items: Reading[]; nextCursor: string | null }>;

/** The readings taken on one calendar day (`date`, "2026-03-01") in the user's timezone. */
export interface ReadingDay {
  date: string;
  readings: Reading[];
}

/** Newest-first `readings` under the day each was taken in `timeZone`, newest day first. */
export function groupByDay(readings: readonly Reading[], timeZone: string): ReadingDay[] {
  const days: ReadingDay[] = [];
  for (const reading of readings) {
    const date = plainDateIn(new Date(reading.takenAt), timeZone);
    const day = days.at(-1);
    if (day?.date === date) day.readings.push(reading);
    else days.push({ date, readings: [reading] });
  }
  return days;
}

/** Whole days of readings, and where the page after them starts. */
export interface DaysPage {
  /** Newest first; every day present is complete. */
  readings: Reading[];
  /** The start of the oldest day here, as the next page's `before`; null on the last page. */
  before: string | null;
}

const dayOf = (reading: Reading, timeZone: string) =>
  plainDateIn(new Date(reading.takenAt), timeZone);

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
