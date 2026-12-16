import { migrateModules } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { asc, eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { biometricsServer } from "../../server.ts";
import { measurement, measurementDefinition } from "./schema.ts";
import { syncMeasurements } from "./sync-measurements.ts";

// The measurement and definition tables have no capability of their own yet, so these tests read them
// directly: they are the sync's only observable outcome.
const ctx = await createTestContext({ modules: [biometricsServer] });

const storedMeasurements = () =>
  ctx.db
    .select({
      id: measurement.id,
      valueType: measurementDefinition.valueType,
      canonicalUnit: measurementDefinition.canonicalUnit,
      scaleMin: measurementDefinition.scaleMin,
      scaleMax: measurementDefinition.scaleMax,
      current: measurementDefinition.current,
    })
    .from(measurement)
    .leftJoin(measurementDefinition, eq(measurementDefinition.measurementId, measurement.id))
    .orderBy(asc(measurement.id))
    .then((rows) => rows.toSorted((a, b) => (a.id < b.id ? -1 : 1)));

interface StoredMeasurement {
  id: string;
  valueType: string;
  canonicalUnit: string | null;
  scaleMin: number | null;
  scaleMax: number | null;
  current: boolean;
}

const quantity = { valueType: "quantity", scaleMin: null, scaleMax: null, current: true };
const QUANTITIES: [id: string, canonicalUnit: string][] = [
  ["height", "cm"],
  ["weight", "kg"],
  ["neck", "cm"],
  ["chest", "cm"],
  ["waist", "cm"],
  ["hips", "cm"],
  ["upper-arm", "cm"],
  ["forearm", "cm"],
  ["thigh", "cm"],
  ["calf", "cm"],
  ["body-fat", "percent"],
  ["muscle-mass", "kg"],
  ["lean-body-mass", "kg"],
  ["body-water", "percent"],
  ["resting-heart-rate", "bpm"],
  ["systolic-blood-pressure", "mmHg"],
  ["diastolic-blood-pressure", "mmHg"],
  ["heart-rate-variability", "ms"],
  ["resting-respiratory-rate", "breaths-per-min"],
  ["blood-oxygen-saturation", "percent"],
  ["body-temperature", "celsius"],
];
const ZERO_TO_TEN = ["energy", "fatigue", "soreness", "pain", "perceived-stress"];
const CATALOGUE_ROWS: StoredMeasurement[] = [
  ...QUANTITIES.map(([id, canonicalUnit]) => ({ id, canonicalUnit, ...quantity })),
  ...ZERO_TO_TEN.map((id) => ({
    id,
    valueType: "scale",
    canonicalUnit: null,
    scaleMin: 0,
    scaleMax: 10,
    current: true,
  })),
].toSorted((a, b) => (a.id < b.id ? -1 : 1));

describe("syncing the measurement catalogue on migrate", () => {
  test("stores each catalogue measurement once with one current definition, a quantity's or a scale's, however often it runs", async () => {
    await migrateModules(ctx.db, [biometricsServer]);
    await migrateModules(ctx.db, [biometricsServer]);

    expect(await storedMeasurements()).toEqual(CATALOGUE_ROWS);
  });

  test("fails loudly when a measurement's canonical unit changed, and stores nothing", async () => {
    await expect(
      syncMeasurements(ctx.db, [
        { id: "shoe-size", canonicalUnit: "cm" },
        { id: "weight", canonicalUnit: "lb" },
      ]),
    ).rejects.toThrow("Measurement weight is stored in kg but the catalogue says lb");

    expect(await storedMeasurements()).toEqual(CATALOGUE_ROWS);
  });

  test("never deletes a measurement the catalogue no longer has", async () => {
    await syncMeasurements(ctx.db, [{ id: "weight", canonicalUnit: "kg" }]);

    expect(await storedMeasurements()).toEqual(CATALOGUE_ROWS);
  });

  test("fails loudly when a measurement's scale changed", async () => {
    await expect(
      syncMeasurements(ctx.db, [{ id: "pain", scale: { min: 1, max: 5 } }]),
    ).rejects.toThrow("Measurement pain is stored in scale:0-10 but the catalogue says scale:1-5");
  });

  test("gives a measurement new to the catalogue its one current definition", async () => {
    await syncMeasurements(ctx.db, [{ id: "shoe-size", canonicalUnit: "cm" }]);

    expect(await storedMeasurements()).toContainEqual({
      id: "shoe-size",
      canonicalUnit: "cm",
      ...quantity,
    });
  });

  test("gives a scale new to the catalogue its bounds", async () => {
    await syncMeasurements(ctx.db, [{ id: "mood", scale: { min: 1, max: 5 } }]);

    expect(await storedMeasurements()).toContainEqual({
      id: "mood",
      valueType: "scale",
      canonicalUnit: null,
      scaleMin: 1,
      scaleMax: 5,
      current: true,
    });
  });
});
