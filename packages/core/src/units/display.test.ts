import { describe, expect, test } from "vitest";
import { quantityDisplay } from "../../index.ts";

describe("quantityDisplay", () => {
  const weight = { dimension: "mass", precision: { kg: 0.1, lb: 0.2 } } as const;

  test("shows a canonical quantity in the user's unit, at that unit's step", () => {
    const display = quantityDisplay(weight, "imperial");
    expect(display.unit).toBe("lb");
    expect(display.step).toBe(0.2);
    expect(display.symbol).toBe("lb");
    expect(display.format({ value: 1, unit: "kg" })).toBe("2.2 lb");
    expect(display.convert({ value: 0.45359237, unit: "kg" })).toBeCloseTo(1, 12);
  });

  test("splits a displayed quantity into its number and unit, and whether a space parts them", () => {
    const display = quantityDisplay(weight, "imperial");
    expect(display.parts({ value: 1, unit: "kg" })).toEqual({
      number: "2.2",
      unit: "lb",
      spaced: true,
    });
    const percent = quantityDisplay({ dimension: "percent", precision: {} }, "metric");
    expect(percent.parts({ value: 22.46, unit: "percent" })).toEqual({
      number: "22.5",
      unit: "%",
      spaced: false,
    });
    const pulse = quantityDisplay({ dimension: "heart-rate", precision: { bpm: 1 } }, "metric");
    expect(pulse.parts({ value: 1200, unit: "bpm" })).toEqual({
      number: "1,200",
      unit: "bpm",
      spaced: true,
    });
    const temperature = quantityDisplay(
      { dimension: "temperature", precision: { celsius: 0.1 } },
      "metric",
    );
    expect(temperature.parts({ value: 36.84, unit: "celsius" })).toEqual({
      number: "36.8",
      unit: "°C",
      spaced: false,
    });
    const scale = quantityDisplay({ dimension: null, canonicalUnit: "scale:0-10" }, "metric");
    expect(scale.parts({ value: 7, unit: "scale:0-10" })).toEqual({
      number: "7",
      unit: "",
      spaced: false,
    });
  });

  test("falls back to a 0.1 step when the unit declares none", () => {
    expect(quantityDisplay({ dimension: "length", precision: {} }, "metric").step).toBe(0.1);
  });

  test("shows a canonical Celsius temperature in Fahrenheit for an imperial user", () => {
    const temperature = {
      dimension: "temperature",
      precision: { celsius: 0.1, fahrenheit: 0.1 },
    } as const;
    const display = quantityDisplay(temperature, "imperial");
    expect(display.unit).toBe("fahrenheit");
    expect(display.symbol).toBe("°F");
    expect(display.convert({ value: 37, unit: "celsius" })).toBeCloseTo(98.6, 12);
    expect(display.format({ value: 37, unit: "celsius" })).toBe("98.6°F");
  });

  test("shows a canonical Celsius temperature unchanged for a metric user", () => {
    const temperature = {
      dimension: "temperature",
      precision: { celsius: 0.1, fahrenheit: 0.1 },
    } as const;
    const display = quantityDisplay(temperature, "metric");
    expect(display.symbol).toBe("°C");
    expect(display.convert({ value: 36.95, unit: "celsius" })).toBe(36.95);
    expect(display.format({ value: 36.95, unit: "celsius" })).toBe("37.0°C");
  });

  test("shows a heart rate in bpm whatever the unit system", () => {
    const heartRate = { dimension: "heart-rate", precision: { bpm: 1 } } as const;
    for (const unitSystem of ["metric", "imperial"] as const) {
      const display = quantityDisplay(heartRate, unitSystem);
      expect(display.format({ value: 58, unit: "bpm" })).toBe("58 bpm");
      expect(display.step).toBe(1);
    }
  });

  test("shows a scale's values in its own unit, as whole numbers, with its bounds", () => {
    const display = quantityDisplay({ dimension: null, canonicalUnit: "scale:0-10" }, "imperial");
    expect(display.unit).toBe("scale:0-10");
    expect(display.step).toBe(1);
    expect(display.symbol).toBe("");
    expect(display.bounds).toEqual({ min: 0, max: 10 });
    expect(display.convert({ value: 7, unit: "scale:0-10" })).toBe(7);
    expect(display.format({ value: 7, unit: "scale:0-10" })).toBe("7");
  });

  test("shows a length in centimetres or inches unless the spec names its display units", () => {
    const girth = { dimension: "length", precision: { cm: 0.1, in: 0.25 } } as const;
    expect(quantityDisplay(girth, "metric").format({ value: 81.26, unit: "cm" })).toBe("81.3 cm");
    expect(quantityDisplay(girth, "imperial").format({ value: 81.28, unit: "cm" })).toBe("32 in");
  });

  test.each([
    ["metric", "km", "5.00 km"],
    ["imperial", "mi", "3.11 mi"],
  ] as const)("a long distance shows in %s as %s", (unitSystem, unit, text) => {
    const run = {
      dimension: "length",
      precision: { km: 0.01, mi: 0.01 },
      displayUnits: { metric: "km", imperial: "mi" },
    } as const;
    const display = quantityDisplay(run, unitSystem);
    expect(display.unit).toBe(unit);
    expect(display.step).toBe(0.01);
    expect(display.format({ value: 5000, unit: "m" })).toBe(text);
  });

  test.each([
    ["metric", "m", "400 m"],
    ["imperial", "yd", "437 yd"],
  ] as const)("a short distance shows in %s as %s", (unitSystem, unit, text) => {
    const sprint = {
      dimension: "length",
      precision: { m: 1, yd: 1 },
      displayUnits: { metric: "m", imperial: "yd" },
    } as const;
    const display = quantityDisplay(sprint, unitSystem);
    expect(display.unit).toBe(unit);
    expect(display.format({ value: 400, unit: "m" })).toBe(text);
  });

  test("refuses display units of another dimension", () => {
    const spec = {
      dimension: "length",
      precision: {},
      displayUnits: { metric: "kg", imperial: "lb" },
    } as const;
    expect(() => quantityDisplay(spec, "metric")).toThrow("kg is not a unit of length");
  });

  test("a quantity has no bounds", () => {
    expect(quantityDisplay({ dimension: "mass", precision: {} }, "metric").bounds).toBeNull();
  });
});
