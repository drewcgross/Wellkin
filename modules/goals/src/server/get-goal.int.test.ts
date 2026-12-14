import { describe, expect, test } from "vitest";
import { createGoalsTestKit, valueOf } from "./testing/goals-test-kit.ts";

// Now is 2026-03-01T09:30:00Z.
const { ctx, scale, dark } = await createGoalsTestKit();

const GET_GOAL = "modules.goals.getGoal";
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
        deadline: "2026-06-30",
      },
      ctx.as.user(userId),
    ),
  );
  return id;
}

describe("modules.goals.getGoal", () => {
  test("gets one of the user's goals with its progress", async () => {
    const user = await ctx.createUser();
    scale.record(user.id, WEIGHT, 82, "2026-02-27T08:00:00Z");
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(GET_GOAL, { id }, ctx.as.user(user.id));

    expect(result).toEqual({
      ok: true,
      value: {
        id,
        metricId: WEIGHT,
        kind: "reach",
        direction: "at_most",
        target: { value: 80, unit: "kg" },
        deadline: "2026-06-30",
        state: "active",
        closingNote: null,
        closedAt: null,
        version: 1,
        createdAt: "2026-03-01T09:30:00.000Z",
        updatedAt: "2026-03-01T09:30:00.000Z",
        deadlinePassed: false,
        progress: {
          available: true,
          current: { takenAt: "2026-02-27T08:00:00.000Z", value: { value: 82, unit: "kg" } },
          remaining: { value: 2, unit: "kg" },
          met: false,
          firstMetAt: null,
        },
      },
    });
  });

  test("returns not_found for a goal that does not exist or is another user's", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const id = await setGoal(owner.id);

    const missing = await ctx.dispatcher.invoke(
      GET_GOAL,
      { id: ctx.ids.next() },
      ctx.as.user(owner.id),
    );
    const notTheirs = await ctx.dispatcher.invoke(GET_GOAL, { id }, ctx.as.user(other.id));

    expect(missing).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(notTheirs).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("gets a goal whose metric's module is dark, with progress unavailable", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await dark().invoke(GET_GOAL, { id }, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: true, value: { id, progress: { available: false } } });
  });

  test("gets a goal whose metric is now a scale, its unit no longer the target's, with progress unavailable", async () => {
    const user = await ctx.createUser();
    const custom = {
      id: "modules.scale.custom-shoulder",
      name: { text: "Shoulder" },
      values: "modules.scale.metricValues",
    };
    // Goals cannot yet set a target on a scale, so the goal is set while the metric is a quantity.
    scale.declare(user.id, {
      ...custom,
      dimension: "percent",
      canonicalUnit: "percent",
      precision: { percent: 1 },
      kind: "level",
    });
    const id = ctx.ids.next();
    valueOf(
      await ctx.dispatcher.invoke(
        "modules.goals.createGoal",
        {
          id,
          metricId: custom.id,
          kind: "reach",
          direction: "at_most",
          target: { value: 20, unit: "percent" },
          deadline: null,
        },
        ctx.as.user(user.id),
      ),
    );
    scale.declare(user.id, { ...custom, scale: { min: 0, max: 10 } });

    const result = await ctx.dispatcher.invoke(GET_GOAL, { id }, ctx.as.user(user.id));

    expect(result).toMatchObject({
      ok: true,
      value: { id, target: { value: 20, unit: "percent" }, progress: { available: false } },
    });
  });

  test("rejects an id that is not a UUID as invalid_input", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(GET_GOAL, { id: "goal-1" }, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("is denied to an agent", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(GET_GOAL, { id }, ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});
