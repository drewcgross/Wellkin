import { Dimension, quantityDisplay, UnitSystem } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { amountRule, parseAmount, shownLimits } from "./amount-text.ts";

const fixed = (low: number) => ({ kind: "amount", low, high: null });

describe("an amount as typed", () => {
  test.each([
    ["10", fixed(10)],
    [" 7,5 kg", fixed(7.5)],
    [".5", fixed(0.5)],
    ["1,000", fixed(1000)],
    ["1,500-2,000", { kind: "amount", low: 1500, high: 2000 }],
    ["1,000,5", { kind: "unreadable" }],
    ["8-12", { kind: "amount", low: 8, high: 12 }],
    ["8 – 12 kg", { kind: "amount", low: 8, high: 12 }],
    ["12 to 8", { kind: "amount", low: 8, high: 12 }],
    ["8-8", fixed(8)],
    ["", { kind: "empty" }],
    ["  ", { kind: "empty" }],
    ["ten", { kind: "unreadable" }],
    ["-5", { kind: "unreadable" }],
    ["8-10-12", { kind: "unreadable" }],
    ["1.2.3", { kind: "unreadable" }],
    ["8 lb", { kind: "unreadable" }],
  ])("%j", (typed, read) => {
    expect(parseAmount(typed, "kg")).toEqual(read);
  });

  test("keeps the field's limits, at either end of a range", () => {
    const reps = { limits: { min: 0, max: 10_000 }, whole: true };
    expect(amountRule([8, 12], reps)).toBeUndefined();
    expect(amountRule([8, 12.5], reps)).toBe("not_whole_number");
    expect(amountRule([8, 20_000], reps)).toBe("outside_limits");
  });

  test("says the limits in the unit on screen, as numbers that can be entered", () => {
    const pounds = quantityDisplay(
      { dimension: Dimension.Mass, precision: { kg: 0.25, lb: 0.5 } },
      UnitSystem.Imperial,
    );
    // 1,000 kg is 2,204.62 lb.
    expect(shownLimits({ min: 0, max: 1000 }, "kg", pounds)).toEqual({ min: 0, max: 2204 });
  });
});
