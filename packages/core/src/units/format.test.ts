import { describe, expect, test } from "vitest";
import { displayUnit, formatQuantity, unitSymbol } from "../../index.ts";

describe("displayUnit", () => {
  test.each([
    ["mass", "metric", "kg"],
    ["mass", "imperial", "lb"],
    ["length", "metric", "cm"],
    ["length", "imperial", "in"],
    ["percent", "imperial", "percent"],
    ["heart-rate", "metric", "bpm"],
    ["heart-rate", "imperial", "bpm"],
    ["pressure", "metric", "mmHg"],
    ["pressure", "imperial", "mmHg"],
    ["time", "metric", "ms"],
    ["time", "imperial", "ms"],
    ["respiratory-rate", "metric", "breaths-per-min"],
    ["respiratory-rate", "imperial", "breaths-per-min"],
    ["temperature", "metric", "celsius"],
    ["temperature", "imperial", "fahrenheit"],
    ["count", "metric", "count"],
    ["count", "imperial", "count"],
    ["body-mass-index", "metric", "kg-per-m2"],
    ["body-mass-index", "imperial", "kg-per-m2"],
    ["ratio", "metric", "ratio"],
    ["ratio", "imperial", "ratio"],
  ] as const)("shows %s in %s as %s", (dimension, unitSystem, unit) => {
    expect(displayUnit(dimension, unitSystem)).toBe(unit);
  });
});

describe("formatQuantity", () => {
  test("rounds to the display step and keeps its decimals", () => {
    expect(formatQuantity({ value: 82.04, unit: "kg" }, 0.1)).toBe("82.0 kg");
  });

  test("rounds to a quarter step", () => {
    expect(formatQuantity({ value: 32.1, unit: "in" }, 0.25)).toBe("32 in");
    expect(formatQuantity({ value: 32.4, unit: "in" }, 0.25)).toBe("32.5 in");
  });

  test("writes percent with its symbol", () => {
    expect(formatQuantity({ value: 22.46, unit: "percent" }, 0.1)).toBe("22.5%");
  });

  test.each([
    [{ value: 5.04, unit: "km" }, 0.01, "5.04 km"],
    [{ value: 1200, unit: "m" }, 1, "1,200 m"],
    [{ value: 61.4, unit: "bpm" }, 1, "61 bpm"],
    [{ value: 118, unit: "mmHg" }, 1, "118 mmHg"],
    [{ value: 42.5, unit: "ms" }, 1, "43 ms"],
    [{ value: 14, unit: "breaths-per-min" }, 1, "14 breaths/min"],
    [{ value: 36.84, unit: "celsius" }, 0.1, "36.8°C"],
    [{ value: 98.24, unit: "fahrenheit" }, 0.1, "98.2°F"],
    [{ value: 3, unit: "count" }, 1, "3"],
    [{ value: 1200, unit: "count" }, 1, "1,200"],
    [{ value: 7, unit: "scale:0-10" }, 1, "7"],
    [{ value: 24.218, unit: "kg-per-m2" }, 0.1, "24.2"],
    [{ value: 0.4867, unit: "ratio" }, 0.01, "0.49"],
  ] as const)("writes %o at step %d as %s", (quantity, step, text) => {
    expect(formatQuantity(quantity, step)).toBe(text);
  });
});

describe("unitSymbol", () => {
  test.each([
    ["kg", "kg"],
    ["lb", "lb"],
    ["cm", "cm"],
    ["in", "in"],
    ["m", "m"],
    ["km", "km"],
    ["ft", "ft"],
    ["yd", "yd"],
    ["mi", "mi"],
    ["percent", "%"],
    ["bpm", "bpm"],
    ["mmHg", "mmHg"],
    ["ms", "ms"],
    ["breaths-per-min", "breaths/min"],
    ["celsius", "°C"],
    ["fahrenheit", "°F"],
    ["count", ""],
    ["scale:0-10", ""],
    ["kg-per-m2", ""],
    ["ratio", ""],
  ] as const)("writes %s as %s", (unit, symbol) => {
    expect(unitSymbol(unit)).toBe(symbol);
  });
});
