/** What a quantity measures. Each dimension has a fixed set of units core can convert between. */
export const Dimension = {
  Mass: "mass",
  Length: "length",
  Percent: "percent",
  HeartRate: "heart-rate",
  Pressure: "pressure",
  Time: "time",
  RespiratoryRate: "respiratory-rate",
  Temperature: "temperature",
  /** A unitless number of things; never negative. */
  Count: "count",
} as const;
export type Dimension = (typeof Dimension)[keyof typeof Dimension];

/** The units core supports per dimension (spec #21 "Units library", spec #51). */
export const UNITS_BY_DIMENSION = {
  mass: ["kg", "lb"],
  length: ["cm", "in"],
  percent: ["percent"],
  "heart-rate": ["bpm"],
  pressure: ["mmHg"],
  time: ["ms"],
  "respiratory-rate": ["breaths-per-min"],
  temperature: ["celsius", "fahrenheit"],
  count: ["count"],
} as const satisfies Record<Dimension, readonly string[]>;

export type UnitOf<D extends Dimension> = (typeof UNITS_BY_DIMENSION)[D][number];
export type Unit = UnitOf<Dimension>;
