import { describe, expect, test } from "vitest";
import { convertQuantity } from "../../index.ts";

describe("convertQuantity", () => {
  test("converts pounds to kilograms using the exact definition", () => {
    expect(convertQuantity({ value: 1, unit: "lb" }, "kg")).toEqual({
      value: 0.45359237,
      unit: "kg",
    });
  });

  test("converts kilograms to pounds", () => {
    expect(convertQuantity({ value: 82, unit: "kg" }, "lb").value).toBeCloseTo(180.779, 3);
  });

  test("round-trips without drift beyond floating-point precision", () => {
    const back = convertQuantity(convertQuantity({ value: 73.4, unit: "kg" }, "lb"), "kg");
    expect(back.value).toBeCloseTo(73.4, 10);
  });

  test("returns the same value when units already match", () => {
    expect(convertQuantity({ value: 70, unit: "kg" }, "kg")).toEqual({ value: 70, unit: "kg" });
  });
});
