import { UNITS_BY_DIMENSION } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { biometricsMessages } from "../messages.ts";
import { MEASURES, MeasureCategory } from "./catalogue.ts";

const byCategory = (category: MeasureCategory) =>
  MEASURES.filter((entry) => entry.category === category).map(
    ({ id, canonicalUnit }) => `${id} ${canonicalUnit}`,
  );

describe("the measure catalogue", () => {
  test("has unique kebab-case ids", () => {
    const ids = MEASURES.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
  });

  test("names and describes every measure with messages of its own", () => {
    const keys = MEASURES.flatMap(({ nameKey, descriptionKey }) => [nameKey, descriptionKey]);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) expect(biometricsMessages).toHaveProperty([key]);
  });

  test("names every category", () => {
    for (const category of Object.values(MeasureCategory)) {
      expect(biometricsMessages).toHaveProperty([`modules.biometrics.category.${category}`]);
    }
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

  // The agreed starting catalogue (requirements BIO-002), in its order.
  test("holds the standard quantities by category, in their canonical units", () => {
    expect(byCategory(MeasureCategory.General)).toEqual(["weight kg", "height cm"]);
    expect(byCategory(MeasureCategory.BodyCircumference)).toEqual([
      "neck cm",
      "chest cm",
      "waist cm",
      "hips cm",
      "upper-arm cm",
      "forearm cm",
      "thigh cm",
      "calf cm",
    ]);
    expect(byCategory(MeasureCategory.BodyComposition)).toEqual([
      "body-fat percent",
      "muscle-mass kg",
      "lean-body-mass kg",
      "body-water percent",
    ]);
    expect(byCategory(MeasureCategory.Cardiovascular)).toEqual([
      "resting-heart-rate bpm",
      "systolic-blood-pressure mmHg",
      "diastolic-blood-pressure mmHg",
      "heart-rate-variability ms",
    ]);
    expect(byCategory(MeasureCategory.Respiratory)).toEqual([
      "resting-respiratory-rate breaths-per-min",
      "blood-oxygen-saturation percent",
    ]);
    expect(byCategory(MeasureCategory.GeneralPhysiological)).toEqual(["body-temperature celsius"]);
  });

  test("lists measures grouped by category, in category order", () => {
    const order = Object.values(MeasureCategory);
    const indexes = MEASURES.map(({ category }) => order.indexOf(category));
    expect(indexes).toEqual(indexes.toSorted((a, b) => a - b));
  });
});
