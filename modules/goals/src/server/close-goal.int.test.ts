import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { createGoalsTestKit, valueOf } from "./testing/goals-test-kit.ts";

// Now is 2026-03-01T09:30:00Z.
const { ctx, scale, at, dark } = await createGoalsTestKit();

const CLOSE_GOAL = "modules.goals.closeGoal";
const WEIGHT = "modules.scale.weight";

async function setGoal(userId: string, now = "2026-02-01T09:00:00Z") {
  const id = ctx.ids.next();
  valueOf(
    await at(now).invoke(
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

async function goalOf(userId: string, id: string) {
  return valueOf(await ctx.dispatcher.invoke("modules.goals.getGoal", { id }, ctx.as.user(userId)));
}

describe("modules.goals.closeGoal", () => {
  test("closes an active goal with a trimmed note, now, as the next version", async () => {
    const user = await ctx.createUser();
    scale.record(user.id, WEIGHT, 79.5, "2026-02-20T08:00:00Z");
    scale.record(user.id, WEIGHT, 81, "2026-02-25T08:00:00Z");
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(
      CLOSE_GOAL,
      { id, note: "  Moved on to strength.  ", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        id,
        state: "closed",
        closingNote: "Moved on to strength.",
        closedAt: "2026-03-01T09:30:00.000Z",
        version: 2,
        progress: { available: true, met: false, firstMetAt: "2026-02-20T08:00:00.000Z" },
      },
    });
    expect(await goalOf(user.id, id)).toMatchObject({ state: "closed", version: 2 });
  });

  test("closes without a note, and stores an empty note as none", async () => {
    const user = await ctx.createUser();
    const withoutNote = await setGoal(user.id);

    const none = await ctx.dispatcher.invoke(
      CLOSE_GOAL,
      { id: withoutNote, expectedVersion: 1 },
      ctx.as.user(user.id),
    );
    // The metric is free for a new goal once the first is closed.
    const blank = await ctx.dispatcher.invoke(
      CLOSE_GOAL,
      { id: await setGoal(user.id), note: "   ", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(none).toMatchObject({ ok: true, value: { state: "closed", closingNote: null } });
    expect(blank).toMatchObject({ ok: true, value: { state: "closed", closingNote: null } });
  });

  test("accepts a note of 500 characters and rejects 501 as a rule_violation on note", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);
    const as = ctx.as.user(user.id);

    const tooLong = await ctx.dispatcher.invoke(
      CLOSE_GOAL,
      { id, note: "é".repeat(501), expectedVersion: 1 },
      as,
    );
    const longest = await ctx.dispatcher.invoke(
      CLOSE_GOAL,
      { id, note: "😀".repeat(500), expectedVersion: 1 },
      as,
    );

    expect(tooLong).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "note", rule: "too_long" }] },
      },
    });
    expect(longest).toMatchObject({ ok: true, value: { state: "closed" } });
  });

  test("rejects closing a closed goal as a rule_violation on state: it can't be reopened or changed", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);
    const as = ctx.as.user(user.id);
    await ctx.dispatcher.invoke(CLOSE_GOAL, { id, note: "Done", expectedVersion: 1 }, as);

    const again = await ctx.dispatcher.invoke(
      CLOSE_GOAL,
      { id, note: "Again", expectedVersion: 2 },
      as,
    );
    const edit = await ctx.dispatcher.invoke(
      "modules.goals.editGoal",
      { id, target: { value: 70, unit: "kg" }, expectedVersion: 2 },
      as,
    );

    const closed = { field: "state", rule: "closed" };
    expect(again).toMatchObject({
      ok: false,
      error: { code: "rule_violation", details: { violations: [closed] } },
    });
    expect(edit).toMatchObject({
      ok: false,
      error: { code: "rule_violation", details: { violations: [closed] } },
    });
    expect(await goalOf(user.id, id)).toMatchObject({
      closingNote: "Done",
      target: { value: 80 },
      version: 2,
    });
  });

  test("returns conflict with the current version for a stale expectedVersion", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);
    const as = ctx.as.user(user.id);
    await ctx.dispatcher.invoke(
      "modules.goals.editGoal",
      { id, deadline: null, expectedVersion: 1 },
      as,
    );

    const result = await ctx.dispatcher.invoke(CLOSE_GOAL, { id, expectedVersion: 1 }, as);

    expect(result).toMatchObject({
      ok: false,
      error: { code: "conflict", details: { currentVersion: 2 } },
    });
    expect(await goalOf(user.id, id)).toMatchObject({ state: "active" });
  });

  test("returns not_found for a goal that does not exist or is another user's", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const id = await setGoal(owner.id);

    const missing = await ctx.dispatcher.invoke(
      CLOSE_GOAL,
      { id: ctx.ids.next(), expectedVersion: 1 },
      ctx.as.user(owner.id),
    );
    const others = await ctx.dispatcher.invoke(
      CLOSE_GOAL,
      { id, expectedVersion: 1 },
      ctx.as.user(other.id),
    );

    expect(missing).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(others).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await goalOf(owner.id, id)).toMatchObject({ state: "active" });
  });

  test("returns unavailable while no module offers the goal's metric: it is read-only", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await dark().invoke(
      CLOSE_GOAL,
      { id, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "unavailable" } });
    expect(await goalOf(user.id, id)).toMatchObject({ state: "active" });
  });

  test.each([
    ["a note that is not a string", { note: 5 }, ["note"]],
    ["a closing time", { closedAt: "2026-01-01T00:00:00Z" }, []],
    ["an id that is not a UUID", { id: "goal-1" }, ["id"]],
  ])("rejects %s as invalid_input", async (_, overrides, path) => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(
      CLOSE_GOAL,
      { id, expectedVersion: 1, ...overrides },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ path }] } },
    });
    expect(await goalOf(user.id, id)).toMatchObject({ state: "active" });
  });

  test("denies an agent principal, even on a user's own goal, keeping it active", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(
      CLOSE_GOAL,
      { id, expectedVersion: 1 },
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await goalOf(user.id, id)).toMatchObject({ state: "active" });
  });

  test("over HTTP, answers 200 when closed, 409 when stale and 422 once closed", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);
    const post = (body: unknown) =>
      ctx.app.request("/api/capabilities/modules/goals/closeGoal", {
        method: "POST",
        headers: { "content-type": "application/json", "x-wellkin-dev-user": user.id },
        body: JSON.stringify(body),
      });

    const closed = await post({ id, expectedVersion: 1 });
    const stale = await post({ id, expectedVersion: 1 });
    const again = await post({ id, expectedVersion: 2 });

    expect([closed.status, stale.status, again.status]).toEqual([200, 409, 422]);
  });

  test("records the closing in the goal's history, attributed to the principal", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    await ctx.dispatcher.invoke(
      CLOSE_GOAL,
      { id, note: "Done", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    // History has no read capability yet, so this reads the table: the pattern's only outcome.
    const { rows } = await ctx.db.execute(sql`
      SELECT op, principal_kind, snapshot ->> 'state' AS state,
        snapshot ->> 'closing_note' AS note
      FROM mod_goals.goal_history WHERE entity_id = ${id} ORDER BY history_id
    `);
    expect(rows).toEqual([
      { op: "insert", principal_kind: "user", state: "active", note: null },
      { op: "update", principal_kind: "user", state: "closed", note: "Done" },
    ]);
  });
});
