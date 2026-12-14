import { plainDateIn } from "@wellkin/core";

/** The recordings collected on one day in the user's timezone, as listed. */
export interface RecordingDay<T> {
  /** The day, `YYYY-MM-DD`. */
  day: string;
  recordings: [T, ...T[]];
}

/**
 * Newest-first `recordings` grouped by the day (in `timeZone`) each was collected, keeping their
 * order. A day split across pages joins up as the later page arrives.
 */
export function recordingDays<T extends { takenAt: string }>(
  recordings: readonly T[],
  timeZone: string,
): RecordingDay<T>[] {
  const days: RecordingDay<T>[] = [];
  for (const recording of recordings) {
    const day = plainDateIn(new Date(recording.takenAt), timeZone);
    const last = days.at(-1);
    if (last?.day === day) last.recordings.push(recording);
    else days.push({ day, recordings: [recording] });
  }
  return days;
}
