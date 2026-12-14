import { describe, expect, test } from "vitest";
import { scaleAxis, timeDomain, valueAxis } from "./axis.ts";

describe("valueAxis", () => {
  test("pads the data's min and max by about 10% and is never zero-based", () => {
    const axis = valueAxis([80, 90], { minSpan: 2 });
    expect(axis.domain[0]).toBeCloseTo(79);
    expect(axis.domain[1]).toBeCloseTo(91);
  });

  test("ticks are round numbers inside the domain", () => {
    expect(valueAxis([80, 90], { minSpan: 2 }).ticks).toEqual([80, 85, 90]);
    expect(valueAxis([21.3, 23.9], { minSpan: 1 }).ticks).toEqual([22, 23, 24]);
  });

  test("ticks carry no floating-point noise", () => {
    expect(valueAxis([0.1, 0.7], { minSpan: 0.1 }).ticks).toEqual([0.2, 0.4, 0.6]);
  });

  test("a spread narrower than the minimum span is widened to it, centred on the data", () => {
    const axis = valueAxis([82, 82.5], { minSpan: 2 });
    expect(axis.domain[0]).toBeCloseTo(81.25);
    expect(axis.domain[1]).toBeCloseTo(83.25);
  });

  test("a single value sits in the middle of the minimum span", () => {
    const axis = valueAxis([82.4], { minSpan: 2 });
    expect(axis.domain[0]).toBeCloseTo(81.4);
    expect(axis.domain[1]).toBeCloseTo(83.4);
    expect(axis.ticks).toEqual([81.5, 82, 82.5, 83]);
  });

  test("throws without values: an empty chart has no axes", () => {
    expect(() => valueAxis([], { minSpan: 2 })).toThrow("No values to scale");
  });
});

describe("scaleAxis", () => {
  test("is fixed to the scale's bounds, with whole-number ticks", () => {
    expect(scaleAxis(0, 10)).toEqual({ domain: [0, 10], ticks: [0, 2, 4, 6, 8, 10] });
    expect(scaleAxis(1, 5)).toEqual({ domain: [1, 5], ticks: [1, 2, 3, 4, 5] });
  });

  test("always ticks both bounds, even off the step", () => {
    expect(scaleAxis(1, 10).ticks).toEqual([1, 2, 4, 6, 8, 10]);
    expect(scaleAxis(-3, 3).ticks).toEqual([-3, -2, 0, 2, 3]);
  });
});

describe("timeDomain", () => {
  const march = Date.parse("2026-03-01T00:00:00Z");
  const now = Date.parse("2026-03-31T12:00:00Z");

  test("spans the range when it has a start", () => {
    expect(timeDomain([Date.parse("2026-03-10T08:00:00Z")], march, now)).toEqual([march, now]);
  });

  test("All starts at the first reading", () => {
    const first = Date.parse("2025-06-01T08:00:00Z");
    expect(timeDomain([first, Date.parse("2026-01-01T08:00:00Z")], null, now)).toEqual([
      first,
      now,
    ]);
  });

  test("a lone reading taken now still gets a day either side", () => {
    const day = 24 * 60 * 60 * 1000;
    expect(timeDomain([now], null, now)).toEqual([now - day, now + day]);
  });
});
