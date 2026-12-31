// A length of time a field takes: how it is typed, tidied and shown (COPY_VOICE "Lengths of
// time"). Values are the time dimension's canonical unit, milliseconds, always in whole seconds;
// an empty field is `null`, never 0.
import type { Quantity } from "../../units/convert.ts";
import type { UnitOf } from "../../units/dimension.ts";
import type { RenderText } from "../../text/translator.ts";
import { readNumber } from "../../units/typed-number.ts";

/** A length of time, in milliseconds: the time dimension's canonical unit. */
export type Duration = Quantity<UnitOf<"time">>;

/** A range of time, `low` below `high`. Equal ends are a single time. */
export interface TimeRange {
  readonly low: Duration;
  readonly high: Duration;
}

/** A length of time, or a range of them. */
export type TimeValue = Duration | TimeRange;

const MS_PER_SECOND = 1000;

/** `count` whole seconds as a duration. */
export const seconds = (count: number): Duration => ({
  value: Math.round(count) * MS_PER_SECOND,
  unit: "ms",
});

/** A duration in whole seconds, the unit a time field works in. */
export const wholeSeconds = (duration: Duration): number =>
  Math.round(duration.value / MS_PER_SECOND);

/** Whether a time is a range rather than a single length. */
export const isTimeRange = (value: TimeValue): value is TimeRange => "low" in value;

/** What a bare number means in a time field, and how the field shows its time. */
export const TimeKind = {
  /** A length of time in minutes, such as a long activity: `45` is 45 minutes. */
  Minutes: "minutes",
  /** A short length of time, such as a timed hold: `45` is 45 seconds. */
  Seconds: "seconds",
  /** A rest between efforts: 15 or more is seconds, below 15 is minutes. */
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

const END = /^(?<number>\d*:\d{2}(?::\d{2})?|[\d.,]+)\s*(?<unit>[a-z]+)?$/;
const RANGE_SEPARATOR = /\s*(?:-|–|—|\bto\b)\s*/;

/** One end of what was typed: its seconds once known, or a bare number still to be read. */
type End =
  | { readonly seconds: number; readonly colon: true }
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
  const endSeconds = resolveEnds(ends, kind);
  return timeOf(Math.min(...endSeconds), Math.max(...endSeconds));
}

/** Whole seconds `low` to `high` as a time: a single time when they are equal, empty at zero. */
function timeOf(low: number, high: number): TimeEntry {
  if (high <= 0) return { kind: "empty" };
  const time = low === high ? seconds(low) : { low: seconds(low), high: seconds(high) };
  return { kind: "time", time };
}

function readEnd(text: string): End | undefined {
  const match = END.exec(text);
  if (!match?.groups) return undefined;
  const { number = "", unit } = match.groups;
  const unitSeconds = unit === undefined ? undefined : UNIT_SECONDS[unit];
  if (unit !== undefined && unitSeconds === undefined) return undefined;
  if (!number.includes(":")) {
    const bare = readNumber(number);
    return bare === undefined ? undefined : { bare, unit: unitSeconds };
  }
  const fields = number.split(":").map((field) => Number(field || "0"));
  if (fields.slice(1).some((field) => field >= 60)) return undefined;
  // `1:15 h` is hours and minutes; any other colon form ends in seconds.
  if (unitSeconds === 3600 && fields.length === 3) return undefined;
  const scale = unitSeconds === 3600 ? [3600, 60] : fields.length === 3 ? [3600, 60, 1] : [60, 1];
  const total = fields.reduce((sum, field, index) => sum + field * (scale[index] ?? 0), 0);
  return { seconds: total, colon: true };
}

function resolveEnds(ends: readonly End[], kind: TimeKind): number[] {
  // A unit typed once, at either end, covers both: `2-3 min`, `60-90s`.
  const shared = ends.find((end) => "bare" in end && end.unit !== undefined);
  const sharedUnit = shared && "bare" in shared ? shared.unit : undefined;
  const anyColon = ends.some((end) => "colon" in end);
  const bareNumbers = ends.flatMap((end) => ("bare" in end ? [end.bare] : []));
  const bareUnit = anyColon ? 60 : bareNumberUnit(Math.max(...bareNumbers), kind);
  return ends.map((end) =>
    "seconds" in end ? end.seconds : Math.round(end.bare * (end.unit ?? sharedUnit ?? bareUnit)),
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
export function formatTime(value: TimeValue | null, kind: TimeKind, text: RenderText): string {
  if (value === null) return "";
  const colonOnly = kind === TimeKind.Pace;
  if (!isTimeRange(value)) {
    const total = wholeSeconds(value);
    return !colonOnly && isWholeMinutes(total)
      ? text({ key: "core.time.minutes", values: { minutes: String(total / 60) } })
      : colonForm(total);
  }
  const [low, high] = [wholeSeconds(value.low), wholeSeconds(value.high)];
  if (!colonOnly && isWholeMinutes(low) && isWholeMinutes(high)) {
    return text({
      key: "core.time.minutesRange",
      values: { low: String(low / 60), high: String(high / 60) },
    });
  }
  return text({ key: "core.time.range", values: { low: colonForm(low), high: colonForm(high) } });
}

const isWholeMinutes = (total: number) => total % 60 === 0;

// Not the units library's clock form: a target stays in minutes past an hour (`75:30`).
function colonForm(total: number): string {
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** How much one press of plus or minus changes a time. */
export const TIME_STEP: Duration = seconds(15);

/**
 * One press of plus (`1`) or minus (`-1`): `TIME_STEP` more or less, a range moving as a whole.
 * Never below zero; reaching zero empties the field. Plus on an empty field starts at one step.
 */
export function stepTime(value: TimeValue | null, direction: 1 | -1): TimeValue | null {
  const step = direction * wholeSeconds(TIME_STEP);
  const [low, high] =
    value === null
      ? [0, 0]
      : isTimeRange(value)
        ? [wholeSeconds(value.low), wholeSeconds(value.high)]
        : [wholeSeconds(value), wholeSeconds(value)];
  const entry = timeOf(Math.max(0, low + step), high + step);
  return entry.kind === "time" ? entry.time : null;
}

/** Whether two times, either possibly empty, are the same. */
export function sameTime(a: TimeValue | null, b: TimeValue | null): boolean {
  if (a === null || b === null) return a === b;
  if (isTimeRange(a) !== isTimeRange(b)) return false;
  if (isTimeRange(a) && isTimeRange(b)) {
    return a.low.value === b.low.value && a.high.value === b.high.value;
  }
  return !isTimeRange(a) && !isTimeRange(b) && a.value === b.value;
}
