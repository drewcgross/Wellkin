import { describe, expect, test } from "vitest";
import { displayUnit, formatQuantity, unitSymbol } from "../../index.ts";

describe("displayUnit", () => {
  test.each([
    ["mass", "metric", "kg"],
    ["mass", "imperial", "lb"],
    ["length", "metric", "cm"],
    ["length", "imperial", "in"],
    ["percent", "imperial", "percent"],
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
});

describe("unitSymbol", () => {
  test.each([
    ["kg", "kg"],
    ["lb", "lb"],
    ["cm", "cm"],
    ["in", "in"],
    ["percent", "%"],
  ] as const)("writes %s as %s", (unit, symbol) => {
    expect(unitSymbol(unit)).toBe(symbol);
  });
});
