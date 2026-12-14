import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { serverModules } from "./modules.ts";

// A goal on a derived measure (spec #51 "Derived measures", requirements §4 scenario 6): Goals
// reads BMI through core's metrics like any measure, knowing nothing of Biometrics.
const ctx = await createTestContext({
  now: new Date("2026-03-01T09:30:00Z"),
  modules: serverModules,
});

async function invoke(id: string, input: unknown, userId: string) {
  const result = await ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
  if (!result.ok) throw new Error(`${id} failed: ${result.error.code}`);
  return result.value;
}

const record = (userId: string, takenAt: string, readings: [string, number, string][]) =>
  invoke(
    "modules.biometrics.recordReadings",
    {
      id: ctx.ids.next(),
      takenAt,
      readings: readings.map(([measure, value, unit]) => ({
        id: ctx.ids.next(),
        measure,
        value: { value, unit },
      })),
    },
    userId,
  );

describe("a goal on BMI", () => {
  test("tracks the derived value, met once a later weight brings BMI to the target", async () => {
    const user = await ctx.createUser();
    await record(user.id, "2025-06-01T08:00:00.000Z", [["height", 200, "cm"]]);
    await record(user.id, "2026-02-01T08:00:00.000Z", [["weight", 100, "kg"]]);
    const goal = {
      id: ctx.ids.next(),
      metricId: "modules.biometrics.bmi",
      kind: "reach",
      direction: "at_most",
      target: { value: 24, unit: "kg-per-m2" },
    };
    await invoke("modules.goals.createGoal", goal, user.id);

    expect(await invoke("modules.goals.getGoal", { id: goal.id }, user.id)).toMatchObject({
      target: { value: 24, unit: "kg-per-m2" },
      progress: { available: true, met: false },
    });

    await record(user.id, "2026-02-20T08:00:00.000Z", [["weight", 95, "kg"]]);

    expect(await invoke("modules.goals.getGoal", { id: goal.id }, user.id)).toMatchObject({
      progress: { available: true, met: true },
    });
    expect(await invoke("modules.goals.goalValues", { id: goal.id }, user.id)).toEqual([
      { takenAt: "2026-02-01T08:00:00.000Z", value: { value: 25, unit: "kg-per-m2" } },
      { takenAt: "2026-02-20T08:00:00.000Z", value: { value: 23.75, unit: "kg-per-m2" } },
    ]);
  });
});
