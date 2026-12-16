import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer, createBiometricsServer } from "../../server.ts";

const ctx = await createTestContext({ modules: [biometricsServer] });

const LIST_MEASUREMENTS = "modules.biometrics.listMeasurements";
const RECORD = "modules.biometrics.recordReadings";
const DELETE_READING = "modules.biometrics.deleteReading";

const listed = z.object({
  items: z.array(z.object({ id: z.string(), hasReadings: z.boolean() })),
});

async function measurementsOf(userId: string) {
  const result = await ctx.dispatcher.invoke(LIST_MEASUREMENTS, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listMeasurements failed: ${result.error.code}`);
  return listed.parse(result.value).items;
}

const withReadings = async (userId: string) =>
  (await measurementsOf(userId)).filter(({ hasReadings }) => hasReadings).map(({ id }) => id);

async function record(userId: string, ...measurements: [string, number, string][]) {
  const readings = measurements.map(([measurement, value, unit]) => ({
    id: ctx.ids.next(),
    measurement,
    value: { value, unit },
  }));
  const result = await ctx.dispatcher.invoke(
    RECORD,
    { id: ctx.ids.next(), takenAt: "2026-03-01T07:15:00.000Z", readings },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`recordReadings failed: ${result.error.code}`);
  return readings;
}

describe("modules.biometrics.listMeasurements", () => {
  test("lists the catalogue's measurements in catalogue order, then the derived ones, values in canonical units", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(LIST_MEASUREMENTS, {}, ctx.as.user(user.id));

    if (!result.ok) throw new Error(`listMeasurements failed: ${result.error.code}`);
    const { items } = z
      .object({ items: z.array(z.object({ id: z.string() })) })
      .parse(result.value);
    expect(items.map(({ id }) => id)).toEqual([
      "weight",
      "height",
      "neck",
      "chest",
      "waist",
      "hips",
      "upper-arm",
      "forearm",
      "thigh",
      "calf",
      "body-fat",
      "muscle-mass",
      "lean-body-mass",
      "body-water",
      "resting-heart-rate",
      "systolic-blood-pressure",
      "diastolic-blood-pressure",
      "heart-rate-variability",
      "resting-respiratory-rate",
      "blood-oxygen-saturation",
      "body-temperature",
      "energy",
      "fatigue",
      "soreness",
      "pain",
      "perceived-stress",
      "bmi",
      "waist-to-height",
      "waist-to-hip",
    ]);
    expect(result.value).toMatchObject({
      items: expect.arrayContaining([
        {
          id: "weight",
          origin: "standard",
          category: "general",
          nameKey: "modules.biometrics.measurement.weight",
          descriptionKey: "modules.biometrics.measurement.weight.description",
          hasReadings: false,
          hasEarlierReadings: false,
          definition: expect.any(String),
          dimension: "mass",
          canonicalUnit: "kg",
          precision: { kg: 0.1, lb: 0.1 },
          limits: { min: { value: 20, unit: "kg" }, max: { value: 400, unit: "kg" } },
          minChartSpan: { value: 2, unit: "kg" },
          scale: null,
          recordable: true,
          inputs: [],
        },
        {
          id: "body-temperature",
          origin: "standard",
          category: "general-physiological",
          nameKey: "modules.biometrics.measurement.body-temperature",
          descriptionKey: "modules.biometrics.measurement.body-temperature.description",
          hasReadings: false,
          hasEarlierReadings: false,
          definition: expect.any(String),
          dimension: "temperature",
          canonicalUnit: "celsius",
          precision: { celsius: 0.1, fahrenheit: 0.1 },
          limits: { min: { value: 30, unit: "celsius" }, max: { value: 45, unit: "celsius" } },
          minChartSpan: { value: 1, unit: "celsius" },
          scale: null,
          recordable: true,
          inputs: [],
        },
        {
          id: "energy",
          origin: "standard",
          category: "subjective",
          nameKey: "modules.biometrics.measurement.energy",
          descriptionKey: "modules.biometrics.measurement.energy.description",
          hasReadings: false,
          hasEarlierReadings: false,
          definition: expect.any(String),
          dimension: null,
          canonicalUnit: "scale:0-10",
          precision: { "scale:0-10": 1 },
          limits: { min: { value: 0, unit: "scale:0-10" }, max: { value: 10, unit: "scale:0-10" } },
          minChartSpan: { value: 10, unit: "scale:0-10" },
          scale: {
            min: 0,
            max: 10,
            lowLabelKey: "modules.biometrics.scale.none",
            highLabelKey: "modules.biometrics.scale.veryHigh",
          },
          recordable: true,
          inputs: [],
        },
      ]),
    });
  });

  test("flags the measurements the user has a live reading of", async () => {
    const user = await ctx.createUser();

    await record(user.id, ["waist", 84, "cm"], ["resting-heart-rate", 58, "bpm"]);

    expect(await withReadings(user.id)).toEqual(["waist", "resting-heart-rate"]);
  });

  test("never counts another user's readings", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();

    await record(owner.id, ["weight", 82.4, "kg"]);

    expect(await withReadings(other.id)).toEqual([]);
  });

  test("clears the flag once the measurement's last reading is deleted", async () => {
    const user = await ctx.createUser();
    const [neck] = await record(user.id, ["neck", 38, "cm"], ["chest", 100, "cm"]);

    const deleted = await ctx.dispatcher.invoke(
      DELETE_READING,
      { id: neck?.id, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(deleted).toMatchObject({ ok: true });
    expect(await withReadings(user.id)).toEqual(["chest"]);
  });

  test("rejects input it does not declare as invalid_input", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      LIST_MEASUREMENTS,
      { userId: user.id },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("denies an agent principal, even on a user's own data", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(LIST_MEASUREMENTS, {}, ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("forbids a user acting on another user", async () => {
    const reader = await ctx.createUser();
    const owner = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      LIST_MEASUREMENTS,
      {},
      { principal: { kind: "user", id: reader.id }, subject: { kind: "user", userId: owner.id } },
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("is served over HTTP at its generated route", async () => {
    const user = await ctx.createUser();

    const response = await ctx.app.request(
      "/api/capabilities/modules/biometrics/listMeasurements",
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-wellkin-dev-user": user.id },
        body: "{}",
      },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true,
      value: { items: expect.arrayContaining([expect.objectContaining({ id: "weight" })]) },
    });
  });
});

describe("limits overridden by config", () => {
  test("replace the catalogue's defaults for that measurement only", async () => {
    const configured = await createTestContext({
      modules: [createBiometricsServer({ limits: { weight: { min: 30, max: 250 } } })],
    });
    const user = await configured.createUser();

    const result = await configured.dispatcher.invoke(
      LIST_MEASUREMENTS,
      {},
      configured.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        items: expect.arrayContaining([
          expect.objectContaining({
            id: "weight",
            limits: { min: { value: 30, unit: "kg" }, max: { value: 250, unit: "kg" } },
          }),
          expect.objectContaining({
            id: "body-fat",
            limits: { min: { value: 0, unit: "percent" }, max: { value: 100, unit: "percent" } },
          }),
          expect.objectContaining({
            id: "waist",
            limits: { min: { value: 40, unit: "cm" }, max: { value: 250, unit: "cm" } },
          }),
        ]),
      },
    });
  });

  test("are refused at startup when min is not below max", () => {
    expect(() => createBiometricsServer({ limits: { waist: { min: 90, max: 90 } } })).toThrow(
      "Limits for measurement waist must have min below max",
    );
  });
});
