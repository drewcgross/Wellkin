import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const RECORD = "modules.biometrics.recordReadings";
const METRIC_VALUES = "modules.biometrics.metricValues";
const TAKEN_AT = "2026-03-01T07:15:00.000Z";

// The quantities beyond weight, body fat and waist, with a typical value each.
const ADDED: [measurement: string, value: number, unit: string][] = [
  ["height", 178, "cm"],
  ["neck", 38, "cm"],
  ["chest", 100, "cm"],
  ["hips", 98, "cm"],
  ["upper-arm", 32, "cm"],
  ["forearm", 27, "cm"],
  ["thigh", 56, "cm"],
  ["calf", 37, "cm"],
  ["muscle-mass", 35.2, "kg"],
  ["lean-body-mass", 64.1, "kg"],
  ["body-water", 55.4, "percent"],
  ["resting-heart-rate", 58, "bpm"],
  ["systolic-blood-pressure", 118, "mmHg"],
  ["diastolic-blood-pressure", 76, "mmHg"],
  ["heart-rate-variability", 62, "ms"],
  ["resting-respiratory-rate", 14.5, "breaths-per-min"],
  ["blood-oxygen-saturation", 97, "percent"],
  ["body-temperature", 36.8, "celsius"],
];

const reading = (measurement: string, value: number, unit: string) => ({
  id: ctx.ids.next(),
  measurement,
  value: { value, unit },
});

async function record(userId: string, readings: ReturnType<typeof reading>[]) {
  return ctx.dispatcher.invoke(
    RECORD,
    { id: ctx.ids.next(), takenAt: TAKEN_AT, readings },
    ctx.as.user(userId),
  );
}

async function valuesOf(userId: string, measurement: string) {
  const result = await ctx.dispatcher.invoke(
    METRIC_VALUES,
    { metricId: `modules.biometrics.${measurement}` },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`metricValues failed: ${result.error.code}`);
  return z
    .array(
      z.object({ takenAt: z.string(), value: z.object({ value: z.number(), unit: z.string() }) }),
    )
    .parse(result.value);
}

describe("the expanded standard catalogue", () => {
  test("publishes every standard measurement as a level metric, in catalogue order", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("core.metrics.list", {}, ctx.as.user(user.id));

    if (!result.ok) throw new Error(`core.metrics.list failed: ${result.error.code}`);
    const items = z
      .object({ items: z.array(z.object({ id: z.string(), canonicalUnit: z.string() })) })
      .parse(result.value).items;
    expect(items.map(({ id, canonicalUnit }) => `${id} ${canonicalUnit}`)).toEqual([
      "modules.biometrics.weight kg",
      "modules.biometrics.height cm",
      "modules.biometrics.neck cm",
      "modules.biometrics.chest cm",
      "modules.biometrics.waist cm",
      "modules.biometrics.hips cm",
      "modules.biometrics.upper-arm cm",
      "modules.biometrics.forearm cm",
      "modules.biometrics.thigh cm",
      "modules.biometrics.calf cm",
      "modules.biometrics.body-fat percent",
      "modules.biometrics.muscle-mass kg",
      "modules.biometrics.lean-body-mass kg",
      "modules.biometrics.body-water percent",
      "modules.biometrics.resting-heart-rate bpm",
      "modules.biometrics.systolic-blood-pressure mmHg",
      "modules.biometrics.diastolic-blood-pressure mmHg",
      "modules.biometrics.heart-rate-variability ms",
      "modules.biometrics.resting-respiratory-rate breaths-per-min",
      "modules.biometrics.blood-oxygen-saturation percent",
      "modules.biometrics.body-temperature celsius",
      "modules.biometrics.energy scale:0-10",
      "modules.biometrics.fatigue scale:0-10",
      "modules.biometrics.soreness scale:0-10",
      "modules.biometrics.pain scale:0-10",
      "modules.biometrics.perceived-stress scale:0-10",
      // Then the derived measurements' (derived-measurements.int.test.ts).
      "modules.biometrics.bmi kg-per-m2",
      "modules.biometrics.waist-to-height ratio",
      "modules.biometrics.waist-to-hip ratio",
    ]);
  });

  test("describes a new measurement's metric with its name, precision and limits", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("core.metrics.list", {}, ctx.as.user(user.id));

    expect(result).toMatchObject({
      ok: true,
      value: {
        items: expect.arrayContaining([
          {
            id: "modules.biometrics.body-temperature",
            name: "Body temperature",
            dimension: "temperature",
            canonicalUnit: "celsius",
            precision: { celsius: 0.1, fahrenheit: 0.1 },
            limits: {
              min: { value: 30, unit: "celsius" },
              max: { value: 45, unit: "celsius" },
            },
            kind: "level",
            values: METRIC_VALUES,
          },
        ]),
      },
    });
  });

  test("records every new measurement in one recording, each read back as its own metric", async () => {
    const user = await ctx.createUser();

    const result = await record(
      user.id,
      ADDED.map(([measurement, value, unit]) => reading(measurement, value, unit)),
    );

    expect(result).toMatchObject({ ok: true });
    for (const [measurement, value, unit] of ADDED) {
      expect(await valuesOf(user.id, measurement)).toEqual([
        { takenAt: TAKEN_AT, value: { value, unit } },
      ]);
    }
  });

  test("stores a body temperature entered in °F in °C", async () => {
    const user = await ctx.createUser();

    await record(user.id, [reading("body-temperature", 98.6, "fahrenheit")]);

    const [point] = await valuesOf(user.id, "body-temperature");
    expect(point?.value.unit).toBe("celsius");
    expect(point?.value.value).toBeCloseTo(37, 12);
  });

  test.each([
    ["blood-oxygen-saturation", 101, "percent"],
    ["resting-heart-rate", 400, "bpm"],
    ["body-temperature", 120, "fahrenheit"],
    ["diastolic-blood-pressure", 0, "mmHg"],
  ])("rejects an impossible %s of %d %s", async (measurement, value, unit) => {
    const user = await ctx.createUser();

    const result = await record(user.id, [reading(measurement, value, unit)]);

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "readings.0.value", rule: "outside_limits" }] },
      },
    });
    expect(await valuesOf(user.id, measurement)).toEqual([]);
  });

  test("rejects a value in another dimension's unit", async () => {
    const user = await ctx.createUser();

    const result = await record(user.id, [reading("systolic-blood-pressure", 120, "bpm")]);

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });
});
