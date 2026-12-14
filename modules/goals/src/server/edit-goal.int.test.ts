import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { createGoalsTestKit, valueOf } from "./testing/goals-test-kit.ts";

// Now is 2026-03-01T09:30:00Z.
const { ctx, scale, at, dark } = await createGoalsTestKit();

const EDIT_GOAL = "modules.goals.editGoal";
const WEIGHT = "modules.scale.weight";

async function setGoal(userId: string, overrides: Record<string, unknown> = {}) {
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
        ...overrides,
      },
      ctx.as.user(userId),
    ),
  );
  return id;
}

async function goalOf(userId: string, id: string) {
  return valueOf(await ctx.dispatcher.invoke("modules.goals.getGoal", { id }, ctx.as.user(userId)));
}

function ruleViolation(field: string, rule: string) {
  return {
    ok: false,
    error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
  };
}

describe("modules.goals.editGoal", () => {
  test("changes the target and deadline as the next version, with fresh progress", async () => {
    const user = await ctx.createUser();
    scale.record(user.id, WEIGHT, 79, "2026-02-27T08:00:00Z");
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_GOAL,
      { id, target: { value: 78, unit: "kg" }, deadline: "2026-09-30", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        id,
        direction: "at_most",
        target: { value: 78, unit: "kg" },
        deadline: "2026-09-30",
        state: "active",
        version: 2,
        progress: { available: true, met: false, remaining: { value: 1, unit: "kg" } },
      },
    });
    expect(await goalOf(user.id, id)).toMatchObject({ target: { value: 78 }, version: 2 });
  });

  test("converts a target in another unit of the metric's dimension", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_GOAL,
      { id, target: { value: 170, unit: "lb" }, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { target: { value: 77.1107029, unit: "kg" }, deadline: "2026-06-30" },
    });
  });

  test("clears the deadline with null and keeps fields left out", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_GOAL,
      { id, deadline: null, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { target: { value: 80, unit: "kg" }, deadline: null, version: 2 },
    });
  });

  test("stores nothing for an edit that changes nothing", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_GOAL,
      { id, target: { value: 80, unit: "kg" }, deadline: "2026-06-30", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: true, value: { version: 1 } });
  });

  test("returns conflict with the current version for a stale expectedVersion", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);
    const as = ctx.as.user(user.id);
    await ctx.dispatcher.invoke(EDIT_GOAL, { id, deadline: null, expectedVersion: 1 }, as);

    const result = await ctx.dispatcher.invoke(
      EDIT_GOAL,
      { id, target: { value: 75, unit: "kg" }, expectedVersion: 1 },
      as,
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "conflict", details: { currentVersion: 2 } },
    });
    expect(await goalOf(user.id, id)).toMatchObject({ target: { value: 80 }, version: 2 });
  });

  test("returns not_found for a goal that does not exist or is another user's", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const id = await setGoal(owner.id);
    const edit = { deadline: null, expectedVersion: 1 };

    const missing = await ctx.dispatcher.invoke(
      EDIT_GOAL,
      { id: ctx.ids.next(), ...edit },
      ctx.as.user(owner.id),
    );
    const others = await ctx.dispatcher.invoke(EDIT_GOAL, { id, ...edit }, ctx.as.user(other.id));

    expect(missing).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(others).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await goalOf(owner.id, id)).toMatchObject({ deadline: "2026-06-30", version: 1 });
  });

  test("rejects a changed target outside the metric's limits as a rule_violation", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_GOAL,
      { id, target: { value: 10, unit: "kg" }, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject(ruleViolation("target", "outside_limits"));
    expect(await goalOf(user.id, id)).toMatchObject({ target: { value: 80 }, version: 1 });
  });

  test("rejects a changed deadline before today in the user's timezone as a rule_violation", async () => {
    const user = await ctx.createUser({ timeZone: "Pacific/Pago_Pago" });
    const id = await setGoal(user.id);

    // 09:30 UTC is still 28 February in Pago Pago (UTC-11), so that day is allowed.
    const today = await ctx.dispatcher.invoke(
      EDIT_GOAL,
      { id, deadline: "2026-02-28", expectedVersion: 1 },
      ctx.as.user(user.id),
    );
    const past = await ctx.dispatcher.invoke(
      EDIT_GOAL,
      { id, deadline: "2026-02-27", expectedVersion: 2 },
      ctx.as.user(user.id),
    );

    expect(today).toMatchObject({ ok: true, value: { deadline: "2026-02-28" } });
    expect(past).toMatchObject(ruleViolation("deadline", "in_past"));
  });

  test("keeps a deadline that has since passed through a target edit", async () => {
    const user = await ctx.createUser();
    const id = ctx.ids.next();
    valueOf(
      await at("2026-01-01T09:00:00Z").invoke(
        "modules.goals.createGoal",
        {
          id,
          metricId: WEIGHT,
          kind: "reach",
          direction: "at_most",
          target: { value: 80, unit: "kg" },
          deadline: "2026-02-01",
        },
        ctx.as.user(user.id),
      ),
    );

    const result = await ctx.dispatcher.invoke(
      EDIT_GOAL,
      { id, target: { value: 79, unit: "kg" }, deadline: "2026-02-01", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { target: { value: 79 }, deadline: "2026-02-01", deadlinePassed: true },
    });
  });

  test("returns unavailable while no module offers the goal's metric: it is read-only", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await dark().invoke(
      EDIT_GOAL,
      { id, deadline: null, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "unavailable" } });
    expect(await goalOf(user.id, id)).toMatchObject({ deadline: "2026-06-30", version: 1 });
  });

  test.each([
    [
      "a target in a unit of another dimension",
      { target: { value: 80, unit: "cm" } },
      ["target", "unit"],
    ],
    ["a direction", { direction: "at_least" }, []],
    ["a metric", { metricId: "modules.scale.body-fat" }, []],
    ["a deadline that is not a calendar date", { deadline: "30 June" }, ["deadline"]],
    ["a missing expectedVersion", { expectedVersion: undefined }, ["expectedVersion"]],
  ])("rejects %s as invalid_input", async (_, overrides, path) => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_GOAL,
      { id, expectedVersion: 1, ...overrides },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ path }] } },
    });
    expect(await goalOf(user.id, id)).toMatchObject({ direction: "at_most", version: 1 });
  });

  test("denies an agent principal, even on a user's own goal, keeping it", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_GOAL,
      { id, deadline: null, expectedVersion: 1 },
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await goalOf(user.id, id)).toMatchObject({ deadline: "2026-06-30", version: 1 });
  });

  test("over HTTP, answers 200 when edited, 409 when stale and 422 for a broken rule", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);
    const post = (body: unknown) =>
      ctx.app.request("/api/capabilities/modules/goals/editGoal", {
        method: "POST",
        headers: { "content-type": "application/json", "x-wellkin-dev-user": user.id },
        body: JSON.stringify(body),
      });

    const edited = await post({ id, deadline: null, expectedVersion: 1 });
    const stale = await post({ id, deadline: null, expectedVersion: 1 });
    const broken = await post({ id, target: { value: 1, unit: "kg" }, expectedVersion: 2 });

    expect([edited.status, stale.status, broken.status]).toEqual([200, 409, 422]);
  });

  test("records the change in the goal's history, attributed to the principal", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    await ctx.dispatcher.invoke(
      EDIT_GOAL,
      { id, target: { value: 78, unit: "kg" }, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    // History has no read capability yet, so this reads the table: the pattern's only outcome.
    const { rows } = await ctx.db.execute(sql`
      SELECT op, principal_kind, principal_id, snapshot ->> 'target' AS target
      FROM mod_goals.goal_history WHERE entity_id = ${id} ORDER BY history_id
    `);
    expect(rows).toEqual([
      { op: "insert", principal_kind: "user", principal_id: user.id, target: "80" },
      { op: "update", principal_kind: "user", principal_id: user.id, target: "78" },
    ]);
  });
});
