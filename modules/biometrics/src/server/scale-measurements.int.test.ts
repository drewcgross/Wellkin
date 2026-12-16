import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// The standard subjective measurements: whole numbers on a 0–10 scale, entered and stored in the unit
// `scale:0-10`. Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const RECORD = "modules.biometrics.recordReadings";
const EDIT_READING = "modules.biometrics.editReading";
const METRIC_VALUES = "modules.biometrics.metricValues";
const TAKEN_AT = "2026-03-01T07:15:00.000Z";
const UNIT = "scale:0-10";

const reading = (measurement: string, value: number, unit = UNIT) => ({
  id: ctx.ids.next(),
  measurement,
  value: { value, unit },
});

function record(userId: string, readings: ReturnType<typeof reading>[]) {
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
  return result.value;
}

const violation = (field: string, rule: string) => ({
  ok: false,
  error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
});

describe("scale measurements", () => {
  test("lists each subjective measurement as a scale metric with unit scale:0-10", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("core.metrics.list", {}, ctx.as.user(user.id));

    expect(result).toMatchObject({
      ok: true,
      value: {
        items: expect.arrayContaining([
          {
            id: "modules.biometrics.pain",
            name: "Pain",
            dimension: null,
            canonicalUnit: UNIT,
            precision: { [UNIT]: 1 },
            limits: { min: { value: 0, unit: UNIT }, max: { value: 10, unit: UNIT } },
            kind: "level",
            values: METRIC_VALUES,
          },
        ]),
      },
    });
  });

  test("records every subjective measurement at both ends of its scale, read back in its unit", async () => {
    const user = await ctx.createUser();
    const measurements = ["energy", "fatigue", "soreness", "pain", "perceived-stress"];

    const low = await record(
      user.id,
      measurements.map((measurement) => reading(measurement, 0)),
    );
    const high = await record(
      user.id,
      measurements.map((measurement) => reading(measurement, 10)),
    );

    expect([low.ok, high.ok]).toEqual([true, true]);
    for (const measurement of measurements) {
      expect(await valuesOf(user.id, measurement)).toEqual([
        { takenAt: TAKEN_AT, value: { value: 0, unit: UNIT } },
        { takenAt: TAKEN_AT, value: { value: 10, unit: UNIT } },
      ]);
    }
  });

  test("rejects a value that is not a whole number, storing nothing", async () => {
    const user = await ctx.createUser();

    const result = await record(user.id, [reading("weight", 80, "kg"), reading("pain", 4.5)]);

    expect(result).toMatchObject(violation("readings.1.value", "not_whole_number"));
    expect(await valuesOf(user.id, "weight")).toEqual([]);
  });

  test.each([-1, 11])("rejects %d, outside the scale's bounds", async (value) => {
    const user = await ctx.createUser();

    const result = await record(user.id, [reading("energy", value)]);

    expect(result).toMatchObject(violation("readings.0.value", "outside_limits"));
  });

  test.each([
    ["a quantity's unit", "count"],
    ["another scale's unit", "scale:0-5"],
    ["no unit core knows", "scale:ten"],
  ])("rejects a value in %s as invalid_input", async (_, unit) => {
    const user = await ctx.createUser();

    const result = await record(user.id, [reading("fatigue", 5, unit)]);

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "invalid_input",
        details: { issues: [{ path: ["readings", 0, "value", "unit"] }] },
      },
    });
  });

  test("corrects a scale reading to another whole number, never a fraction or past a bound", async () => {
    const user = await ctx.createUser();
    const first = reading("soreness", 3);
    await record(user.id, [first]);
    const edit = (value: number) =>
      ctx.dispatcher.invoke(
        EDIT_READING,
        { id: first.id, value: { value, unit: UNIT }, expectedVersion: 1 },
        ctx.as.user(user.id),
      );

    const fraction = await edit(2.5);
    const above = await edit(12);
    const whole = await edit(2);

    expect(fraction).toMatchObject(violation("value", "not_whole_number"));
    expect(above).toMatchObject(violation("value", "outside_limits"));
    expect(whole).toMatchObject({ ok: true });
    const values = z
      .array(z.object({ value: z.object({ value: z.number() }) }))
      .parse(await valuesOf(user.id, "soreness"));
    expect(values.map(({ value }) => value.value)).toEqual([2]);
  });
});
