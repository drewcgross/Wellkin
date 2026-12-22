import { UNITS_BY_DIMENSION, displayUnit, UnitSystem } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { biometricsMessages } from "../messages.ts";
import { MEASUREMENTS, MeasurementCategory } from "./catalogue.ts";
import {
  DERIVED_MEASUREMENTS,
  type AnyDerivedMeasurement,
  derivedSeries,
  derivedValueAt,
  type InputReading,
  isRecordable,
} from "./derived.ts";

const derived = (id: string): AnyDerivedMeasurement => {
  const found = DERIVED_MEASUREMENTS.find((entry) => entry.id === id);
  if (!found) throw new Error(`No derived measurement ${id}`);
  return found;
};
const bmi = derived("bmi");
const waistToHeight = derived("waist-to-height");
const waistToHip = derived("waist-to-hip");

let readingCount = 0;
const at = (takenAt: string, value: number): InputReading => {
  readingCount += 1;
  return { id: `r${String(readingCount).padStart(4, "0")}`, takenAt: new Date(takenAt), value };
};
const inputs = (entries: Record<string, InputReading[]>) => new Map(Object.entries(entries));

describe("the derived measurements", () => {
  test("are BMI, waist-to-height and waist-to-hip, in the Derived category", () => {
    expect(DERIVED_MEASUREMENTS.map((entry) => [entry.id, entry.inputs, entry.category])).toEqual([
      ["bmi", ["weight", "height"], MeasurementCategory.Derived],
      ["waist-to-height", ["waist", "height"], MeasurementCategory.Derived],
      ["waist-to-hip", ["waist", "hips"], MeasurementCategory.Derived],
    ]);
  });

  test("never share an id with a recorded measurement, and are calculated from recorded ones", () => {
    const recorded = new Set<string>(MEASUREMENTS.map(({ id }) => id));
    for (const entry of DERIVED_MEASUREMENTS) {
      expect(recorded.has(entry.id)).toBe(false);
      for (const input of entry.inputs) expect(recorded.has(input)).toBe(true);
    }
  });

  test("are named and described, with a precision for every unit of their dimension", () => {
    for (const {
      nameKey,
      descriptionKey,
      dimension,
      canonicalUnit,
      precision,
    } of DERIVED_MEASUREMENTS) {
      expect(biometricsMessages).toHaveProperty([nameKey]);
      expect(biometricsMessages).toHaveProperty([descriptionKey]);
      const units: readonly string[] = UNITS_BY_DIMENSION[dimension];
      expect(units).toContain(canonicalUnit);
      const shownIn = new Set(
        Object.values(UnitSystem).map((system) => displayUnit(dimension, system)),
      );
      expect(Object.keys(precision).toSorted()).toEqual([...shownIn].toSorted());
    }
  });

  test("can't be recorded; every recorded measurement can", () => {
    for (const { id } of DERIVED_MEASUREMENTS) expect(isRecordable(id)).toBe(false);
    for (const { id } of MEASUREMENTS) expect(isRecordable(id)).toBe(true);
  });
});

describe("the calculations", () => {
  test("BMI is weight in kg over height in metres squared", () => {
    // 80 kg, 180 cm: 80 / 1.8² = 24.691358…
    expect(bmi.calculate([80, 180])).toBeCloseTo(24.691358, 6);
  });

  test("waist-to-height is waist over height", () => {
    expect(waistToHeight.calculate([90, 180])).toBe(0.5);
  });

  test("waist-to-hip is waist over hips", () => {
    expect(waistToHip.calculate([85, 100])).toBe(0.85);
  });
});

describe("derivedValueAt", () => {
  test("uses each input's latest reading at or before the time, however old", () => {
    const readings = inputs({
      weight: [at("2026-02-01T08:00:00Z", 82), at("2026-02-20T08:00:00Z", 80)],
      height: [at("2020-01-01T08:00:00Z", 180), at("2026-03-01T08:00:00Z", 181)],
    });
    const value = derivedValueAt(bmi, readings, new Date("2026-02-25T00:00:00Z"));
    expect(value?.value).toBeCloseTo(24.691358, 6);
    expect(value?.takenAt).toEqual(new Date("2026-02-20T08:00:00Z"));
    expect(value?.inputs).toEqual([
      { measurement: "weight", takenAt: new Date("2026-02-20T08:00:00Z") },
      { measurement: "height", takenAt: new Date("2020-01-01T08:00:00Z") },
    ]);
  });

  test("counts a reading taken exactly at the time", () => {
    const readings = inputs({
      waist: [at("2026-02-01T08:00:00Z", 90)],
      height: [at("2026-02-01T08:00:00Z", 180)],
    });
    expect(derivedValueAt(waistToHeight, readings, new Date("2026-02-01T08:00:00Z"))?.value).toBe(
      0.5,
    );
  });

  test("without a time, uses each input's latest reading", () => {
    const readings = inputs({
      waist: [at("2026-03-01T08:00:00Z", 88), at("2026-01-01T08:00:00Z", 95)],
      hips: [at("2026-02-01T08:00:00Z", 100)],
    });
    expect(derivedValueAt(waistToHip, readings)?.value).toBe(0.88);
  });

  test("is unavailable, never zero, while an input has no reading", () => {
    const readings = inputs({ weight: [at("2026-02-01T08:00:00Z", 80)] });
    expect(derivedValueAt(bmi, readings)).toBeUndefined();
    expect(derivedValueAt(bmi, inputs({ weight: [], height: [] }))).toBeUndefined();
  });

  test("is unavailable before an input's first reading", () => {
    const readings = inputs({
      weight: [at("2026-02-01T08:00:00Z", 80)],
      height: [at("2026-02-10T08:00:00Z", 180)],
    });
    expect(derivedValueAt(bmi, readings, new Date("2026-02-05T00:00:00Z"))).toBeUndefined();
  });

  test("breaks a tie between readings at the same instant by the later id, as latest does", () => {
    const first = at("2026-02-01T08:00:00Z", 90);
    const second = at("2026-02-01T08:00:00Z", 99);
    const readings = inputs({ waist: [second, first], hips: [at("2026-01-01T08:00:00Z", 100)] });
    expect(derivedValueAt(waistToHip, readings)?.value).toBe(0.99);
  });
});

describe("derivedSeries", () => {
  test("has a point at each input reading's time once every input has a reading", () => {
    const readings = inputs({
      weight: [
        at("2026-01-01T08:00:00Z", 85),
        at("2026-01-10T08:00:00Z", 84),
        at("2026-01-30T08:00:00Z", 81),
      ],
      height: [at("2026-01-05T08:00:00Z", 200), at("2026-01-20T08:00:00Z", 180)],
    });
    expect(
      derivedSeries(bmi, readings).map(({ takenAt, value }) => [
        takenAt.toISOString(),
        Number(value.toFixed(4)),
      ]),
    ).toEqual([
      // 1 Jan: no height yet, so no point.
      ["2026-01-05T08:00:00.000Z", 21.25],
      ["2026-01-10T08:00:00.000Z", 21],
      ["2026-01-20T08:00:00.000Z", 25.9259],
      ["2026-01-30T08:00:00.000Z", 25],
    ]);
  });

  test("has one point for inputs recorded at the same instant", () => {
    const readings = inputs({
      waist: [at("2026-01-01T08:00:00Z", 90)],
      height: [at("2026-01-01T08:00:00Z", 180)],
    });
    expect(derivedSeries(waistToHeight, readings)).toEqual([
      {
        takenAt: new Date("2026-01-01T08:00:00Z"),
        value: 0.5,
        inputs: [
          { measurement: "waist", takenAt: new Date("2026-01-01T08:00:00Z") },
          { measurement: "height", takenAt: new Date("2026-01-01T08:00:00Z") },
        ],
      },
    ]);
  });

  test("is empty while an input has no reading", () => {
    expect(derivedSeries(bmi, inputs({ weight: [at("2026-01-01T08:00:00Z", 80)] }))).toEqual([]);
  });
});
