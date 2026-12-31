import { describe, expect, test } from "vitest";
import { coreCatalogue } from "../../text/core-catalogue.ts";
import { createTextRenderer } from "../../text/translator.ts";
import { type Pace, PaceBasis, paceDisplay, type PaceValue } from "../../units/pace.ts";
import { UnitSystem } from "../../user/user.ts";
import { formatPace, paceAsTime, paceFromTime, spokenPace } from "./pace.ts";
import { seconds } from "./time.ts";

const { Metric, Imperial } = UnitSystem;
const text = createTextRenderer({ bundled: coreCatalogue });

/** `secondsPerKm` as a stored pace. */
const pace = (secondsPerKm: number): Pace => ({ value: secondsPerKm * 1000, unit: "ms-per-km" });
const range = (low: number, high: number): PaceValue => ({ low: pace(low), high: pace(high) });

describe("a pace shows in the colon form with its unit, and is read in words", () => {
  test.each<[PaceValue, PaceBasis, UnitSystem, string, string]>([
    [pace(360), PaceBasis.KilometerOrMile, Metric, "6:00 min/km", "6 minutes per kilometer"],
    [
      range(330, 360),
      PaceBasis.KilometerOrMile,
      Metric,
      "5:30–6:00 min/km",
      "5 minutes 30 seconds to 6 minutes per kilometer",
    ],
    [
      range(300, 360),
      PaceBasis.KilometerOrMile,
      Metric,
      "5:00–6:00 min/km",
      "5 to 6 minutes per kilometer",
    ],
    [
      pace(360),
      PaceBasis.KilometerOrMile,
      Imperial,
      "9:39 min/mi",
      "9 minutes 39 seconds per mile",
    ],
    [
      pace(240),
      PaceBasis.FiveHundredMeters,
      Imperial,
      "2:00 min/500 m",
      "2 minutes per 500 meters",
    ],
    [
      range(1100, 1200),
      PaceBasis.HundredMetersOrYards,
      Metric,
      "1:50–2:00 min/100 m",
      "1 minute 50 seconds to 2 minutes per 100 meters",
    ],
    [
      pace(1200),
      PaceBasis.HundredMetersOrYards,
      Imperial,
      "1:50 min/100 yd",
      "1 minute 50 seconds per 100 yards",
    ],
  ])("%j, %s, %s: %s", (value, basis, unitSystem, shown, spoken) => {
    const display = paceDisplay(basis, unitSystem);
    expect(formatPace(value, display, text)).toBe(shown);
    expect(spokenPace(value, display, text)).toBe(spoken);
  });

  test("an unset pace is empty, with no unit", () => {
    const display = paceDisplay(PaceBasis.KilometerOrMile, Metric);
    expect(formatPace(null, display, text)).toBe("");
    expect(spokenPace(null, display, text)).toBe("");
    expect(paceAsTime(null, display)).toBeNull();
    expect(paceFromTime(null, display)).toBeNull();
  });
});

test("a range whose ends round to the same second shows one pace", () => {
  // 1 s apart per km is 0.09 s apart per 100 yd.
  const display = paceDisplay(PaceBasis.HundredMetersOrYards, Imperial);
  expect(formatPace(range(1200, 1201), display, text)).toBe("1:50 min/100 yd");
});

describe("a typed pace reads back as typed, on every basis and in both unit systems", () => {
  const displays = Object.values(PaceBasis).flatMap((basis) =>
    Object.values(UnitSystem).map((unitSystem) => paceDisplay(basis, unitSystem)),
  );
  test.each(displays)("$symbol", (display) => {
    const typedRange = { low: seconds(451), high: seconds(479) };
    expect(paceAsTime(paceFromTime(seconds(451), display), display)).toEqual(seconds(451));
    expect(paceAsTime(paceFromTime(typedRange, display), display)).toEqual(typedRange);
  });
});
