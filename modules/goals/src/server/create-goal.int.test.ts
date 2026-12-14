import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { goalsServer } from "../../server.ts";
import { valueOf } from "./testing/goals-test-kit.ts";
import { createScaleModule } from "./testing/scale-module.ts";

// Now is 2026-03-01T09:30:00Z.
const scale = createScaleModule();
const ctx = await createTestContext({ modules: [scale.module, goalsServer] });

const CREATE_GOAL = "modules.goals.createGoal";
const LIST_GOALS = "modules.goals.listGoals";

function weightGoal(overrides: Record<string, unknown> = {}) {
  return {
    id: ctx.ids.next(),
    metricId: "modules.scale.weight",
    kind: "reach",
    direction: "at_most",
    target: { value: 80, unit: "kg" },
    ...overrides,
  };
}

async function activeGoalsOf(userId: string) {
  const result = await ctx.dispatcher.invoke(LIST_GOALS, { state: "active" }, ctx.as.user(userId));
  return z.object({ items: z.array(z.unknown()) }).parse(valueOf(result)).items;
}

function ruleViolation(field: string, rule: string) {
  return {
    ok: false,
    error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
  };
}

describe("modules.goals.createGoal", () => {
  test("stores an active reach-a-value goal and returns it with its progress, created", async () => {
    const user = await ctx.createUser();
    scale.record(user.id, "modules.scale.weight", 84.2, "2026-02-28T07:00:00Z");
    const input = weightGoal({ deadline: "2026-06-30" });

    const result = await ctx.dispatcher.invoke(CREATE_GOAL, input, ctx.as.user(user.id));

    const goal = {
      id: input.id,
      metricId: "modules.scale.weight",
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
        current: { takenAt: "2026-02-28T07:00:00.000Z", value: { value: 84.2, unit: "kg" } },
        remaining: { value: expect.closeTo(4.2, 10), unit: "kg" },
        met: false,
        firstMetAt: null,
      },
    };
    expect(result).toEqual({ ok: true, value: goal, meta: { outcome: "created" } });
    expect(await activeGoalsOf(user.id)).toEqual([goal]);
  });

  test("converts a target in any unit of the metric's dimension to its canonical unit", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      CREATE_GOAL,
      weightGoal({ target: { value: 180, unit: "lb" } }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { target: { value: 81.6466266, unit: "kg" } },
    });
  });

  test("allows no deadline, and a deadline of today in the user's timezone", async () => {
    // 09:30 UTC is still 28 February in Pago Pago (UTC-11).
    const user = await ctx.createUser({ timeZone: "Pacific/Pago_Pago" });
    const as = ctx.as.user(user.id);

    const none = await ctx.dispatcher.invoke(CREATE_GOAL, weightGoal(), as);
    const today = await ctx.dispatcher.invoke(
      CREATE_GOAL,
      weightGoal({
        metricId: "modules.scale.body-fat",
        target: { value: 20, unit: "percent" },
        deadline: "2026-02-28",
      }),
      as,
    );

    expect(none).toMatchObject({ ok: true, value: { deadline: null } });
    expect(today).toMatchObject({ ok: true, value: { deadline: "2026-02-28" } });
  });

  test("rejects a deadline before today in the user's timezone as a rule_violation", async () => {
    const user = await ctx.createUser({ timeZone: "Pacific/Pago_Pago" });

    const result = await ctx.dispatcher.invoke(
      CREATE_GOAL,
      weightGoal({ deadline: "2026-02-27" }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject(ruleViolation("deadline", "in_past"));
    expect(await activeGoalsOf(user.id)).toEqual([]);
  });

  test.each([
    ["below the minimum", { value: 19.9, unit: "kg" }],
    ["above the maximum", { value: 400.1, unit: "kg" }],
    ["above the maximum once converted", { value: 882, unit: "lb" }],
  ])(
    "rejects a target %s of the metric's limits as a rule_violation on target",
    async (_, target) => {
      const user = await ctx.createUser();

      const result = await ctx.dispatcher.invoke(
        CREATE_GOAL,
        weightGoal({ target }),
        ctx.as.user(user.id),
      );

      expect(result).toMatchObject(ruleViolation("target", "outside_limits"));
      expect(await activeGoalsOf(user.id)).toEqual([]);
    },
  );

  test("accepts any target on a metric with no limits", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      CREATE_GOAL,
      weightGoal({
        metricId: "modules.scale.reach",
        direction: "at_least",
        target: { value: 9000, unit: "cm" },
      }),
      ctx.as.user(user.id),
    );

    expect(result.ok).toBe(true);
  });

  test("rejects a second active goal on the same metric as a rule_violation on metricId", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const first = weightGoal();
    await ctx.dispatcher.invoke(CREATE_GOAL, first, as);

    const second = await ctx.dispatcher.invoke(
      CREATE_GOAL,
      weightGoal({ target: { value: 75, unit: "kg" } }),
      as,
    );

    expect(second).toMatchObject(ruleViolation("metricId", "already_active"));
    expect(await activeGoalsOf(user.id)).toMatchObject([{ id: first.id }]);
  });

  test("lets each user have their own active goal on a metric", async () => {
    const one = await ctx.createUser();
    const other = await ctx.createUser();
    await ctx.dispatcher.invoke(CREATE_GOAL, weightGoal(), ctx.as.user(one.id));

    const result = await ctx.dispatcher.invoke(CREATE_GOAL, weightGoal(), ctx.as.user(other.id));

    expect(result.ok).toBe(true);
  });

  test("reports every broken rule at once", async () => {
    const user = await ctx.createUser();
    await ctx.dispatcher.invoke(CREATE_GOAL, weightGoal(), ctx.as.user(user.id));

    const result = await ctx.dispatcher.invoke(
      CREATE_GOAL,
      weightGoal({ target: { value: 1, unit: "kg" }, deadline: "2026-02-01" }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      error: {
        code: "rule_violation",
        details: {
          violations: [
            { field: "metricId", rule: "already_active" },
            { field: "target", rule: "outside_limits" },
            { field: "deadline", rule: "in_past" },
          ],
        },
      },
    });
  });

  test("replays a retried create with the same id and input, storing it once", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const input = weightGoal({ deadline: "2026-06-30" });
    const first = await ctx.dispatcher.invoke(CREATE_GOAL, input, as);

    const retried = await ctx.dispatcher.invoke(CREATE_GOAL, input, as);

    expect(retried).toEqual({
      ok: true,
      value: first.ok && first.value,
      meta: { outcome: "replayed" },
    });
    expect(await activeGoalsOf(user.id)).toHaveLength(1);
  });

  test("returns conflict for the same id with different input, and keeps the first", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const input = weightGoal();
    await ctx.dispatcher.invoke(CREATE_GOAL, input, as);

    const result = await ctx.dispatcher.invoke(
      CREATE_GOAL,
      { ...input, target: { value: 75, unit: "kg" } },
      as,
    );

    expect(result).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(await activeGoalsOf(user.id)).toMatchObject([{ target: { value: 80 } }]);
  });

  test("returns not_found for an id another user's goal already has", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const input = weightGoal();
    await ctx.dispatcher.invoke(CREATE_GOAL, input, ctx.as.user(owner.id));

    const result = await ctx.dispatcher.invoke(CREATE_GOAL, input, ctx.as.user(other.id));

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await activeGoalsOf(other.id)).toEqual([]);
  });

  test("returns unavailable for a metric no registered module offers", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      CREATE_GOAL,
      weightGoal({ metricId: "modules.biometrics.weight" }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "unavailable" } });
  });

  test.each([
    ["a unit of another dimension", { target: { value: 80, unit: "cm" } }, ["target", "unit"]],
    ["an unknown unit", { target: { value: 80, unit: "stone" } }, ["target", "unit"]],
    ["an unknown direction", { direction: "about" }, ["direction"]],
    ["a kind other than reach", { kind: "recurring" }, ["kind"]],
    ["a deadline that is not a calendar date", { deadline: "30 June" }, ["deadline"]],
    ["an id that is not a UUIDv7", { id: "019ca8bb-b5c0-4000-8000-000000000001" }, ["id"]],
  ])("rejects %s as invalid_input on that field", async (_, overrides, path) => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      CREATE_GOAL,
      weightGoal(overrides),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ path }] } },
    });
  });

  test("rejects a user id in the input as invalid_input", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      CREATE_GOAL,
      weightGoal({ userId: user.id }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("denies an agent principal, even on a user's own data, storing nothing", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(CREATE_GOAL, weightGoal(), ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await activeGoalsOf(user.id)).toEqual([]);
  });

  test("over HTTP, answers 201 when created, 200 when replayed and 422 for a broken rule", async () => {
    const user = await ctx.createUser();
    const post = (body: unknown) =>
      ctx.app.request("/api/capabilities/modules/goals/createGoal", {
        method: "POST",
        headers: { "content-type": "application/json", "x-wellkin-dev-user": user.id },
        body: JSON.stringify(body),
      });
    const input = weightGoal();

    const created = await post(input);
    const replayed = await post(input);
    const duplicate = await post(weightGoal());

    expect([created.status, replayed.status, duplicate.status]).toEqual([201, 200, 422]);
  });

  test("records the created goal in its history, attributed to the principal", async () => {
    const user = await ctx.createUser();
    const input = weightGoal();

    await ctx.dispatcher.invoke(CREATE_GOAL, input, ctx.as.user(user.id));

    // History has no read capability yet, so this reads the table: the pattern's only outcome.
    const { rows } = await ctx.db.execute(sql`
      SELECT op, principal_kind, principal_id, snapshot ->> 'target' AS target
      FROM mod_goals.goal_history WHERE entity_id = ${input.id}
    `);
    expect(rows).toEqual([
      { op: "insert", principal_kind: "user", principal_id: user.id, target: "80" },
    ]);
  });
});
