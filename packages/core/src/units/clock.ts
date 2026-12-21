// Clock-style durations for the `time` dimension: `m:ss` under an hour, `h:mm:ss` from an hour
// up. Written the same in every unit system. Values are milliseconds, the dimension's unit.

const MS_PER_SECOND = 1000;
const SECONDS_PER_HOUR = 3600;

const twoDigits = (n: number) => String(n).padStart(2, "0");

/**
 * A duration for display ("0:45", "59:59", "1:00:00"), rounded to the nearest second. Never apply
 * to a value that is stored. Throws a `RangeError` for a negative or non-finite duration.
 */
export function formatClockDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) throw new RangeError(`${ms} ms is not a duration`);
  const total = Math.round(ms / MS_PER_SECOND);
  const hours = Math.floor(total / SECONDS_PER_HOUR);
  const minutes = Math.floor((total % SECONDS_PER_HOUR) / 60);
  const seconds = total % 60;
  return hours > 0
    ? `${hours}:${twoDigits(minutes)}:${twoDigits(seconds)}`
    : `${minutes}:${twoDigits(seconds)}`;
}

const CLOCK = /^(?:(\d+):([0-5]\d)|(\d+)):([0-5]\d)$/;

/**
 * The milliseconds a clock-style duration names: `m:ss` (minutes may pass 59) or `h:mm:ss`.
 * `undefined` for anything else, including a negative duration.
 */
export function parseClockDuration(text: string): number | undefined {
  const match = CLOCK.exec(text.trim());
  if (!match) return undefined;
  const [, hours, minutesOfHour, minutes, seconds] = match;
  const totalMinutes =
    hours === undefined ? Number(minutes) : Number(hours) * 60 + Number(minutesOfHour);
  return (totalMinutes * 60 + Number(seconds)) * MS_PER_SECOND;
}
