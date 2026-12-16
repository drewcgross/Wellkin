import { seededRandom, seededUuidV7 } from "@wellkin/core";
import { runSeed } from "@wellkin/core/seed";
import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { type SeedReading, writeSeedReadings } from "../../seed.ts";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const METRIC_VALUES = "modules.biometrics.metricValues";

async function log(userId: string, measure: string, value: number, unit: string, takenAt: string) {
  const id = ctx.ids.next();
  const result = await ctx.dispatcher.invoke(
    "modules.biometrics.recordReadings",
    { id: ctx.ids.next(), takenAt, readings: [{ id, measure, value: { value, unit } }] },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`recordReadings failed: ${result.error.code}`);
  return id;
}

describe("core.metrics.list with Biometrics registered", () => {
  test("offers a measure as a level metric read through metricValues", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("core.metrics.list", {}, ctx.as.user(user.id));

    // The full catalogue is in standard-catalogue.int.test.ts.
    expect(result).toMatchObject({
      ok: true,
      value: {
        items: expect.arrayContaining([
          {
            id: "modules.biometrics.weight",
            name: "Weight",
            dimension: "mass",
            canonicalUnit: "kg",
            precision: { kg: 0.1, lb: 0.1 },
            limits: { min: { value: 20, unit: "kg" }, max: { value: 400, unit: "kg" } },
            kind: "level",
            values: METRIC_VALUES,
          },
          {
            id: "modules.biometrics.body-fat",
            name: "Body fat",
            dimension: "percent",
            canonicalUnit: "percent",
            precision: { percent: 0.1 },
            limits: { min: { value: 0, unit: "percent" }, max: { value: 100, unit: "percent" } },
            kind: "level",
            values: METRIC_VALUES,
          },
          {
            id: "modules.biometrics.waist",
            name: "Waist",
            dimension: "length",
            canonicalUnit: "cm",
            precision: { cm: 0.1, in: 0.25 },
            limits: { min: { value: 40, unit: "cm" }, max: { value: 250, unit: "cm" } },
            kind: "level",
            values: METRIC_VALUES,
          },
        ]),
      },
    });
  });
});

describe("modules.biometrics.metricValues", () => {
  test("returns the user's readings of the metric's measure, oldest first, in canonical units", async () => {
    const user = await ctx.createUser();
    const other = await ctx.createUser();
    await log(user.id, "weight", 82, "kg", "2026-02-28T08:00:00.000Z");
    await log(user.id, "weight", 180, "lb", "2026-02-20T08:00:00.000Z");
    await log(user.id, "waist", 90, "cm", "2026-02-25T08:00:00.000Z");
    await log(other.id, "weight", 70, "kg", "2026-02-26T08:00:00.000Z");

    const result = await ctx.dispatcher.invoke(
      METRIC_VALUES,
      { metricId: "modules.biometrics.weight" },
      ctx.as.user(user.id),
    );

    expect(result).toEqual({
      ok: true,
      value: [
        {
          takenAt: "2026-02-20T08:00:00.000Z",
          value: { value: 180 * 0.45359237, unit: "kg" },
        },
        { takenAt: "2026-02-28T08:00:00.000Z", value: { value: 82, unit: "kg" } },
      ],
    });
  });

  test("keeps only readings taken from `from` (inclusive) to `to` (exclusive)", async () => {
    const user = await ctx.createUser();
    await log(user.id, "body-fat", 23, "percent", "2026-02-01T00:00:00.000Z");
    await log(user.id, "body-fat", 22, "percent", "2026-02-10T00:00:00.000Z");
    await log(user.id, "body-fat", 21, "percent", "2026-02-20T00:00:00.000Z");

    const result = await ctx.dispatcher.invoke(
      METRIC_VALUES,
      {
        metricId: "modules.biometrics.body-fat",
        from: "2026-02-01T00:00:00.000Z",
        to: "2026-02-20T00:00:00.000Z",
      },
      ctx.as.user(user.id),
    );

    expect(result).toEqual({
      ok: true,
      value: [
        { takenAt: "2026-02-01T00:00:00.000Z", value: { value: 23, unit: "percent" } },
        { takenAt: "2026-02-10T00:00:00.000Z", value: { value: 22, unit: "percent" } },
      ],
    });
  });

  test("keeps only the newest `last` readings in the window, still oldest first", async () => {
    const user = await ctx.createUser();
    await log(user.id, "waist", 92, "cm", "2026-02-01T00:00:00.000Z");
    await log(user.id, "waist", 91, "cm", "2026-02-10T00:00:00.000Z");
    await log(user.id, "waist", 90, "cm", "2026-02-20T00:00:00.000Z");

    const newestTwo = await ctx.dispatcher.invoke(
      METRIC_VALUES,
      { metricId: "modules.biometrics.waist", last: 2 },
      ctx.as.user(user.id),
    );
    const latestBefore = await ctx.dispatcher.invoke(
      METRIC_VALUES,
      { metricId: "modules.biometrics.waist", to: "2026-02-20T00:00:00.000Z", last: 1 },
      ctx.as.user(user.id),
    );

    expect(newestTwo).toEqual({
      ok: true,
      value: [
        { takenAt: "2026-02-10T00:00:00.000Z", value: { value: 91, unit: "cm" } },
        { takenAt: "2026-02-20T00:00:00.000Z", value: { value: 90, unit: "cm" } },
      ],
    });
    expect(latestBefore).toEqual({
      ok: true,
      value: [{ takenAt: "2026-02-10T00:00:00.000Z", value: { value: 91, unit: "cm" } }],
    });
  });

  test("leaves out deleted readings", async () => {
    const user = await ctx.createUser();
    await log(user.id, "weight", 82, "kg", "2026-02-27T08:00:00.000Z");
    const deleted = await log(user.id, "weight", 81, "kg", "2026-02-28T08:00:00.000Z");
    const deletion = await ctx.dispatcher.invoke(
      "modules.biometrics.deleteReading",
      { id: deleted, expectedVersion: 1 },
      ctx.as.user(user.id),
    );
    expect(deletion.ok).toBe(true);

    const result = await ctx.dispatcher.invoke(
      METRIC_VALUES,
      { metricId: "modules.biometrics.weight" },
      ctx.as.user(user.id),
    );

    expect(result).toEqual({
      ok: true,
      value: [{ takenAt: "2026-02-27T08:00:00.000Z", value: { value: 82, unit: "kg" } }],
    });
  });

  test("is empty before the first reading", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      METRIC_VALUES,
      { metricId: "modules.biometrics.waist" },
      ctx.as.user(user.id),
    );

    expect(result).toEqual({ ok: true, value: [] });
  });

  test("refuses a metric Biometrics does not offer", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      METRIC_VALUES,
      { metricId: "modules.goals.weight" },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ path: ["metricId"] }] } },
    });
  });

  test("refuses a window that is not ISO instants", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      METRIC_VALUES,
      { metricId: "modules.biometrics.weight", from: "last month" },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("is denied to an agent", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      METRIC_VALUES,
      { metricId: "modules.biometrics.weight" },
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  // Seeding the 5,000 writes 10,000 rows, each with a history row: about 1.2 s alone, several
  // times that when the full suite loads the database.
  test("returns 5,000 points but fails with too_many_points above that", {
    timeout: 20_000,
  }, async () => {
    const user = await ctx.createUser();
    const start = Date.parse("2020-01-01T00:00:00.000Z");
    const hour = 60 * 60 * 1000;
    const takenAt = (index: number) => new Date(start + index * hour).toISOString();
    // The first 5,000 seeded, so only the one past the cap goes through recordReadings.
    const random = seededRandom(1);
    const readings = Array.from({ length: 5_000 }, (_, index): SeedReading => {
      const at = new Date(takenAt(index));
      return {
        id: seededUuidV7(at, random),
        measure: "weight",
        entered: { value: 80, unit: "kg" },
        takenAt: at,
        note: null,
        loggedAt: at,
        edits: [],
        deletedAt: null,
      };
    });
    await runSeed(ctx.db, ctx.ids, ctx.clock, (tx) =>
      writeSeedReadings(tx, user.id, readings, ctx.clock.now()),
    );
    const input = { metricId: "modules.biometrics.weight" };

    const atCap = await ctx.dispatcher.invoke(METRIC_VALUES, input, ctx.as.user(user.id));
    await log(user.id, "weight", 80, "kg", takenAt(5_000));
    const overCap = await ctx.dispatcher.invoke(METRIC_VALUES, input, ctx.as.user(user.id));

    expect(atCap.ok && Array.isArray(atCap.value) && atCap.value.length).toBe(5_000);
    expect(overCap).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "from", rule: "too_many_points" }] },
      },
    });
  });
});
