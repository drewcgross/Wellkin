/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). Reading and showing the lengths of time a routine's fields hold, by
// COPY_VOICE.md (Lengths of time). Stands in until core's time field lands; then this re-exports it.

/**
 * What a bare number means in a field: minutes, seconds, or seconds from 15 up. A pace reads bare
 * numbers as minutes and always shows the colon form: `6` → `6:00`, never `6 min`.
 */
export type BareNumber = "minutes" | "seconds" | "split" | "pace";

export interface TimeRange {
  /** Seconds. */
  min: number;
  max: number;
}

const part = (text: string): number | null => {
  const t = text.trim().toLowerCase();
  let m = /^(\d+):([0-5]\d):([0-5]\d)$/.exec(t);
  if (m) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  m = /^(\d+):([0-5]\d)(?:\s*(?:min|m|minutes?))?$/.exec(t);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  m = /^(\d+(?:\.\d+)?)\s*(min|m|minutes?)$/.exec(t);
  if (m) return Math.round(Number(m[1]) * 60);
  m = /^(\d+(?:\.\d+)?)\s*(s|sec|seconds?)$/.exec(t);
  if (m) return Math.round(Number(m[1]));
  m = /^(\d+)\s*h(?:\s*(\d+)\s*(?:min|m)?)?$/.exec(t);
  if (m) return Number(m[1]) * 3600 + Number(m[2] ?? 0) * 60;
  return null;
};

/**
 * Reads a time or a range, or null when the text is not one. Empty text is undefined: no value,
 * never an error. A bare number reads by `bare`; in a range the larger number decides.
 */
export function parseTime(text: string, bare: BareNumber = "split"): TimeRange | null | undefined {
  const t = text.trim();
  if (!t) return undefined;
  const ends = t.split(/(?:\s*[–-]\s*|\s+to\s+)(?=\d)/i);
  if (ends.length > 2) return null;
  // A unit at the end of a range applies to both ends: "2–3 min".
  const unit = /\s*(min|m|minutes?|s|sec|seconds?)$/i.exec(ends.at(-1)!)?.[0] ?? "";
  const bareNumbers = ends.map((e) => /^\d+(?:\.\d+)?$/.test(e.trim()));
  const largest = Math.max(...ends.map((e) => Number.parseFloat(e) || 0));
  const bareUnit =
    bare === "minutes" || bare === "pace"
      ? " min"
      : bare === "seconds"
        ? " s"
        : largest >= 15
          ? " s"
          : " min";
  const values = ends.map((e, i) => part(bareNumbers[i] ? e + (unit || bareUnit) : e));
  if (values.some((v) => v === null)) return null;
  const [a, b = a] = values as number[];
  return { min: Math.min(a!, b!), max: Math.max(a!, b!) };
}

const one = (seconds: number, colon: boolean) =>
  colon || seconds % 60 !== 0
    ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
    : `${seconds / 60} min`;

/** How a time shows in a field and in text; `colon` keeps whole minutes as `6:00` (a pace). */
export function formatTime({ min, max }: TimeRange, colon = false): string {
  if (min === max) return one(min, colon);
  if (!colon && min % 60 === 0 && max % 60 === 0) return `${min / 60}–${max / 60} min`;
  return `${one(min, true)}–${one(max, true)}`;
}

/**
 * Tidies a field's text when the user leaves it; text that is not a time stays as typed, and a
 * time of zero empties the field.
 */
export function tidyTime(text: string, bare: BareNumber = "split"): string {
  const range = parseTime(text, bare);
  if (!range) return text;
  return range.max === 0 ? "" : formatTime(range, bare === "pace");
}

/** An estimate: colon form under an hour, hours and minutes from an hour up. */
export function formatEstimate({ min, max }: TimeRange): string {
  const show = (s: number) =>
    s >= 3600
      ? `${Math.floor(Math.round(s / 60) / 60)} h ${Math.round(s / 60) % 60} min`
      : one(s, true);
  return min === max ? show(min) : `${show(min)}–${show(max)}`;
}

/** The same, for a screen reader: "1 minute 48 seconds to 2 minutes". */
export function speakEstimate({ min, max }: TimeRange): string {
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const say = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return [h && plural(h, "hour"), m && plural(m, "minute"), sec && plural(sec, "second")]
      .filter(Boolean)
      .join(" ");
  };
  return min === max ? say(min) : `${say(min)} to ${say(max)}`;
}

/**
 * A field's time for a screen reader. Minutes past an hour stay minutes, as in the field: "1
 * minute 30 seconds", "75 minutes", "2 to 3 minutes", "1 minute to 1 minute 30 seconds".
 */
export function speakTime({ min, max }: TimeRange): string {
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const say = (s: number) =>
    [Math.floor(s / 60) && plural(Math.floor(s / 60), "minute"), s % 60 && plural(s % 60, "second")]
      .filter(Boolean)
      .join(" ") || "0 seconds";
  if (min === max) return say(min);
  if (min % 60 === 0 && max % 60 === 0) return `${min / 60} to ${plural(max / 60, "minute")}`;
  return `${say(min)} to ${say(max)}`;
}

/** Plus and minus on recovery between rounds: 15 seconds a press, a range as a whole. */
export function stepTime(text: string, by: 15 | -15): string {
  const range = parseTime(text) ?? { min: 0, max: 0 };
  const min = Math.max(0, range.min + by);
  const max = Math.max(0, range.max + by);
  return max === 0 ? "" : formatTime({ min, max });
}
