import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { biometricsServer } from "../../server.ts";

// Custom measurements work like standard ones everywhere, and only for their owner. Now is
// 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const RECORD = "modules.biometrics.recordReadings";
const TAKEN_AT = "2026-03-01T07:15:00.000Z";

async function createMeasurement(userId: string, dimension: string, name = "Shoulder reach") {
  const id = ctx.ids.next();
  const result = await ctx.dispatcher.invoke(
    "modules.biometrics.createMeasurement",
    { id, name, description: "", dimension },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`createMeasurement failed: ${result.error.code}`);
  return id;
}

const recordingOf = (measurement: string, value: number, unit: string) => ({
  id: ctx.ids.next(),
  takenAt: TAKEN_AT,
  readings: [{ id: ctx.ids.next(), measurement, value: { value, unit } }],
});

const noSuchMeasurement = (path: (string | number)[]) => ({
  ok: false,
  error: { code: "invalid_input", details: { issues: [{ path }] } },
});

describe("custom measurements in use", () => {
  test("record in any unit of the dimension, stored canonically, then listed, read and charted", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const measurement = await createMeasurement(user.id, "length");
    const input = recordingOf(measurement, 10, "in");

    const recorded = await ctx.dispatcher.invoke(RECORD, input, as);
    const listed = await ctx.dispatcher.invoke(
      "modules.biometrics.listReadings",
      { measurement },
      as,
    );
    const points = await ctx.dispatcher.invoke(
      "modules.biometrics.metricValues",
      { metricId: `modules.biometrics.${measurement}` },
      as,
    );

    const value = { value: 25.4, unit: "cm" };
    expect(recorded).toMatchObject({ ok: true, value: { readings: [{ measurement, value }] } });
    expect(listed).toMatchObject({ ok: true, value: { items: [{ measurement, value }] } });
    expect(points).toEqual({ ok: true, value: [{ takenAt: TAKEN_AT, value }] });
  });

  test("records a custom measurement together with a standard one", async () => {
    const user = await ctx.createUser();
    const measurement = await createMeasurement(user.id, "count");
    const input = {
      id: ctx.ids.next(),
      takenAt: TAKEN_AT,
      readings: [
        { id: ctx.ids.next(), measurement: "weight", value: { value: 82.4, unit: "kg" } },
        { id: ctx.ids.next(), measurement, value: { value: 6, unit: "count" } },
      ],
    };

    const result = await ctx.dispatcher.invoke(RECORD, input, ctx.as.user(user.id));
    const retry = await ctx.dispatcher.invoke(RECORD, input, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: true, meta: { outcome: "created" } });
    expect(retry).toMatchObject({ ok: true, meta: { outcome: "replayed" } });
  });

  test.each([
    ["a negative count", "count", -1, "count"],
    ["a temperature beyond the dimension's sanity bounds", "temperature", 500, "celsius"],
  ])("rejects %s as outside_limits", async (_, dimension, value, unit) => {
    const user = await ctx.createUser();
    const measurement = await createMeasurement(user.id, dimension);

    const result = await ctx.dispatcher.invoke(
      RECORD,
      recordingOf(measurement, value, unit),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "readings.0.value", rule: "outside_limits" }] },
      },
    });
  });

  test("a count is of whole things: a fraction is not_whole_number, recorded or corrected", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const measurement = await createMeasurement(user.id, "count");
    const input = recordingOf(measurement, 6, "count");
    await ctx.dispatcher.invoke(RECORD, input, as);

    const recorded = await ctx.dispatcher.invoke(
      RECORD,
      recordingOf(measurement, 2.5, "count"),
      as,
    );
    const corrected = await ctx.dispatcher.invoke(
      "modules.biometrics.editReading",
      { id: input.readings[0]!.id, value: { value: 6.5, unit: "count" }, expectedVersion: 1 },
      as,
    );

    expect(recorded).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "readings.0.value", rule: "not_whole_number" }] },
      },
    });
    expect(corrected).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "value", rule: "not_whole_number" }] },
      },
    });
  });

  test("corrects a custom reading's value within the dimension's bounds", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const measurement = await createMeasurement(user.id, "count");
    const input = recordingOf(measurement, 6, "count");
    await ctx.dispatcher.invoke(RECORD, input, as);
    const id = input.readings[0]!.id;

    const negative = await ctx.dispatcher.invoke(
      "modules.biometrics.editReading",
      { id, value: { value: -2, unit: "count" }, expectedVersion: 1 },
      as,
    );
    const corrected = await ctx.dispatcher.invoke(
      "modules.biometrics.editReading",
      { id, value: { value: 7, unit: "count" }, expectedVersion: 1 },
      as,
    );

    expect(negative).toMatchObject({ ok: false, error: { code: "rule_violation" } });
    expect(corrected).toMatchObject({ ok: true, value: { value: { value: 7, unit: "count" } } });
  });

  test("publishes each custom measurement as a metric for its owner alone, named as typed", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const measurement = await createMeasurement(owner.id, "count", "Glasses of water");

    const mine = await ctx.dispatcher.invoke("core.metrics.list", {}, ctx.as.user(owner.id));
    const theirs = await ctx.dispatcher.invoke("core.metrics.list", {}, ctx.as.user(other.id));

    const metric = {
      id: `modules.biometrics.${measurement}`,
      name: "Glasses of water",
      dimension: "count",
      canonicalUnit: "count",
      precision: { count: 1 },
      limits: { min: { value: 0, unit: "count" }, max: { value: 1_000_000_000, unit: "count" } },
      kind: "level",
      values: "modules.biometrics.metricValues",
    };
    expect(mine).toMatchObject({ ok: true, value: { items: expect.arrayContaining([metric]) } });
    expect(theirs).toMatchObject({
      ok: true,
      value: { items: expect.not.arrayContaining([expect.objectContaining({ id: metric.id })]) },
    });
  });

  test("is a check-in member for its owner alone", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const measurement = await createMeasurement(owner.id, "count", "Glasses of water");
    const checkIn = (members: string[]) => ({ id: ctx.ids.next(), name: "Evening", members });

    const owned = await ctx.dispatcher.invoke(
      "modules.biometrics.createCheckIn",
      checkIn(["weight", measurement]),
      ctx.as.user(owner.id),
    );
    const notOwned = await ctx.dispatcher.invoke(
      "modules.biometrics.createCheckIn",
      checkIn(["weight", measurement]),
      ctx.as.user(other.id),
    );

    expect(owned).toMatchObject({ ok: true, value: { members: ["weight", measurement] } });
    expect(notOwned).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "members.1", rule: "not_recordable" }] },
      },
    });
  });

  test("another user can never record, list, read, correct or chart someone's custom measurement", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const measurement = await createMeasurement(owner.id, "count");
    const input = recordingOf(measurement, 6, "count");
    await ctx.dispatcher.invoke(RECORD, input, ctx.as.user(owner.id));
    const as = ctx.as.user(other.id);
    const readingId = input.readings[0]!.id;

    const recorded = await ctx.dispatcher.invoke(RECORD, recordingOf(measurement, 1, "count"), as);
    const listed = await ctx.dispatcher.invoke(
      "modules.biometrics.listReadings",
      { measurement },
      as,
    );
    const points = await ctx.dispatcher.invoke(
      "modules.biometrics.metricValues",
      { metricId: `modules.biometrics.${measurement}` },
      as,
    );
    const read = await ctx.dispatcher.invoke(
      "modules.biometrics.getReading",
      { id: readingId },
      as,
    );
    const corrected = await ctx.dispatcher.invoke(
      "modules.biometrics.editReading",
      { id: readingId, value: { value: 1, unit: "count" }, expectedVersion: 1 },
      as,
    );

    expect(recorded).toMatchObject(noSuchMeasurement(["readings", 0, "measurement"]));
    expect(listed).toMatchObject(noSuchMeasurement(["measurement"]));
    expect(points).toMatchObject(noSuchMeasurement(["metricId"]));
    expect(read).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(corrected).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});
