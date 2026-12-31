import type { UnitSystem } from "../user/user.ts";
import { convertQuantity, type Quantity } from "./convert.ts";
import type { UnitOf } from "./dimension.ts";
import { unitSymbol } from "./format.ts";

/** The one unit a pace is stored in, whatever distance it is shown per. */
export const CANONICAL_PACE_UNIT = "ms-per-km";

/** Time per distance, in the canonical unit. A faster pace is a smaller value. */
export type Pace = Quantity<typeof CANONICAL_PACE_UNIT>;

/** A range of pace, `low` (the faster end) below `high`. */
export interface PaceRange {
  readonly low: Pace;
  readonly high: Pace;
}

/** A pace, or a range of them. */
export type PaceValue = Pace | PaceRange;

/** The distance a pace is shown per. What is paced decides, so the caller says which. */
export const PaceBasis = {
  /** Per kilometer or mile, by the user's unit system. */
  KilometerOrMile: "kilometer-or-mile",
  /** Per 500 m in either unit system, as rowing is paced. */
  FiveHundredMeters: "500-meters",
  /** Per 100 m or 100 yd, by the user's unit system, as swimming is paced. */
  HundredMetersOrYards: "100-meters-or-yards",
} as const;
export type PaceBasis = (typeof PaceBasis)[keyof typeof PaceBasis];

/** A distance a pace is shown per. */
export type PaceDistance = Quantity<"km" | "mi" | "m" | "yd">;

const DISTANCES: Record<PaceBasis, Record<UnitSystem, PaceDistance>> = {
  "kilometer-or-mile": { metric: { value: 1, unit: "km" }, imperial: { value: 1, unit: "mi" } },
  "500-meters": { metric: { value: 500, unit: "m" }, imperial: { value: 500, unit: "m" } },
  "100-meters-or-yards": {
    metric: { value: 100, unit: "m" },
    imperial: { value: 100, unit: "yd" },
  },
};

/**
 * How a user with `unitSystem` sees and enters a pace on `basis`: the distance it is per, its
 * symbol ("min/km", "min/500 m"), and conversions between a stored pace and the time that
 * distance takes. Neither conversion rounds; only what is shown is rounded.
 */
export function paceDisplay(basis: PaceBasis, unitSystem: UnitSystem) {
  const distance = DISTANCES[basis][unitSystem];
  const kilometers = convertQuantity(distance, "km").value;
  const count = distance.value === 1 ? "" : `${distance.value} `;
  return {
    distance,
    symbol: `min/${count}${unitSymbol(distance.unit)}`,
    /** The time `distance` takes at `pace`. */
    timeOf: (pace: Pace): Quantity<UnitOf<"time">> => ({
      value: pace.value * kilometers,
      unit: "ms",
    }),
    /** The pace that covers `distance` in `time`, to store. */
    paceOf: (time: Quantity<UnitOf<"time">>): Pace => ({
      value: time.value / kilometers,
      unit: CANONICAL_PACE_UNIT,
    }),
  };
}
export type PaceDisplay = ReturnType<typeof paceDisplay>;
