import { instantAt, plainDateIn, type Quantity } from "@wellkin/core";
import type { MeasureId } from "../catalogue.ts";
import type { SeedReading } from "./seed-reading.ts";

/** What a reading story is told relative to: the same context always tells the same story. */
export interface StoryContext {
  /** The seed's "now": every reading is taken and changed at or before it. */
  anchor: Date;
  /** The user's timezone: days and times of day are on their calendar. */
  timeZone: string;
  /** Seeds the story's pseudo-random choices; fixed per persona. */
  seed: number;
}

/** A seed builder: the readings one scenario holds. */
export type ReadingStory = (context: StoryContext) => SeedReading[];

const DAY_MS = 86_400_000;

/** Mulberry32: a small, fast PRNG; plenty for plausible noise, and the same on every platform. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Builds one story: a seeded PRNG, the user's calendar and the readings logged so far. */
export function tellStory({ anchor, timeZone, seed }: StoryContext) {
  const random = seededRandom(seed);
  const today = Date.parse(plainDateIn(anchor, timeZone));
  const readings: SeedReading[] = [];

  const hex = (digits: number) =>
    Array.from({ length: digits }, () => Math.floor(random() * 16).toString(16)).join("");
  /** A UUIDv7 stamped with `at`, its random bits from the story's PRNG. */
  const idAt = (at: Date) => {
    const millis = at.getTime().toString(16).padStart(12, "0");
    const variant = (8 + Math.floor(random() * 4)).toString(16);
    return `${millis.slice(0, 8)}-${millis.slice(8)}-7${hex(3)}-${variant}${hex(3)}-${hex(12)}`;
  };

  return {
    random,
    /** A whole number from `min` to `max`, inclusive. */
    between: (min: number, max: number) => min + Math.floor(random() * (max - min + 1)),
    /** The calendar date `daysAgo` days before the anchor's, in the user's timezone. */
    dayAgo: (daysAgo: number) => new Date(today - daysAgo * DAY_MS).toISOString().slice(0, 10),
    /** The instant a wall-clock `date` and `time` ("07:15") name in the user's timezone. */
    at: (date: string, time: string) => instantAt(date, time, timeZone),
    /** `hour`:`minute` as a wall-clock time. */
    time: (hour: number, minute: number) =>
      `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
    /**
     * Logs a reading taken at `takenAt` and logged then, unless that is after the anchor: a
     * story's last day is cut off at the anchor, so any anchor yields readings up to it.
     */
    log(
      measure: MeasureId,
      entered: Quantity,
      takenAt: Date,
      note: string | null = null,
    ): SeedReading | undefined {
      if (takenAt.getTime() > anchor.getTime()) return undefined;
      const reading: SeedReading = {
        id: idAt(takenAt),
        measure,
        entered,
        takenAt,
        note,
        loggedAt: takenAt,
        edits: [],
        deletedAt: null,
      };
      readings.push(reading);
      return reading;
    },
    readings,
  };
}

/** `value` rounded to a multiple of `step`, as a user would type it off a display. */
export function typed(value: number, step: number): number {
  return Number((Math.round(value / step) * step).toFixed(2));
}
