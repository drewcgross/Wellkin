import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const CREATE = "modules.biometrics.createMeasurement";

function scaleInput(scale: Record<string, unknown>, overrides: Record<string, unknown> = {}) {
  return {
    id: ctx.ids.next(),
    name: "Left shoulder discomfort",
    description: "",
    scale,
    ...overrides,
  };
}

async function measurementsOf(userId: string) {
  const result = await ctx.dispatcher.invoke(
    "modules.biometrics.listMeasurements",
    {},
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`listMeasurements failed: ${result.error.code}`);
  return z.object({ items: z.array(z.looseObject({ id: z.string() })) }).parse(result.value).items;
}

describe("modules.biometrics.createMeasurement, for a scale", () => {
  test("creates a custom scale with the bounds and end labels the user chooses", async () => {
    const user = await ctx.createUser();
    const input = scaleInput({ min: 1, max: 5, lowLabel: " Barely ", highLabel: "Can't lift" });

    const result = await ctx.dispatcher.invoke(CREATE, input, ctx.as.user(user.id));

    const unit = "scale:1-5";
    const created = {
      id: input.id,
      origin: "custom",
      name: "Left shoulder discomfort",
      description: "",
      version: 1,
      hasReadings: false,
      hasEarlierReadings: false,
      recordable: true,
      inputs: [],
      definition: expect.any(String),
      dimension: null,
      canonicalUnit: unit,
      precision: { [unit]: 1 },
      limits: { min: { value: 1, unit }, max: { value: 5, unit } },
      minChartSpan: { value: 4, unit },
      scale: { min: 1, max: 5, lowLabel: "Barely", highLabel: "Can't lift" },
    };
    expect(result).toEqual({ ok: true, value: created, meta: { outcome: "created" } });
    expect((await measurementsOf(user.id)).at(-1)).toEqual(created);
  });

  test("end labels are optional; any whole-number bounds with min below max will do", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      CREATE,
      scaleInput({ min: -3, max: 3, lowLabel: "  " }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        canonicalUnit: "scale:-3-3",
        scale: { min: -3, max: 3, lowLabel: null, highLabel: null },
      },
    });
  });

  test("rejects bounds whose max is not above min, and over-long labels", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      CREATE,
      scaleInput({ min: 5, max: 5, highLabel: "x".repeat(41) }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: {
          violations: [
            { field: "scale.max", rule: "not_above_min" },
            { field: "scale.highLabel", rule: "too_long" },
          ],
        },
      },
    });
  });

  test("takes either a dimension or a scale, never both or neither", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);

    const both = await ctx.dispatcher.invoke(
      CREATE,
      scaleInput({ min: 0, max: 10 }, { dimension: "count" }),
      as,
    );
    const neither = await ctx.dispatcher.invoke(
      CREATE,
      { id: ctx.ids.next(), name: "Mood", description: "" },
      as,
    );

    expect(both).toMatchObject({ ok: false, error: { code: "invalid_input" } });
    expect(neither).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("records whole numbers within its bounds only, and is the user's scale metric", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const input = scaleInput({ min: 1, max: 5 });
    await ctx.dispatcher.invoke(CREATE, input, as);
    const record = (value: number) =>
      ctx.dispatcher.invoke(
        "modules.biometrics.recordReadings",
        {
          id: ctx.ids.next(),
          takenAt: "2026-03-01T08:00:00.000Z",
          readings: [
            { id: ctx.ids.next(), measurement: input.id, value: { value, unit: "scale:1-5" } },
          ],
        },
        as,
      );

    const outside = await record(6);
    const fraction = await record(2.5);
    const fine = await record(4);
    const metrics = await ctx.dispatcher.invoke("core.metrics.list", {}, as);

    expect(outside).toMatchObject({
      ok: false,
      error: { details: { violations: [{ field: "readings.0.value", rule: "outside_limits" }] } },
    });
    expect(fraction).toMatchObject({
      ok: false,
      error: { details: { violations: [{ field: "readings.0.value", rule: "not_whole_number" }] } },
    });
    expect(fine).toMatchObject({ ok: true });
    expect(metrics).toMatchObject({
      ok: true,
      value: {
        items: expect.arrayContaining([
          expect.objectContaining({
            id: `modules.biometrics.${input.id}`,
            name: "Left shoulder discomfort",
            canonicalUnit: "scale:1-5",
          }),
        ]),
      },
    });
  });
});

const CHANGE = "modules.biometrics.changeMeasurementDefinition";

const violation = (field: string, rule: string) => ({
  ok: false,
  error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
});

/** A custom 0–5 scale of `userId`'s with one reading of 4, taken on 1 February. */
async function scaleWithReading(userId: string) {
  const as = ctx.as.user(userId);
  const input = scaleInput({ min: 0, max: 5, lowLabel: "None", highLabel: "Worst" });
  await ctx.dispatcher.invoke(CREATE, input, as);
  await recordOn(userId, input.id, 4, "scale:0-5", "2026-02-01T08:00:00.000Z");
  return input.id;
}

async function recordOn(
  userId: string,
  measurement: string,
  value: number,
  unit: string,
  takenAt: string,
) {
  const result = await ctx.dispatcher.invoke(
    "modules.biometrics.recordReadings",
    {
      id: ctx.ids.next(),
      takenAt,
      readings: [{ id: ctx.ids.next(), measurement, value: { value, unit } }],
    },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`recordReadings failed: ${result.error.code}`);
}

describe("modules.biometrics.changeMeasurementDefinition", () => {
  test("new bounds make a new current definition; earlier readings keep theirs, unscaled", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const id = await scaleWithReading(user.id);
    const [before] = (await measurementsOf(user.id)).filter((measurement) => measurement.id === id);

    const changed = await ctx.dispatcher.invoke(
      CHANGE,
      { id, expectedVersion: 1, scale: { min: 0, max: 10, lowLabel: "None", highLabel: "Worst" } },
      as,
    );
    await recordOn(user.id, id, 8, "scale:0-10", "2026-02-20T08:00:00.000Z");
    const readings = await ctx.dispatcher.invoke(
      "modules.biometrics.listReadings",
      { measurement: id },
      as,
    );
    const values = await ctx.dispatcher.invoke(
      "modules.biometrics.metricValues",
      { metricId: `modules.biometrics.${id}` },
      as,
    );
    const [after] = (await measurementsOf(user.id)).filter((measurement) => measurement.id === id);

    expect(changed).toMatchObject({
      ok: true,
      value: { version: 2, canonicalUnit: "scale:0-10", scale: { min: 0, max: 10 } },
    });
    expect(after).toMatchObject({ hasReadings: true, hasEarlierReadings: true, version: 2 });
    expect(after?.definition).not.toBe(before?.definition);
    expect(readings).toMatchObject({
      ok: true,
      value: {
        items: [
          { value: { value: 8, unit: "scale:0-10" }, definition: after?.definition },
          { value: { value: 4, unit: "scale:0-5" }, definition: before?.definition },
        ],
      },
    });
    // Only readings under the current definition are the measurement's values.
    expect(values).toEqual({
      ok: true,
      value: [{ takenAt: "2026-02-20T08:00:00.000Z", value: { value: 8, unit: "scale:0-10" } }],
    });
  });

  test("a reading under an earlier definition is still corrected against its own bounds", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const id = await scaleWithReading(user.id);
    await ctx.dispatcher.invoke(CHANGE, { id, expectedVersion: 1, scale: { min: 0, max: 10 } }, as);
    const listed = await ctx.dispatcher.invoke(
      "modules.biometrics.listReadings",
      { measurement: id },
      as,
    );
    const reading = z
      .object({ items: z.array(z.object({ id: z.string() })) })
      .parse(listed.ok ? listed.value : null).items[0];
    if (!reading) throw new Error("The reading is listed");
    const edit = (value: number) =>
      ctx.dispatcher.invoke(
        "modules.biometrics.editReading",
        { id: reading.id, expectedVersion: 1, value: { value, unit: "scale:0-5" } },
        as,
      );

    const outside = await edit(7);
    const inside = await edit(5);

    expect(outside).toMatchObject({ ok: false, error: { code: "rule_violation" } });
    expect(inside).toMatchObject({ ok: true, value: { value: { value: 5, unit: "scale:0-5" } } });
  });

  test("new end labels reword the current definition in place", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const id = await scaleWithReading(user.id);
    const [before] = (await measurementsOf(user.id)).filter((measurement) => measurement.id === id);

    const changed = await ctx.dispatcher.invoke(
      CHANGE,
      { id, expectedVersion: 1, scale: { min: 0, max: 5, lowLabel: "Fine", highLabel: "" } },
      as,
    );
    const values = await ctx.dispatcher.invoke(
      "modules.biometrics.metricValues",
      { metricId: `modules.biometrics.${id}` },
      as,
    );

    expect(changed).toMatchObject({
      ok: true,
      value: {
        version: 2,
        definition: before?.definition,
        hasEarlierReadings: false,
        scale: { min: 0, max: 5, lowLabel: "Fine", highLabel: null },
      },
    });
    expect(values).toMatchObject({ ok: true, value: [{ value: { value: 4 } }] });
  });

  test("rejects changing the value type or a quantity's dimension", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const scaleId = await scaleWithReading(user.id);
    const quantityId = ctx.ids.next();
    await ctx.dispatcher.invoke(
      CREATE,
      { id: quantityId, name: "Glasses of water", description: "", dimension: "count" },
      as,
    );

    const scaleToQuantity = await ctx.dispatcher.invoke(
      CHANGE,
      { id: scaleId, expectedVersion: 1, dimension: "count" },
      as,
    );
    const quantityToScale = await ctx.dispatcher.invoke(
      CHANGE,
      { id: quantityId, expectedVersion: 1, scale: { min: 0, max: 10 } },
      as,
    );
    const otherDimension = await ctx.dispatcher.invoke(
      CHANGE,
      { id: quantityId, expectedVersion: 1, dimension: "mass" },
      as,
    );

    expect(scaleToQuantity).toMatchObject(violation("dimension", "value_type_fixed"));
    expect(quantityToScale).toMatchObject(violation("scale", "value_type_fixed"));
    expect(otherDimension).toMatchObject(violation("dimension", "dimension_fixed"));
  });

  test("checks the version, the bounds, and that the measurement is the user's own custom one", async () => {
    const user = await ctx.createUser();
    const other = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const id = await scaleWithReading(user.id);

    const stale = await ctx.dispatcher.invoke(
      CHANGE,
      { id, expectedVersion: 2, scale: { min: 0, max: 9 } },
      as,
    );
    const badBounds = await ctx.dispatcher.invoke(
      CHANGE,
      { id, expectedVersion: 1, scale: { min: 9, max: 0 } },
      as,
    );
    const othersMeasurement = await ctx.dispatcher.invoke(
      CHANGE,
      { id, expectedVersion: 1, scale: { min: 0, max: 9 } },
      ctx.as.user(other.id),
    );
    const standard = await ctx.dispatcher.invoke(
      CHANGE,
      { id: "pain", expectedVersion: 1, scale: { min: 0, max: 5 } },
      as,
    );

    expect(stale).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(badBounds).toMatchObject({
      ok: false,
      error: { details: { violations: [{ field: "scale.max", rule: "not_above_min" }] } },
    });
    expect(othersMeasurement).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(standard).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});
