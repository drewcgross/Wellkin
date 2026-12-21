import { Dimension, UNITS_BY_DIMENSION, displayUnit, UnitSystem } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { biometricsMessages } from "../messages.ts";
import { CUSTOM_DIMENSIONS, CUSTOM_QUANTITIES } from "./custom-quantity.ts";
import { MeasurementRule, measurementTextViolations } from "./measurement-text.ts";

describe("custom quantity measurements", () => {
  test("can be made in every dimension but a derived measurement's, each one named for the form", () => {
    expect(Object.values(Dimension).filter((d) => !CUSTOM_DIMENSIONS.some((c) => c === d))).toEqual(
      [Dimension.BodyMassIndex, Dimension.Ratio],
    );
    expect(Object.keys(CUSTOM_QUANTITIES).toSorted()).toEqual([...CUSTOM_DIMENSIONS].toSorted());
    for (const dimension of CUSTOM_DIMENSIONS) {
      expect(CUSTOM_QUANTITIES[dimension].dimension).toBe(dimension);
      expect(biometricsMessages).toHaveProperty([
        `modules.biometrics.customMeasurement.dimension.${dimension}`,
      ]);
    }
  });

  test("store a canonical unit with a positive precision for every unit it is shown in", () => {
    for (const { dimension, canonicalUnit, precision } of Object.values(CUSTOM_QUANTITIES)) {
      const units: readonly string[] = UNITS_BY_DIMENSION[dimension];
      expect(units).toContain(canonicalUnit);
      const shownIn = new Set(
        Object.values(UnitSystem).map((system) => displayUnit(dimension, system)),
      );
      expect(Object.keys(precision).toSorted()).toEqual([...shownIn].toSorted());
      for (const step of Object.values(precision)) expect(step).toBeGreaterThan(0);
    }
  });

  test("have broad sanity bounds and a positive minimum chart span", () => {
    for (const { limits, minChartSpan } of Object.values(CUSTOM_QUANTITIES)) {
      expect(limits.min).toBeLessThan(limits.max);
      expect(minChartSpan).toBeGreaterThan(0);
    }
    // A count is never negative; a temperature can be.
    expect(CUSTOM_QUANTITIES.count.limits.min).toBe(0);
    expect(CUSTOM_QUANTITIES.temperature.limits.min).toBeLessThan(0);
  });
});

describe("a custom measurement's text", () => {
  test("needs a name of at most 80 characters, trimmed", () => {
    expect(measurementTextViolations({ name: "  Glasses of water  ", description: "" })).toEqual(
      [],
    );
    expect(measurementTextViolations({ name: "   " })).toEqual([
      { field: "name", rule: MeasurementRule.Required },
    ]);
    expect(measurementTextViolations({ name: ` ${"a".repeat(80)} ` })).toEqual([]);
    expect(measurementTextViolations({ name: "a".repeat(81) })).toEqual([
      { field: "name", rule: MeasurementRule.TooLong },
    ]);
  });

  test("counts characters, not UTF-16 units", () => {
    expect(measurementTextViolations({ name: "💧".repeat(80) })).toEqual([]);
  });

  test("may have an empty description of at most 500 characters", () => {
    expect(measurementTextViolations({ description: "" })).toEqual([]);
    expect(measurementTextViolations({ description: "a".repeat(501) })).toEqual([
      { field: "description", rule: MeasurementRule.TooLong },
    ]);
  });

  test("checks only the fields given", () => {
    expect(measurementTextViolations({})).toEqual([]);
  });
});
