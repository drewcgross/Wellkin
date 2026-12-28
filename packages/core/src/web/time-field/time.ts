// A routine target's length of time: how it is typed, tidied and shown (COPY_VOICE "Lengths of
// time"). Values are whole seconds; an empty field is `null`, never 0.

/** A range of time in whole seconds, `low` below `high`. Equal ends are a single time. */
export interface TimeRange {
  readonly low: number;
  readonly high: number;
}

/** A length of time in whole seconds, or a range of them. */
export type TimeValue = number | TimeRange;

/** What a bare number means in a time field, and how the field shows its time. */
export const TimeKind = {
  /** Warm-up, cooldown, cardio outside a series: `45` is 45 minutes. */
  Minutes: "minutes",
  /** A timed hold, such as a plank: `45` is 45 seconds. */
  Seconds: "seconds",
  /** Rest, recovery, cardio inside a series: 15 or more is seconds, below 15 is minutes. */
  Recovery: "recovery",
  /** Minutes per distance: always the colon form (`6:00`, never `6 min`); `6` is 6 minutes. */
  Pace: "pace",
} as const;

export type TimeKind = (typeof TimeKind)[keyof typeof TimeKind];

/** What a field's text reads as: empty, a time, or text that isn't a time. */
export type TimeEntry =
  | { readonly kind: "empty" }
  | { readonly kind: "time"; readonly time: TimeValue }
  | { readonly kind: "not-a-time" };

/** How much one press of plus or minus changes a time. */
export const TIME_STEP_SECONDS = 15;

// Below this, a bare number in a recovery field is minutes; from it, seconds.
const RECOVERY_SECONDS_FROM = 15;

const UNIT_SECONDS: Readonly<Record<string, number>> = {
  h: 3600,
  hr: 3600,
  hrs: 3600,
  hour: 3600,
  hours: 3600,
  m: 60,
  min: 60,
  mins: 60,
  minute: 60,
  minutes: 60,
  s: 1,
  sec: 1,
  secs: 1,
  second: 1,
  seconds: 1,
};

const END = /^(?<number>\d+(?:[.,]\d+)?|[.,]\d+|\d*:\d{2}(?::\d{2})?)\s*(?<unit>[a-z]+)?$/;
const RANGE_SEPARATOR = /\s*(?:-|–|—|\bto\b)\s*/;

/** One end of what was typed: its seconds once known, or a bare number still to be read. */
type End =
  | { readonly seconds: number; readonly colon: boolean }
  | { readonly bare: number; readonly unit: number | undefined };

/**
 * Reads typed text as a time. A number with no unit is read by `kind`; in a range the larger
 * number decides for both ends, and if either end has a colon, bare numbers are minutes. Ends
 * come back in order, and a total of zero is empty.
 */
export function parseTime(text: string, kind: TimeKind): TimeEntry {
  const typed = text.trim().toLowerCase().replace(/\s+/g, " ");
  if (typed === "") return { kind: "empty" };
  const parts = typed.split(RANGE_SEPARATOR);
  if (parts.length > 2) return { kind: "not-a-time" };
  const ends = parts.map(readEnd).filter((end) => end !== undefined);
  if (ends.length < parts.length) return { kind: "not-a-time" };
  const seconds = resolveEnds(ends, kind);
  const low = Math.min(...seconds);
  const high = Math.max(...seconds);
  if (high === 0) return { kind: "empty" };
  return { kind: "time", time: low === high ? low : { low, high } };
}

function readEnd(text: string): End | undefined {
  const match = END.exec(text);
  if (!match?.groups) return undefined;
  const { number = "", unit } = match.groups;
  const unitSeconds = unit === undefined ? undefined : UNIT_SECONDS[unit];
  if (unit !== undefined && unitSeconds === undefined) return undefined;
  if (!number.includes(":")) {
    return { bare: Number(number.replace(",", ".")), unit: unitSeconds };
  }
  const fields = number.split(":").map((field) => Number(field || "0"));
  if (fields.slice(1).some((field) => field >= 60)) return undefined;
  // `1:15 h` is hours and minutes; any other colon form ends in seconds.
  const scale = unitSeconds === 3600 ? [3600, 60] : fields.length === 3 ? [3600, 60, 1] : [60, 1];
  if (unitSeconds === 3600 && fields.length === 3) return undefined;
  const seconds = fields.reduce((total, field, index) => total + field * (scale[index] ?? 0), 0);
  return { seconds, colon: true };
}

function resolveEnds(ends: readonly End[], kind: TimeKind): number[] {
  // A unit typed once, at either end, covers both: `2-3 min`, `60-90s`.
  const sharedUnit = ends.find((end) => "bare" in end && end.unit !== undefined);
  const shared = sharedUnit && "bare" in sharedUnit ? sharedUnit.unit : undefined;
  const anyColon = ends.some((end) => "colon" in end);
  const bareNumbers = ends.flatMap((end) => ("bare" in end ? [end.bare] : []));
  const bareUnit = anyColon ? 60 : bareNumberUnit(Math.max(...bareNumbers), kind);
  return ends.map((end) =>
    "seconds" in end ? end.seconds : Math.round(end.bare * (end.unit ?? shared ?? bareUnit)),
  );
}

function bareNumberUnit(largest: number, kind: TimeKind): number {
  if (kind === TimeKind.Seconds) return 1;
  if (kind === TimeKind.Recovery) return largest >= RECOVERY_SECONDS_FROM ? 1 : 60;
  return 60;
}

/**
 * Shows a time as COPY_VOICE writes it: `5 min`, `1:30`, `0:45`, `2–3 min`, `1:00–1:30`, and
 * minutes past an hour (`75 min`). Pace is always the colon form. Empty shows as `""`; the field
 * shows its muted `–` placeholder instead.
 */
export function formatTime(value: TimeValue | null, kind: TimeKind): string {
  if (value === null) return "";
  const colonOnly = kind === TimeKind.Pace;
  if (typeof value === "number") {
    return !colonOnly && isWholeMinutes(value) ? `${value / 60} min` : colonForm(value);
  }
  if (!colonOnly && isWholeMinutes(value.low) && isWholeMinutes(value.high)) {
    return `${value.low / 60}–${value.high / 60} min`;
  }
  return `${colonForm(value.low)}–${colonForm(value.high)}`;
}

const isWholeMinutes = (seconds: number) => seconds % 60 === 0;

function colonForm(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * One press of plus (`1`) or minus (`-1`): 15 seconds more or less, a range moving as a whole.
 * Never below zero; reaching zero empties the field. Plus on an empty field starts at 0:15.
 */
export function stepTime(value: TimeValue | null, direction: 1 | -1): TimeValue | null {
  const step = direction * TIME_STEP_SECONDS;
  if (value === null) return direction === 1 ? step : null;
  if (typeof value === "number") return value + step > 0 ? value + step : null;
  const high = value.high + step;
  if (high <= 0) return null;
  const low = Math.max(0, value.low + step);
  return low === high ? low : { low, high };
}

/** Whether two times, either possibly empty, are the same. */
export function sameTime(a: TimeValue | null, b: TimeValue | null): boolean {
  if (a === null || b === null || typeof a === "number" || typeof b === "number") return a === b;
  return a.low === b.low && a.high === b.high;
}
