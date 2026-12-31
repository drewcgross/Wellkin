import { describe, expect, test } from "vitest";
import { type Pace, PaceBasis, paceDisplay, UnitSystem } from "../../index.ts";

const { Metric, Imperial } = UnitSystem;
const SECOND = 1000;
const pace = (value: number): Pace => ({ value, unit: "ms-per-km" });

describe("a pace is shown per the distance its basis and the user's unit system name", () => {
  test.each([
    [PaceBasis.KilometerOrMile, Metric, "min/km"],
    [PaceBasis.KilometerOrMile, Imperial, "min/mi"],
    [PaceBasis.FiveHundredMeters, Metric, "min/500 m"],
    [PaceBasis.FiveHundredMeters, Imperial, "min/500 m"],
    [PaceBasis.HundredMetersOrYards, Metric, "min/100 m"],
    [PaceBasis.HundredMetersOrYards, Imperial, "min/100 yd"],
  ])("%s, %s: %s", (basis, unitSystem, symbol) => {
    expect(paceDisplay(basis, unitSystem).symbol).toBe(symbol);
  });
});

// 6:00 per km: 360 s × 1.609344 a mile, × 0.5 per 500 m, × 0.1 per 100 m, × 0.09144 per 100 yd.
test.each([
  [PaceBasis.KilometerOrMile, Metric, 360_000],
  [PaceBasis.KilometerOrMile, Imperial, 579_363.84],
  [PaceBasis.FiveHundredMeters, Metric, 180_000],
  [PaceBasis.HundredMetersOrYards, Metric, 36_000],
  [PaceBasis.HundredMetersOrYards, Imperial, 32_918.4],
])("6:00 per km, %s in %s, takes %d ms", (basis, unitSystem, ms) => {
  const shown = paceDisplay(basis, unitSystem);
  expect(shown.timeOf(pace(360_000)).unit).toBe("ms");
  expect(shown.timeOf(pace(360_000)).value).toBeCloseTo(ms, 6);
  expect(shown.paceOf({ value: ms, unit: "ms" }).unit).toBe("ms-per-km");
  expect(shown.paceOf({ value: ms, unit: "ms" }).value).toBeCloseTo(360_000, 6);
});

describe("every whole second up to an hour survives being stored, however often", () => {
  const shownAs = Object.values(PaceBasis).flatMap((basis) =>
    Object.values(UnitSystem).map((unitSystem) => [basis, unitSystem] as const),
  );
  test.each(shownAs)("%s, %s", (basis, unitSystem) => {
    const shown = paceDisplay(basis, unitSystem);
    const drifted: number[] = [];
    for (let seconds = 1; seconds <= 3600; seconds++) {
      let stored = shown.paceOf({ value: seconds * SECOND, unit: "ms" });
      for (let save = 0; save < 10; save++) stored = shown.paceOf(shown.timeOf(stored));
      if (Math.abs(shown.timeOf(stored).value - seconds * SECOND) > 1e-6) drifted.push(seconds);
    }
    expect(drifted).toEqual([]);
  });
});
