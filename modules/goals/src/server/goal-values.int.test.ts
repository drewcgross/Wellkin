import { describe, expect, test } from "vitest";
import { createGoalsTestKit, valueOf } from "./testing/goals-test-kit.ts";

// Now is 2026-03-01T09:30:00Z.
const { ctx, scale, dark } = await createGoalsTestKit();

const GOAL_VALUES = "modules.goals.goalValues";
const WEIGHT = "modules.scale.weight";

async function setGoal(userId: string) {
  const id = ctx.ids.next();
  valueOf(
    await ctx.dispatcher.invoke(
      "modules.goals.createGoal",
      {
        id,
        metricId: WEIGHT,
        kind: "reach",
        direction: "at_most",
        target: { value: 80, unit: "kg" },
      },
      ctx.as.user(userId),
    ),
  );
  return id;
}

describe("modules.goals.goalValues", () => {
  test("returns the goal's metric values in the window, oldest first, in its canonical unit", async () => {
    const user = await ctx.createUser();
    scale.record(user.id, WEIGHT, 84, "2026-01-01T08:00:00Z");
    scale.record(user.id, WEIGHT, 83, "2026-02-01T08:00:00Z");
    scale.record(user.id, WEIGHT, 82, "2026-02-20T08:00:00Z");
    scale.record(user.id, "modules.scale.body-fat", 20, "2026-02-10T08:00:00Z");
    const id = await setGoal(user.id);

    const all = await ctx.dispatcher.invoke(GOAL_VALUES, { id }, ctx.as.user(user.id));
    const windowed = await ctx.dispatcher.invoke(
      GOAL_VALUES,
      { id, from: "2026-02-01T08:00:00.000Z", to: "2026-02-20T08:00:00.000Z" },
      ctx.as.user(user.id),
    );

    expect(all).toEqual({
      ok: true,
      value: [
        { takenAt: "2026-01-01T08:00:00.000Z", value: { value: 84, unit: "kg" } },
        { takenAt: "2026-02-01T08:00:00.000Z", value: { value: 83, unit: "kg" } },
        { takenAt: "2026-02-20T08:00:00.000Z", value: { value: 82, unit: "kg" } },
      ],
    });
    expect(windowed).toEqual({
      ok: true,
      value: [{ takenAt: "2026-02-01T08:00:00.000Z", value: { value: 83, unit: "kg" } }],
    });
  });

  test("returns unavailable while the metric's module is dark", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await dark().invoke(GOAL_VALUES, { id }, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "unavailable" } });
  });

  test("returns not_found for another user's goal", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const id = await setGoal(owner.id);

    const result = await ctx.dispatcher.invoke(GOAL_VALUES, { id }, ctx.as.user(other.id));

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("rejects a window that is not ISO instants as invalid_input", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(
      GOAL_VALUES,
      { id, from: "last month" },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("is denied to an agent", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(GOAL_VALUES, { id }, ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});
