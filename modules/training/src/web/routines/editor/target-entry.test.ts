import { UnitSystem } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { inReserve, reps, setting } from "../../../seed/routine-steps.ts";
import { setsEntry, targetEntry } from "./target-entry.ts";

const read = (field: Parameters<typeof targetEntry>[0], typed: string, imperial = false) => {
  const entry = targetEntry(field, imperial ? UnitSystem.Imperial : UnitSystem.Metric);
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
    const loaded = read("load", "100", true);
    expect(loaded).toMatchObject({ load: { kind: "fixed", value: { unit: "kg" } } });
    expect(JSON.stringify(loaded)).toContain("45.359");
  });

  test.each([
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
