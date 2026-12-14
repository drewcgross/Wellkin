import { describe, expect, test } from "vitest";
import { isWholeUnit, ValueRule, valueViolation } from "./value-check.ts";

describe("isWholeUnit", () => {
  test.each([
    ["scale:0-10", true],
    ["scale:-5-5", true],
    ["count", true],
    ["kg", false],
    ["percent", false],
  ])("%s → %s", (unit, whole) => {
    expect(isWholeUnit(unit)).toBe(whole);
  });
});

describe("valueViolation", () => {
  const limits = { min: 0, max: 10 };

  test("accepts a value within limits, either end included", () => {
    expect(valueViolation(0, limits, true)).toBeUndefined();
    expect(valueViolation(10, limits, true)).toBeUndefined();
    expect(valueViolation(4.5, limits, false)).toBeUndefined();
  });

  test("rejects a value outside limits", () => {
    expect(valueViolation(-0.1, limits, false)).toBe(ValueRule.OutsideLimits);
    expect(valueViolation(11, limits, true)).toBe(ValueRule.OutsideLimits);
  });

  test("rejects a fraction where values are whole, before checking limits", () => {
    expect(valueViolation(4.5, limits, true)).toBe(ValueRule.NotWholeNumber);
    expect(valueViolation(10.5, limits, true)).toBe(ValueRule.NotWholeNumber);
  });

  test("checks only wholeness when there are no limits", () => {
    expect(valueViolation(1e9, null, false)).toBeUndefined();
    expect(valueViolation(1.5, null, true)).toBe(ValueRule.NotWholeNumber);
  });
});
