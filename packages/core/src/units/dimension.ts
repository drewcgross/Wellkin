/** What a quantity measurements. Each dimension has a fixed set of units core can convert between. */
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
  /** Mass per height squared: body mass index, a derived measurement. */
  BodyMassIndex: "body-mass-index",
  /** One length over another, such as waist-to-height: a unitless derived measurement. */
  Ratio: "ratio",
} as const;
export type Dimension = (typeof Dimension)[keyof typeof Dimension];

/** The units core supports per dimension (spec #21 "Units library"). */
export const UNITS_BY_DIMENSION = {
  mass: ["kg", "lb"],
  length: ["cm", "in", "m", "km", "ft", "yd", "mi"],
  percent: ["percent"],
  "heart-rate": ["bpm"],
  pressure: ["mmHg"],
  time: ["ms"],
  "respiratory-rate": ["breaths-per-min"],
  temperature: ["celsius", "fahrenheit"],
  count: ["count"],
  "body-mass-index": ["kg-per-m2"],
  ratio: ["ratio"],
} as const satisfies Record<Dimension, readonly string[]>;

export type UnitOf<D extends Dimension> = (typeof UNITS_BY_DIMENSION)[D][number];
export type Unit = UnitOf<Dimension>;
