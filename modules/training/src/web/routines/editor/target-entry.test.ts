import { UnitSystem } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { inReserve, meters, reps, setting } from "../../../seed/routine-steps.ts";
import { DistanceScale } from "../../../vocabulary/exercise-terms.ts";
import { setsEntry, targetEntry } from "./target-entry.ts";

const SHOWN = {
  unitSystem: UnitSystem.Metric,
  distanceScale: DistanceScale.Long,
  inSeries: false,
} as const;
const IMPERIAL = { ...SHOWN, unitSystem: UnitSystem.Imperial };

const read = (
  field: Parameters<typeof targetEntry>[0],
  typed: string,
  shown: Parameters<typeof targetEntry>[1] = SHOWN,
) => {
  const entry = targetEntry(field, shown);
  const result = entry.read(typed);
  return "error" in result ? result.error.key : result.value({});
};

describe("a target as it is typed", () => {
  test("reads a number, a range or nothing", () => {
    expect(read("repetitions", "8")).toEqual({ repetitions: reps(8) });
    expect(read("repetitions", "8 to 10")).toEqual({ repetitions: reps(8, 10) });
    expect(read("reps-in-reserve", "2 rir")).toEqual({ "reps-in-reserve": inReserve(2) });
    expect(read("load", " ")).toEqual({});
    expect(read("setting", " Red band ")).toEqual({ setting: setting("Red band") });
  });

  test("a load typed in pounds is stored in kilograms", () => {
    const loaded = read("load", "100", IMPERIAL);
    expect(loaded).toMatchObject({ load: { kind: "fixed", value: { unit: "kg" } } });
    expect(JSON.stringify(loaded)).toContain("45.359");
  });

  test("a distance is typed in the unit it is shown in, and stored in meters", () => {
    expect(read("distance", "5-10 km")).toEqual({ distance: meters(5000, 10_000) });
    expect(JSON.stringify(read("distance", "3", IMPERIAL))).toContain("4828.03");
    const lengths = { ...IMPERIAL, distanceScale: DistanceScale.Short };
    expect(read("distance", "100", lengths)).toEqual({ distance: meters(91.44) });
    expect(read("distance", "400", { ...IMPERIAL, inSeries: true })).toEqual({
      distance: meters(400),
    });
  });

  test.each([
    ["distance", "far", "number"],
    ["distance", "1001", "bounds"],
    ["repetitions", "eight", "whole"],
    ["repetitions", "2.5", "whole"],
    ["load", "heavy", "number"],
    ["load", "5000", "bounds"],
    ["reps-in-reserve", "12", "count"],
    ["setting", "x".repeat(51), "tooLong"],
  ] as const)("%s can't be %s", (field, typed, why) => {
    expect(read(field, typed)).toBe(`modules.training.routines.editor.invalid.${why}`);
  });

  test("a number of sets is whole, from 1 to 50, and can't be left out", () => {
    expect(setsEntry.read("4")).toEqual({ value: 4 });
    for (const typed of ["", "0", "51", "3-4"]) {
      expect(setsEntry.read(typed)).toMatchObject({
        error: { values: { min: "1", max: "50" } },
      });
    }
  });
});
