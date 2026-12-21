import { UNITS_BY_DIMENSION, displayUnit, UnitSystem } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { biometricsMessages } from "../messages.ts";
import {
  catalogueUnit,
  configuredMeasurements,
  describeMeasurement,
  isScale,
  MEASUREMENTS,
  MeasurementCategory,
} from "./catalogue.ts";

const byCategory = (category: MeasurementCategory) =>
  MEASUREMENTS.filter((entry) => entry.category === category).map(
    (entry) => `${entry.id} ${catalogueUnit(entry)}`,
  );
const QUANTITIES = MEASUREMENTS.filter((entry) => !isScale(entry));
const SCALES = MEASUREMENTS.filter((entry) => isScale(entry));

describe("the measurement catalogue", () => {
  test("has unique kebab-case ids", () => {
    const ids = MEASUREMENTS.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
  });

  test("names and describes every measurement with messages of its own", () => {
    const keys = MEASUREMENTS.flatMap(({ nameKey, descriptionKey }) => [nameKey, descriptionKey]);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) expect(biometricsMessages).toHaveProperty([key]);
  });

  test("names every category", () => {
    for (const category of Object.values(MeasurementCategory)) {
      expect(biometricsMessages).toHaveProperty([`modules.biometrics.category.${category}`]);
    }
  });

  test("gives each measurement a canonical unit and a positive precision for every unit it is shown in", () => {
    for (const { dimension, canonicalUnit, precision } of QUANTITIES) {
      const units: readonly string[] = UNITS_BY_DIMENSION[dimension];
      expect(units).toContain(canonicalUnit);
      const shownIn = new Set(
        Object.values(UnitSystem).map((system) => displayUnit(dimension, system)),
      );
      expect(Object.keys(precision).toSorted()).toEqual([...shownIn].toSorted());
      for (const step of Object.values(precision)) expect(step).toBeGreaterThan(0);
    }
  });

  test("has default limits that admit values and a positive minimum chart span", () => {
    for (const { limits, minChartSpan } of QUANTITIES) {
      expect(limits.min).toBeLessThan(limits.max);
      expect(minChartSpan).toBeGreaterThan(0);
    }
  });

  test("holds the standard quantities by category, in their canonical units", () => {
    expect(byCategory(MeasurementCategory.General)).toEqual(["weight kg", "height cm"]);
    expect(byCategory(MeasurementCategory.BodyCircumference)).toEqual([
      "neck cm",
      "chest cm",
      "waist cm",
      "hips cm",
      "upper-arm cm",
      "forearm cm",
      "thigh cm",
      "calf cm",
    ]);
    expect(byCategory(MeasurementCategory.BodyComposition)).toEqual([
      "body-fat percent",
      "muscle-mass kg",
      "lean-body-mass kg",
      "body-water percent",
    ]);
    expect(byCategory(MeasurementCategory.Cardiovascular)).toEqual([
      "resting-heart-rate bpm",
      "systolic-blood-pressure mmHg",
      "diastolic-blood-pressure mmHg",
      "heart-rate-variability ms",
    ]);
    expect(byCategory(MeasurementCategory.Respiratory)).toEqual([
      "resting-respiratory-rate breaths-per-min",
      "blood-oxygen-saturation percent",
    ]);
    expect(byCategory(MeasurementCategory.GeneralPhysiological)).toEqual([
      "body-temperature celsius",
    ]);
  });

  test("rates the subjective measurements on a 0–10 scale, none to very high or worst imaginable", () => {
    expect(byCategory(MeasurementCategory.Subjective)).toEqual([
      "energy scale:0-10",
      "fatigue scale:0-10",
      "soreness scale:0-10",
      "pain scale:0-10",
      "perceived-stress scale:0-10",
    ]);
    const labels = Object.fromEntries(
      SCALES.map(({ id, lowLabelKey, highLabelKey }) => [
        id,
        [biometricsMessages[lowLabelKey], biometricsMessages[highLabelKey]],
      ]),
    );
    expect(labels).toEqual({
      energy: ["None", "Very high"],
      fatigue: ["None", "Worst imaginable"],
      soreness: ["None", "Worst imaginable"],
      pain: ["None", "Worst imaginable"],
      "perceived-stress": ["None", "Worst imaginable"],
    });
  });

  test("describes a scale in the shape core lists metrics in: no dimension, its bounds as limits", () => {
    const pain = configuredMeasurements().find(({ id }) => id === "pain");
    if (!pain) throw new Error("pain is in the catalogue");
    const unit = "scale:0-10";
    const definition = "019ca8bb-b5c0-7000-8000-0000000000d1";
    const presence = { hasReadings: false, hasEarlierReadings: false };
    expect(describeMeasurement(pain, presence, definition)).toEqual({
      id: "pain",
      origin: "standard",
      category: "subjective",
      nameKey: "modules.biometrics.measurement.pain",
      descriptionKey: "modules.biometrics.measurement.pain.description",
      hasReadings: false,
      hasEarlierReadings: false,
      definition,
      dimension: null,
      canonicalUnit: unit,
      precision: { [unit]: 1 },
      limits: { min: { value: 0, unit }, max: { value: 10, unit } },
      minChartSpan: { value: 10, unit },
      scale: {
        min: 0,
        max: 10,
        lowLabelKey: "modules.biometrics.scale.none",
        highLabelKey: "modules.biometrics.scale.worstImaginable",
      },
    });
  });

  test("lists measurements grouped by category, in category order", () => {
    const order = Object.values(MeasurementCategory);
    const indexes = MEASUREMENTS.map(({ category }) => order.indexOf(category));
    expect(indexes).toEqual(indexes.toSorted((a, b) => a - b));
  });
});
