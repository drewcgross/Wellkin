/** How a user sees and enters measurements. It never changes what is recorded. */
export const UnitSystem = { Metric: "metric", Imperial: "imperial" } as const;
export type UnitSystem = (typeof UnitSystem)[keyof typeof UnitSystem];

export interface User {
  /** UUIDv7. */
  id: string;
  displayName: string;
  unitSystem: UnitSystem;
  /** IANA timezone name, e.g. "Pacific/Auckland"; day boundaries use it. */
  timeZone: string;
  /** Starts at 1 and increments on every change, for `expectedVersion` checks. */
  version: number;
  createdAt: Date;
  updatedAt: Date;
}
