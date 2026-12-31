import type { Quantity } from "@wellkin/core";
import { TargetKind, type Targets } from "./targets.ts";

/** The value a paced effort leaves out, worked out from the other. The ends are equal when nothing it comes from is a range. */
export type Estimate =
  | { field: "duration"; low: Quantity<"ms">; high: Quantity<"ms"> }
  | { field: "distance"; low: Quantity<"m">; high: Quantity<"m"> };

const METERS_PER_KILOMETER = 1000;

/**
 * How long a distance takes at its pace, or how far a duration goes at it: the smallest and the
 * largest result (ROUTINE_EDITOR_DECISIONS.md, Estimates). Not rounded, and never stored. Null
 * without a pace and exactly one of the two, or when any of them can be zero.
 */
export function estimateOf(targets: Targets): Estimate | null {
  const { distance, duration } = targets;
  const pace = endsOf(targets.pace);
  if (pace === null) return null;
  if (distance !== undefined && duration === undefined) {
    const far = endsOf(distance);
    const time = (meters: number, msPerKilometer: number) =>
      ({ value: (meters / METERS_PER_KILOMETER) * msPerKilometer, unit: "ms" }) as const;
    return (
      far && { field: "duration", low: time(far.low, pace.low), high: time(far.high, pace.high) }
    );
  }
  if (duration !== undefined && distance === undefined) {
    const long = endsOf(duration);
    const length = (ms: number, msPerKilometer: number) =>
      ({ value: (ms / msPerKilometer) * METERS_PER_KILOMETER, unit: "m" }) as const;
    // The slowest pace covers the least.
    return (
      long && {
        field: "distance",
        low: length(long.low, pace.high),
        high: length(long.high, pace.low),
      }
    );
  }
  return null;
}

/** A target's lowest and highest values; null when it isn't stated or either is zero. */
function endsOf(target: Targets["distance"] | Targets["duration"] | Targets["pace"]) {
  if (target === undefined) return null;
  const [low, high] =
    target.kind === TargetKind.Fixed
      ? [target.value.value, target.value.value]
      : [target.low.value, target.high.value];
  return low > 0 && high > 0 ? { low, high } : null;
}
