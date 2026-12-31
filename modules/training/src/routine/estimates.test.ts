import { describe, expect, test } from "vitest";
import { meters, minutes, reps, seconds, secondsPerKilometer } from "../seed/routine-steps.ts";
import { estimateOf } from "./estimates.ts";

const ms = (value: number) => ({ value: value * 1000, unit: "ms" });
const m = (value: number) => ({ value: expect.closeTo(value, 6), unit: "m" });

describe("the estimate of what a paced effort leaves out", () => {
  test("a distance at a pace gives its duration", () => {
    expect(estimateOf({ distance: meters(5000), pace: secondsPerKilometer(300) })).toEqual({
      field: "duration",
      low: ms(1500),
      high: ms(1500),
    });
  });

  test("ranges give the shortest and the longest", () => {
    expect(
      estimateOf({ distance: meters(5000, 10_000), pace: secondsPerKilometer(300, 330) }),
    ).toEqual({ field: "duration", low: ms(1500), high: ms(3300) });
  });

  test("a duration at a pace gives its distance: the least at the slowest pace", () => {
    expect(estimateOf({ duration: minutes(12, 15), pace: secondsPerKilometer(300, 360) })).toEqual({
      field: "distance",
      low: m(2000),
      high: m(3000),
    });
  });

  test("there is none without a pace and one of the two", () => {
    expect(estimateOf({ distance: meters(5000) })).toBeNull();
    expect(estimateOf({ pace: secondsPerKilometer(300) })).toBeNull();
    expect(estimateOf({ hold: seconds(30), pace: secondsPerKilometer(300) })).toBeNull();
    expect(estimateOf({ repetitions: reps(8) })).toBeNull();
  });

  test("a pace or an amount of zero estimates nothing", () => {
    expect(estimateOf({ duration: minutes(12), pace: secondsPerKilometer(0) })).toBeNull();
    expect(estimateOf({ duration: minutes(12), pace: secondsPerKilometer(0, 300) })).toBeNull();
    expect(estimateOf({ distance: meters(0), pace: secondsPerKilometer(300) })).toBeNull();
  });
});
