/** What a quantity measures. Each dimension has a fixed set of units core can convert between. */
export const Dimension = { Mass: "mass", Length: "length", Percent: "percent" } as const;
export type Dimension = (typeof Dimension)[keyof typeof Dimension];

/** The units core supports per dimension (spec #21 "Units library"). */
export const UNITS_BY_DIMENSION = {
  mass: ["kg", "lb"],
  length: ["cm", "in"],
  percent: ["percent"],
} as const satisfies Record<Dimension, readonly string[]>;

export type UnitOf<D extends Dimension> = (typeof UNITS_BY_DIMENSION)[D][number];
export type Unit = UnitOf<Dimension>;
