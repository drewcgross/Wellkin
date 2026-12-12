import { describe, expect, test } from "vitest";
import { createGoalsTestKit, valueOf } from "./testing/goals-test-kit.ts";

// Now is 2026-03-01T09:30:00Z.
const { ctx, scale } = await createGoalsTestKit();

const LIST_GOAL_METRICS = "modules.goals.listGoalMetrics";

describe("modules.goals.listGoalMetrics", () => {
  test("lists every metric a goal can be set on, with its latest value and active goal", async () => {
    const user = await ctx.createUser();
    scale.record(user.id, "modules.scale.weight", 84, "2026-02-01T08:00:00Z");
    scale.record(user.id, "modules.scale.weight", 83.5, "2026-02-27T08:00:00Z");
    const goalId = ctx.ids.next();
    valueOf(
      await ctx.dispatcher.invoke(
        "modules.goals.createGoal",
        {
          id: goalId,
          metricId: "modules.scale.weight",
          kind: "reach",
          direction: "at_most",
          target: { value: 80, unit: "kg" },
        },
        ctx.as.user(user.id),
      ),
    );

    const result = await ctx.dispatcher.invoke(LIST_GOAL_METRICS, {}, ctx.as.user(user.id));

    expect(result).toEqual({
      ok: true,
      value: {
        items: [
          {
            id: "modules.scale.weight",
            name: "Weight",
            dimension: "mass",
            canonicalUnit: "kg",
            precision: { kg: 0.1, lb: 0.1 },
            limits: { min: { value: 20, unit: "kg" }, max: { value: 400, unit: "kg" } },
            latest: { takenAt: "2026-02-27T08:00:00.000Z", value: { value: 83.5, unit: "kg" } },
            activeGoalId: goalId,
          },
          {
            id: "modules.scale.body-fat",
            name: "Body fat",
            dimension: "percent",
            canonicalUnit: "percent",
            precision: { percent: 0.1 },
            limits: { min: { value: 0, unit: "percent" }, max: { value: 100, unit: "percent" } },
            latest: null,
            activeGoalId: null,
          },
          {
            id: "modules.scale.reach",
            name: "Reach",
            dimension: "length",
            canonicalUnit: "cm",
            precision: { cm: 0.1, in: 0.25 },
            limits: null,
            latest: null,
            activeGoalId: null,
          },
        ],
      },
    });
  });

  test("rejects unknown input as invalid_input", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      LIST_GOAL_METRICS,
      { userId: user.id },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("is denied to an agent", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(LIST_GOAL_METRICS, {}, ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});
