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

  test("falls back to a 0.1 step when the unit declares none", () => {
    expect(quantityDisplay({ dimension: "length", precision: {} }, "metric").step).toBe(0.1);
  });
});
