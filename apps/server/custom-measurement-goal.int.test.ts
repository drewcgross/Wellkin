import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { serverModules } from "./modules.ts";

// A custom measurement is usable in goals like a standard one, through core's per-user metrics: Goals
// knows nothing of Biometrics. Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: serverModules });

async function customMeasurementWithReading(userId: string) {
  const as = ctx.as.user(userId);
  const id = ctx.ids.next();
  await ctx.dispatcher.invoke(
    "modules.biometrics.createMeasurement",
    { id, name: "Glasses of water", description: "", dimension: "count" },
    as,
  );
  await ctx.dispatcher.invoke(
    "modules.biometrics.recordReadings",
    {
      id: ctx.ids.next(),
      takenAt: "2026-03-01T07:15:00.000Z",
      readings: [{ id: ctx.ids.next(), measurement: id, value: { value: 6, unit: "count" } }],
    },
    as,
  );
  return `modules.biometrics.${id}`;
}

const goalOn = (metricId: string) => ({
  id: ctx.ids.next(),
  metricId,
  kind: "reach",
  direction: "at_least",
  target: { value: 8, unit: "count" },
});

describe("a goal on a custom measurement", () => {
  test("is created for its owner, with progress from the measurement's readings", async () => {
    const user = await ctx.createUser();
    const metricId = await customMeasurementWithReading(user.id);

    const result = await ctx.dispatcher.invoke(
      "modules.goals.createGoal",
      goalOn(metricId),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { metricId, progress: { available: true, met: false } },
    });
  });

  test("cannot be created by another user", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const metricId = await customMeasurementWithReading(owner.id);

    const result = await ctx.dispatcher.invoke(
      "modules.goals.createGoal",
      goalOn(metricId),
      ctx.as.user(other.id),
    );

    // To anyone else the metric does not exist.
    expect(result).toMatchObject({ ok: false, error: { code: "unavailable" } });
  });
});

describe("a goal on a custom scale", () => {
  test("becomes unavailable once the scale's bounds change, and stays listed", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const id = ctx.ids.next();
    await ctx.dispatcher.invoke(
      "modules.biometrics.createMeasurement",
      { id, name: "Shoulder discomfort", description: "", scale: { min: 0, max: 5 } },
      as,
    );
    await ctx.dispatcher.invoke(
      "modules.biometrics.recordReadings",
      {
        id: ctx.ids.next(),
        takenAt: "2026-03-01T07:15:00.000Z",
        readings: [{ id: ctx.ids.next(), measurement: id, value: { value: 3, unit: "scale:0-5" } }],
      },
      as,
    );
    const goal = await ctx.dispatcher.invoke(
      "modules.goals.createGoal",
      {
        id: ctx.ids.next(),
        metricId: `modules.biometrics.${id}`,
        kind: "reach",
        direction: "at_most",
        target: { value: 1, unit: "scale:0-5" },
      },
      as,
    );

    await ctx.dispatcher.invoke(
      "modules.biometrics.changeMeasurementDefinition",
      { id, expectedVersion: 1, scale: { min: 0, max: 10 } },
      as,
    );
    const listed = await ctx.dispatcher.invoke("modules.goals.listGoals", { state: "active" }, as);

    expect(goal).toMatchObject({ ok: true, value: { progress: { available: true } } });
    expect(listed).toMatchObject({
      ok: true,
      value: {
        items: [{ metricId: `modules.biometrics.${id}`, progress: { available: false } }],
      },
    });
  });
});
