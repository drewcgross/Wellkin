import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const GET_DERIVED = "modules.biometrics.getDerivedValue";
const METRIC_VALUES = "modules.biometrics.metricValues";

async function record(
  userId: string,
  takenAt: string,
  ...readings: [measurement: string, value: number, unit: string][]
) {
  const input = {
    id: ctx.ids.next(),
    takenAt,
    readings: readings.map(([measurement, value, unit]) => ({
      id: ctx.ids.next(),
      measurement,
      value: { value, unit },
    })),
  };
  const result = await ctx.dispatcher.invoke(
    "modules.biometrics.recordReadings",
    input,
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`recordReadings failed: ${result.error.code}`);
  return input;
}

async function invoke(id: string, input: unknown, userId: string) {
  const result = await ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
  if (!result.ok) throw new Error(`${id} failed: ${result.error.code}`);
  return result.value;
}

const valuesOf = async (userId: string, input: Record<string, unknown>) =>
  z
    .array(
      z.object({ takenAt: z.string(), value: z.object({ value: z.number(), unit: z.string() }) }),
    )
    .parse(await invoke(METRIC_VALUES, { metricId: "modules.biometrics.bmi", ...input }, userId))
    .map(({ takenAt, value }) => [takenAt, Number(value.value.toFixed(4)), value.unit]);

describe("derived measurements in listMeasurements", () => {
  test("follow the recorded measurements, each with its inputs, and can't be recorded", async () => {
    const user = await ctx.createUser();

    const { items } = z
      .object({
        items: z.array(
          z.object({ id: z.string(), recordable: z.boolean(), inputs: z.array(z.string()) }),
        ),
      })
      .parse(await invoke("modules.biometrics.listMeasurements", {}, user.id));

    expect(items.slice(-3)).toEqual([
      { id: "bmi", recordable: false, inputs: ["weight", "height"] },
      { id: "waist-to-height", recordable: false, inputs: ["waist", "height"] },
      { id: "waist-to-hip", recordable: false, inputs: ["waist", "hips"] },
    ]);
    expect(items[0]).toEqual({ id: "weight", recordable: true, inputs: [] });
  });

  test("are standard, in the Derived category, with readings once every input has some", async () => {
    const user = await ctx.createUser();
    await record(user.id, "2026-02-01T08:00:00.000Z", ["weight", 80, "kg"], ["height", 180, "cm"]);

    const { items } = z
      .object({
        items: z.array(
          z.object({
            id: z.string(),
            origin: z.string(),
            category: z.string(),
            hasReadings: z.boolean(),
          }),
        ),
      })
      .parse(await invoke("modules.biometrics.listMeasurements", {}, user.id));

    expect(items.slice(-3)).toEqual([
      { id: "bmi", origin: "standard", category: "derived", hasReadings: true },
      { id: "waist-to-height", origin: "standard", category: "derived", hasReadings: false },
      { id: "waist-to-hip", origin: "standard", category: "derived", hasReadings: false },
    ]);
  });

  test("describe BMI in kg/m², with a display precision and a chart span", async () => {
    const user = await ctx.createUser();

    expect(await invoke("modules.biometrics.listMeasurements", {}, user.id)).toMatchObject({
      items: expect.arrayContaining([
        expect.objectContaining({
          id: "bmi",
          nameKey: "modules.biometrics.measurement.bmi",
          dimension: "body-mass-index",
          canonicalUnit: "kg-per-m2",
          precision: { "kg-per-m2": 0.1 },
          minChartSpan: { value: 1, unit: "kg-per-m2" },
        }),
      ]),
    });
  });
});

describe("recording a derived measurement", () => {
  test("is rejected on its measurement, and nothing is stored", async () => {
    const user = await ctx.createUser();
    const input = {
      id: ctx.ids.next(),
      takenAt: "2026-03-01T08:00:00.000Z",
      readings: [
        { id: ctx.ids.next(), measurement: "weight", value: { value: 80, unit: "kg" } },
        { id: ctx.ids.next(), measurement: "bmi", value: { value: 24, unit: "kg-per-m2" } },
      ],
    };

    const result = await ctx.dispatcher.invoke(
      "modules.biometrics.recordReadings",
      input,
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "readings.1.measurement", rule: "not_recordable" }] },
      },
    });
    expect(
      await invoke("modules.biometrics.listReadings", { measurement: "weight" }, user.id),
    ).toMatchObject({ items: [] });
  });
});

describe("modules.biometrics.getDerivedValue", () => {
  test("is the value from each input's latest reading, with each input's value and date", async () => {
    const user = await ctx.createUser();
    await record(user.id, "2024-06-01T08:00:00.000Z", ["height", 180, "cm"]);
    await record(user.id, "2026-02-01T08:00:00.000Z", ["weight", 85, "kg"]);
    await record(user.id, "2026-02-20T08:00:00.000Z", ["weight", 81, "kg"]);
    // Entered last but collected earlier: not the latest.
    await record(user.id, "2026-01-01T08:00:00.000Z", ["weight", 90, "kg"]);

    expect(await invoke(GET_DERIVED, { measurement: "bmi" }, user.id)).toEqual({
      measurement: "bmi",
      value: { value: 25, unit: "kg-per-m2" },
      takenAt: "2026-02-20T08:00:00.000Z",
      inputs: [
        {
          measurement: "weight",
          value: { value: 81, unit: "kg" },
          takenAt: "2026-02-20T08:00:00.000Z",
        },
        {
          measurement: "height",
          value: { value: 180, unit: "cm" },
          takenAt: "2024-06-01T08:00:00.000Z",
        },
      ],
    });
  });

  test("at a time, uses each input's latest reading at or before it", async () => {
    const user = await ctx.createUser();
    await record(user.id, "2026-01-01T08:00:00.000Z", ["waist", 90, "cm"], ["height", 180, "cm"]);
    await record(user.id, "2026-02-01T08:00:00.000Z", ["waist", 99, "cm"]);

    expect(
      await invoke(
        GET_DERIVED,
        { measurement: "waist-to-height", at: "2026-01-31T00:00:00.000Z" },
        user.id,
      ),
    ).toMatchObject({ value: { value: 0.5, unit: "ratio" }, takenAt: "2026-01-01T08:00:00.000Z" });
  });

  test("is unavailable, never zero, while an input has no reading, naming the one missing", async () => {
    const user = await ctx.createUser();
    await record(user.id, "2026-02-01T08:00:00.000Z", ["waist", 90, "cm"]);

    expect(await invoke(GET_DERIVED, { measurement: "waist-to-hip" }, user.id)).toEqual({
      measurement: "waist-to-hip",
      value: null,
      takenAt: null,
      inputs: [
        {
          measurement: "waist",
          value: { value: 90, unit: "cm" },
          takenAt: "2026-02-01T08:00:00.000Z",
        },
        { measurement: "hips", value: null, takenAt: null },
      ],
    });
  });

  test("uses only the user's readings, and not deleted ones", async () => {
    const user = await ctx.createUser();
    const other = await ctx.createUser();
    await record(other.id, "2026-02-01T08:00:00.000Z", ["weight", 80, "kg"], ["height", 180, "cm"]);
    await record(user.id, "2026-02-01T08:00:00.000Z", ["weight", 80, "kg"]);
    const height = await record(user.id, "2026-02-02T08:00:00.000Z", ["height", 180, "cm"]);
    const [reading] = height.readings;
    const deleted = await ctx.dispatcher.invoke(
      "modules.biometrics.deleteReading",
      { id: reading?.id, expectedVersion: 1 },
      ctx.as.user(user.id),
    );
    if (!deleted.ok) throw new Error(`deleteReading failed: ${deleted.error.code}`);

    expect(await invoke(GET_DERIVED, { measurement: "bmi" }, user.id)).toMatchObject({
      value: null,
    });
  });

  test("rejects a recorded measurement as invalid_input", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      GET_DERIVED,
      { measurement: "weight" },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });
});

describe("a derived measurement's metric", () => {
  test("is listed through core like any measurement's", async () => {
    const user = await ctx.createUser();

    expect(await invoke("core.metrics.list", {}, user.id)).toMatchObject({
      items: expect.arrayContaining([
        {
          id: "modules.biometrics.bmi",
          name: "BMI",
          dimension: "body-mass-index",
          canonicalUnit: "kg-per-m2",
          precision: { "kg-per-m2": 0.1 },
          limits: { min: { value: 5, unit: "kg-per-m2" }, max: { value: 150, unit: "kg-per-m2" } },
          kind: "level",
          values: METRIC_VALUES,
        },
        expect.objectContaining({ id: "modules.biometrics.waist-to-hip", canonicalUnit: "ratio" }),
      ]),
    });
  });

  test("has a point at each input reading's time once every input has one", async () => {
    const user = await ctx.createUser();
    await record(user.id, "2026-01-01T08:00:00.000Z", ["weight", 85, "kg"]);
    await record(user.id, "2026-01-05T08:00:00.000Z", ["height", 200, "cm"]);
    await record(user.id, "2026-01-10T08:00:00.000Z", ["weight", 84, "kg"]);
    await record(user.id, "2026-01-20T08:00:00.000Z", ["weight", 81, "kg"], ["height", 180, "cm"]);

    expect(await valuesOf(user.id, {})).toEqual([
      ["2026-01-05T08:00:00.000Z", 21.25, "kg-per-m2"],
      ["2026-01-10T08:00:00.000Z", 21, "kg-per-m2"],
      ["2026-01-20T08:00:00.000Z", 25, "kg-per-m2"],
    ]);
  });

  test("in a window, uses readings from before it as inputs, and gives the newest `last`", async () => {
    const user = await ctx.createUser();
    await record(user.id, "2025-01-01T08:00:00.000Z", ["height", 200, "cm"]);
    await record(user.id, "2026-01-10T08:00:00.000Z", ["weight", 84, "kg"]);
    await record(user.id, "2026-01-20T08:00:00.000Z", ["weight", 80, "kg"]);
    await record(user.id, "2026-01-30T08:00:00.000Z", ["weight", 76, "kg"]);

    const window = { from: "2026-01-15T00:00:00.000Z", to: "2026-01-25T00:00:00.000Z" };
    expect(await valuesOf(user.id, window)).toEqual([
      ["2026-01-20T08:00:00.000Z", 20, "kg-per-m2"],
    ]);
    expect(await valuesOf(user.id, { last: 2 })).toEqual([
      ["2026-01-20T08:00:00.000Z", 20, "kg-per-m2"],
      ["2026-01-30T08:00:00.000Z", 19, "kg-per-m2"],
    ]);
  });

  test("has no points while an input has no reading", async () => {
    const user = await ctx.createUser();
    await record(user.id, "2026-01-01T08:00:00.000Z", ["weight", 85, "kg"]);

    expect(await valuesOf(user.id, {})).toEqual([]);
  });
});
