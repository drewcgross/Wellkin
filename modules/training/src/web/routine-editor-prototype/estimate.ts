/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). The value pace gives with distance or duration: text, never a field. For a
// range it shows the smallest and largest possible result; distances round to one decimal place.
import type { Exercise, GoBy, Prescription } from "./model.ts";
import { formatEstimate, parseTime, speakEstimate } from "./time.ts";

export type Units = "metric" | "imperial";

const METERS = { km: 1000, mi: 1609.344, m: 1 } as const;

/** The unit a distance is typed in: meters for a track or a series' short repeats and swims. */
export function distanceUnit(
  exercise: Exercise,
  units: Units,
  inSeries: boolean,
): "km" | "mi" | "m" {
  if (exercise.paceBasis === "100m" || exercise.paceBasis === "500m") return "m";
  if (exercise.trackDistance || inSeries) return "m";
  return units === "imperial" ? "mi" : "km";
}

/** The distance pace is per, in meters, and how its unit reads. */
export function paceUnit(exercise: Exercise, units: Units): { meters: number; label: string } {
  if (exercise.paceBasis === "100m") return { meters: 100, label: "min/100 m" };
  if (exercise.paceBasis === "500m") return { meters: 500, label: "min/500 m" };
  return units === "imperial"
    ? { meters: METERS.mi, label: "min/mi" }
    : { meters: METERS.km, label: "min/km" };
}

const parseDistance = (text: string): { min: number; max: number } | null => {
  const ends = text
    .trim()
    .split(/\s*[–-]\s*/)
    .map(Number);
  if (ends.some((n) => !Number.isFinite(n) || n <= 0) || ends.length > 2) return null;
  return { min: Math.min(...ends), max: Math.max(...ends) };
};

export interface Estimate {
  text: string;
  spoken: string;
}

/** The estimate a cardio prescription shows, or null while pace or the other value is missing. */
export function estimate(
  exercise: Exercise,
  p: Prescription,
  goBy: GoBy,
  units: Units,
  inSeries: boolean,
): Estimate | null {
  const pace = parseTime(p.pace, "minutes");
  if (!pace) return null;
  const per = paceUnit(exercise, units);
  if (goBy === "distance") {
    const distance = parseDistance(p.distance);
    if (!distance) return null;
    const meters = METERS[distanceUnit(exercise, units, inSeries)];
    const seconds = {
      min: Math.round(((distance.min * meters) / per.meters) * pace.min),
      max: Math.round(((distance.max * meters) / per.meters) * pace.max),
    };
    return {
      text: `Estimated duration: ${formatEstimate(seconds)}`,
      spoken: `Estimated duration: ${speakEstimate(seconds)}`,
    };
  }
  const duration = parseTime(p.duration, inSeries ? "split" : "minutes");
  if (!duration) return null;
  const unit = units === "imperial" ? "mi" : "km";
  const toUnit = (seconds: number, paceSeconds: number) =>
    ((seconds / paceSeconds) * per.meters) / METERS[unit];
  // The most distance is the longest time at the fastest pace.
  const low = toUnit(duration.min, pace.max).toFixed(1);
  const high = toUnit(duration.max, pace.min).toFixed(1);
  const word = unit === "km" ? "kilometres" : "miles";
  return {
    text: `Estimated distance: ${low === high ? low : `${low}–${high}`} ${unit}`,
    spoken: `Estimated distance: ${low === high ? low : `${low} to ${high}`} ${word}`,
  };
}
