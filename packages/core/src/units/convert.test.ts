import { describe, expect, test } from "vitest";
import {
  convertDifference,
  convertible,
  convertQuantity,
  dimensionOf,
  scaleBoundsOf,
  scaleUnit,
} from "../../index.ts";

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

  test("converts inches to centimetres using the exact definition", () => {
    expect(convertQuantity({ value: 10, unit: "in" }, "cm")).toEqual({ value: 25.4, unit: "cm" });
  });

  test.each([
    [{ value: 1, unit: "km" }, "m", 1000],
    [{ value: 1, unit: "m" }, "cm", 100],
    [{ value: 1, unit: "mi" }, "m", 1609.344],
    [{ value: 1, unit: "yd" }, "m", 0.9144],
    [{ value: 1, unit: "ft" }, "in", 12],
    [{ value: 1, unit: "mi" }, "yd", 1760],
    [{ value: 5, unit: "km" }, "mi", 3.106855961],
  ] as const)("converts %o to %s by the exact definitions", (quantity, to, value) => {
    expect(convertQuantity(quantity, to).value).toBeCloseTo(value, 9);
  });

  test.each(["m", "km", "yd", "ft", "mi"] as const)(
    "measures distance in %s as a length, and round-trips it through metres",
    (unit) => {
      expect(dimensionOf(unit)).toBe("length");
      const metres = convertQuantity({ value: 42.195, unit }, "m");
      expect(convertQuantity(metres, unit).value).toBeCloseTo(42.195, 10);
    },
  );

  test("refuses to convert between dimensions", () => {
    expect(() => convertQuantity({ value: 1, unit: "kg" }, "cm")).toThrow(
      "Cannot convert kg to cm",
    );
  });

  test("returns the same value when units already match", () => {
    expect(convertQuantity({ value: 70, unit: "kg" }, "kg")).toEqual({ value: 70, unit: "kg" });
  });

  test("converts Celsius to Fahrenheit with the offset", () => {
    expect(convertQuantity({ value: 100, unit: "celsius" }, "fahrenheit")).toEqual({
      value: 212,
      unit: "fahrenheit",
    });
    expect(convertQuantity({ value: -40, unit: "celsius" }, "fahrenheit").value).toBe(-40);
  });

  test("converts Fahrenheit to Celsius with the offset", () => {
    expect(convertQuantity({ value: 32, unit: "fahrenheit" }, "celsius")).toEqual({
      value: 0,
      unit: "celsius",
    });
    expect(convertQuantity({ value: 98.6, unit: "fahrenheit" }, "celsius").value).toBeCloseTo(
      37,
      12,
    );
  });

  test.each([36.6, 37, 38.25, -12.3])(
    "round-trips %d °C through °F without rounding",
    (celsius) => {
      const fahrenheit = convertQuantity({ value: celsius, unit: "celsius" }, "fahrenheit");
      expect(convertQuantity(fahrenheit, "celsius").value).toBeCloseTo(celsius, 12);
    },
  );

  test.each([
    ["bpm", "heart-rate"],
    ["mmHg", "pressure"],
    ["ms", "time"],
    ["breaths-per-min", "respiratory-rate"],
    ["celsius", "temperature"],
    ["fahrenheit", "temperature"],
    ["count", "count"],
    ["kg-per-m2", "body-mass-index"],
    ["ratio", "ratio"],
  ] as const)("knows %s measurements %s", (unit, dimension) => {
    expect(dimensionOf(unit)).toBe(dimension);
    expect(convertQuantity({ value: 61.5, unit }, unit).value).toBe(61.5);
  });

  test("refuses to convert between the new dimensions", () => {
    expect(() => convertQuantity({ value: 60, unit: "bpm" }, "breaths-per-min")).toThrow(
      "Cannot convert bpm to breaths-per-min",
    );
  });
});

describe("convertDifference", () => {
  test("converts a temperature span without the offset", () => {
    expect(convertDifference({ value: 1, unit: "celsius" }, "fahrenheit").value).toBeCloseTo(
      1.8,
      12,
    );
    expect(convertDifference({ value: 9, unit: "fahrenheit" }, "celsius").value).toBe(5);
  });

  test("converts a span of a unit with no offset as a quantity", () => {
    expect(convertDifference({ value: 2, unit: "kg" }, "lb").value).toBeCloseTo(4.409, 3);
  });

  test("refuses to convert between dimensions", () => {
    expect(() => convertDifference({ value: 1, unit: "kg" }, "cm")).toThrow(
      "Cannot convert kg to cm",
    );
  });
});

describe("scale units", () => {
  test("name a scale's bounds, and read them back", () => {
    expect(scaleUnit({ min: 0, max: 10 })).toBe("scale:0-10");
    expect(scaleBoundsOf("scale:1-5")).toEqual({ min: 1, max: 5 });
    expect(scaleBoundsOf("scale:-5-5")).toEqual({ min: -5, max: 5 });
  });

  test.each(["kg", "scale:5-5", "scale:10-0", "scale:0.5-10", "scale:0-10 "])(
    "%j is not a scale's unit",
    (unit) => {
      expect(scaleBoundsOf(unit)).toBeUndefined();
    },
  );

  test("a scale value converts only to its own scale, unchanged", () => {
    expect(convertible("scale:0-10", "scale:0-10")).toBe(true);
    expect(convertQuantity({ value: 7, unit: "scale:0-10" }, "scale:0-10")).toEqual({
      value: 7,
      unit: "scale:0-10",
    });
    expect(convertDifference({ value: 10, unit: "scale:0-10" }, "scale:0-10").value).toBe(10);
  });

  test("never converts between scales, or between a scale and a dimension", () => {
    expect(convertible("scale:0-10", "scale:0-5")).toBe(false);
    expect(convertible("scale:0-10", "count")).toBe(false);
    expect(() => convertQuantity({ value: 3, unit: "scale:0-5" }, "scale:0-10")).toThrow(
      "Cannot convert scale:0-5 to scale:0-10",
    );
    expect(() => convertQuantity({ value: 3, unit: "count" }, "scale:0-10")).toThrow(
      "Cannot convert count to scale:0-10",
    );
    expect(dimensionOf("scale:0-10")).toBeUndefined();
  });
});
