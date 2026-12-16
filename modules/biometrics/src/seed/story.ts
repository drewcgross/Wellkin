import { instantAt, plainDateIn, type Quantity, seededRandom, seededUuidV7 } from "@wellkin/core";
import type { MeasurementId } from "../catalogue.ts";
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

/** Builds one story: a seeded PRNG, the user's calendar and the readings logged so far. */
export function tellStory({ anchor, timeZone, seed }: StoryContext) {
  const random = seededRandom(seed);
  const today = Date.parse(plainDateIn(anchor, timeZone));
  const readings: SeedReading[] = [];

  /** A UUIDv7 stamped with `at`, its random bits from the story's PRNG. */
  const idAt = (at: Date) => seededUuidV7(at, random);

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
      measurement: MeasurementId,
      entered: Quantity,
      takenAt: Date,
      note: string | null = null,
    ): SeedReading | undefined {
      if (takenAt.getTime() > anchor.getTime()) return undefined;
      const reading: SeedReading = {
        id: idAt(takenAt),
        measurement,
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
