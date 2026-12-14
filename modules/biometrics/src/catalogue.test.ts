import { UNITS_BY_DIMENSION } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { biometricsMessages } from "../messages.ts";
import { MEASURES } from "./catalogue.ts";

describe("the measure catalogue", () => {
  test("has unique kebab-case ids", () => {
    const ids = MEASURES.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
  });

  test("names every measure with a message of its own", () => {
    for (const { nameKey } of MEASURES) expect(biometricsMessages).toHaveProperty([nameKey]);
  });

  test("gives each measure a canonical unit and a positive precision for every unit of its dimension", () => {
    for (const { dimension, canonicalUnit, precision } of MEASURES) {
      const units: readonly string[] = UNITS_BY_DIMENSION[dimension];
      expect(units).toContain(canonicalUnit);
      expect(Object.keys(precision).toSorted()).toEqual(units.toSorted());
      for (const step of Object.values(precision)) expect(step).toBeGreaterThan(0);
    }
  });

  test("has default limits that admit values and a positive minimum chart span", () => {
    for (const { limits, minChartSpan } of MEASURES) {
      expect(limits.min).toBeLessThan(limits.max);
      expect(minChartSpan).toBeGreaterThan(0);
    }
  });
});
