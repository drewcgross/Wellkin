import { coreCatalogue, createTextRenderer, PaceBasis, UnitSystem } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { trainingMessages } from "../../../messages.ts";
import type { Targets } from "../../routine/targets.ts";
import {
  inReserve,
  kilograms,
  meters,
  minutes,
  reps,
  seconds,
  secondsPerKilometer,
  setting,
  toFailure,
} from "../../seed/routine-steps.ts";
import { DistanceScale } from "../../vocabulary/exercise-terms.ts";
import { estimateText } from "./estimate-text.ts";
import { type TargetContext, targetCell, targetsText } from "./target-text.ts";

const text = createTextRenderer({ bundled: { ...coreCatalogue, ...trainingMessages } });

const context = (over: Partial<TargetContext> = {}): TargetContext => ({
  distanceScale: DistanceScale.Long,
  paceBasis: PaceBasis.KilometerOrMile,
  inSeries: false,
  unitSystem: UnitSystem.Metric,
  text,
  ...over,
});
// No-break spaces and word joiners keep a value whole; the expectations read as a person sees them.
const plain = (shown: string) => shown.replaceAll("\u00a0", " ").replaceAll("\u2060", "");
const shown = (targets: Targets, over?: Partial<TargetContext>) =>
  plain(targetsText(targets, context(over)));

describe("targets on one line", () => {
  test("a fixed value, a range and one rep", () => {
    expect(shown({ repetitions: reps(8) })).toBe("8 reps");
    expect(shown({ repetitions: reps(8, 10) })).toBe("8–10 reps");
    expect(shown({ repetitions: reps(1) })).toBe("1 rep");
  });

  test("reps, load and reps in reserve", () => {
    expect(
      shown({ repetitions: reps(5), load: kilograms(82.5), "reps-in-reserve": inReserve(2) }),
    ).toBe("5 reps · 82.5 kg · 2 RIR");
  });

  test("To failure stands in for the reps or the hold", () => {
    expect(shown({ repetitions: toFailure, load: kilograms(70) })).toBe("To failure · 70 kg");
    expect(shown({ hold: toFailure })).toBe("To failure");
  });

  test("distance, then time, then pace", () => {
    expect(shown({ distance: meters(1000), pace: secondsPerKilometer(360, 390) })).toBe(
      "1 km · 6:00–6:30 min/km",
    );
    expect(shown({ duration: minutes(12, 15), pace: secondsPerKilometer(330) })).toBe(
      "12–15 min · 5:30 min/km",
    );
    expect(shown({ hold: seconds(45) })).toBe("0:45");
  });

  test("assistance and a setting", () => {
    expect(shown({ repetitions: reps(8), assistance: kilograms(20) })).toBe(
      "8 reps · 20 kg assistance",
    );
    expect(shown({ setting: setting("Green band") })).toBe("Green band");
  });

  test("no target is empty, and zero is a target", () => {
    expect(shown({})).toBe("");
    expect(shown({ load: kilograms(0) })).toBe("0 kg");
  });
});

describe("units", () => {
  const imperial = { unitSystem: UnitSystem.Imperial };

  test("follow the unit system", () => {
    expect(shown({ load: kilograms(60) }, imperial)).toBe("132.5 lb");
    expect(shown({ distance: meters(1609.344) }, imperial)).toBe("1 mi");
    expect(shown({ pace: secondsPerKilometer(360) }, imperial)).toBe("9:39 min/mi");
  });

  test("a distance keeps the decimals it needs", () => {
    expect(shown({ distance: meters(1250) })).toBe("1.25 km");
    expect(shown({ distance: meters(1000, 1500) })).toBe("1–1.5 km");
  });

  test("a short distance is in meters or yards", () => {
    const rowing = { distanceScale: DistanceScale.Short, paceBasis: PaceBasis.FiveHundredMeters };
    expect(shown({ distance: meters(2000), pace: secondsPerKilometer(260) }, rowing)).toBe(
      "2,000 m · 2:10 min/500 m",
    );
    expect(shown({ distance: meters(18.288) }, { ...rowing, ...imperial })).toBe("20 yd");
  });

  test("a distance in a series is in meters in both unit systems", () => {
    expect(shown({ distance: meters(400) }, { inSeries: true })).toBe("400 m");
    expect(shown({ distance: meters(400) }, { inSeries: true, ...imperial })).toBe("400 m");
  });
});

const cell = (targets: Targets, field: keyof Targets) =>
  plain(targetCell(targets, field, context()) ?? "none");

describe("a target in a table's cell", () => {
  test("leaves out what its column's heading says", () => {
    expect(cell({ repetitions: reps(8, 10) }, "repetitions")).toBe("8–10");
    expect(cell({ load: kilograms(60) }, "load")).toBe("60");
    expect(cell({ "reps-in-reserve": inReserve(2) }, "reps-in-reserve")).toBe("2");
  });

  test("keeps To failure, and has none for no target", () => {
    expect(cell({ repetitions: toFailure }, "repetitions")).toBe("To failure");
    expect(cell({}, "load")).toBe("none");
  });
});

describe("lines wrap between values, never inside one", () => {
  const breakable = / (?!·|$)|(?<!\u2060)–|–(?!\u2060)/;

  test("a range stays whole on a line and in a cell", () => {
    const run = { distance: meters(400), pace: secondsPerKilometer(270, 300) };
    const parts = targetsText(run, context()).split(" · ");
    expect(parts).toHaveLength(2);
    for (const part of parts) expect(part).not.toMatch(breakable);
    expect(targetCell({ repetitions: reps(8, 10) }, "repetitions", context())).not.toMatch(
      breakable,
    );
  });
});

const estimate = (targets: Targets, over?: Partial<TargetContext>) =>
  plain(estimateText(targets, context(over)) ?? "none");

// Ten kilometers at a pace, in seconds per kilometer.
const long = (low: number, high?: number) =>
  estimate({ distance: meters(10_000), pace: secondsPerKilometer(low, high) });

describe("estimates", () => {
  test("a duration reads as the targets' times do", () => {
    const pace = secondsPerKilometer(360, 390);
    expect(estimate({ distance: meters(1000), pace })).toBe("Estimated duration: 6:00–6:30");
    expect(estimate({ distance: meters(1000), pace: secondsPerKilometer(360) })).toBe(
      "Estimated duration: 6 min",
    );
  });

  test("from an hour up it reads in hours and minutes", () => {
    expect(long(450)).toBe("Estimated duration: 1 h 15 min");
    expect(long(360)).toBe("Estimated duration: 1 h");
    expect(long(330, 450)).toBe("Estimated duration: 55 min–1 h 15 min");
    expect(long(450, 451)).toBe("Estimated duration: 1 h 15 min");
  });

  test("a distance has one decimal, in the user's units", () => {
    const run = { duration: minutes(12, 15), pace: secondsPerKilometer(330, 360) };
    expect(estimate(run)).toBe("Estimated distance: 2.0–2.7 km");
    expect(estimate(run, { unitSystem: UnitSystem.Imperial })).toBe(
      "Estimated distance: 1.2–1.7 mi",
    );
    expect(estimate({ duration: minutes(12), pace: secondsPerKilometer(359, 360) })).toBe(
      "Estimated distance: 2.0 km",
    );
  });

  test("where distances are in meters it is a whole number of them", () => {
    const row = { duration: minutes(2), pace: secondsPerKilometer(290) };
    expect(estimate(row, { inSeries: true })).toBe("Estimated distance: 414 m");
  });

  test("there is none to show without a pace", () => {
    expect(estimate({ distance: meters(1000) })).toBe("none");
  });
});
