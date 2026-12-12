import { describe, expect, test } from "vitest";
import { createGoalsTestKit, valueOf } from "./testing/goals-test-kit.ts";

// Now is 2026-03-01T09:30:00Z.
const { ctx, dark, at } = await createGoalsTestKit();

/** Changes the goal at `now` through the user's own edit or close, as version `expectedVersion`. */
async function change(
  userId: string,
  now: string,
  capability: "editGoal" | "closeGoal",
  input: Record<string, unknown>,
) {
  valueOf(await at(now).invoke(`modules.goals.${capability}`, input, ctx.as.user(userId)));
}

const GOAL_HISTORY = "modules.goals.goalHistory";

async function setGoal(userId: string, deadline: string | null = "2026-06-30") {
  const id = ctx.ids.next();
  valueOf(
    await ctx.dispatcher.invoke(
      "modules.goals.createGoal",
      {
        id,
        metricId: "modules.scale.weight",
        kind: "reach",
        direction: "at_most",
        target: { value: 80, unit: "kg" },
        ...(deadline === null ? {} : { deadline }),
      },
      ctx.as.user(userId),
    ),
  );
  return id;
}

describe("modules.goals.goalHistory", () => {
  test("a new goal's history is its creation, with the target and deadline it was set with", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(GOAL_HISTORY, { id }, ctx.as.user(user.id));

    expect(result).toEqual({
      ok: true,
      value: {
        items: [
          {
            kind: "created",
            at: "2026-03-01T09:30:00.000Z",
            target: { value: 80, unit: "kg" },
            deadline: "2026-06-30",
          },
        ],
      },
    });
  });

  test("lists each target and deadline change from → to, then the closing, newest first", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id, null);
    const edit = (now: string, fields: object, expectedVersion: number) =>
      change(user.id, now, "editGoal", { id, ...fields, expectedVersion });
    await edit("2026-03-10T08:00:00Z", { target: { value: 78, unit: "kg" } }, 1);
    await edit("2026-04-02T08:00:00Z", { deadline: "2026-09-30" }, 2);
    await edit("2026-05-05T08:00:00Z", { target: { value: 77.5, unit: "kg" }, deadline: null }, 3);
    await change(user.id, "2026-06-01T08:00:00Z", "closeGoal", {
      id,
      note: "Close enough",
      expectedVersion: 4,
    });

    const result = await ctx.dispatcher.invoke(GOAL_HISTORY, { id }, ctx.as.user(user.id));

    expect(result).toEqual({
      ok: true,
      value: {
        items: [
          { kind: "closed", at: "2026-06-01T08:00:00.000Z", note: "Close enough" },
          {
            kind: "target_changed",
            at: "2026-05-05T08:00:00.000Z",
            from: { value: 78, unit: "kg" },
            to: { value: 77.5, unit: "kg" },
          },
          {
            kind: "deadline_changed",
            at: "2026-05-05T08:00:00.000Z",
            from: "2026-09-30",
            to: null,
          },
          {
            kind: "deadline_changed",
            at: "2026-04-02T08:00:00.000Z",
            from: null,
            to: "2026-09-30",
          },
          {
            kind: "target_changed",
            at: "2026-03-10T08:00:00.000Z",
            from: { value: 80, unit: "kg" },
            to: { value: 78, unit: "kg" },
          },
          {
            kind: "created",
            at: "2026-03-01T09:30:00.000Z",
            target: { value: 80, unit: "kg" },
            deadline: null,
          },
        ],
      },
    });
  });

  test("leaves out an edit that changes neither target nor deadline", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);
    await change(user.id, "2026-03-10T08:00:00Z", "editGoal", {
      id,
      target: { value: 80, unit: "kg" },
      deadline: "2026-06-30",
      expectedVersion: 1,
    });

    const result = await ctx.dispatcher.invoke(GOAL_HISTORY, { id }, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: true, value: { items: [{ kind: "created" }] } });
  });

  test("reads a goal's history while its metric's module is dark", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await dark().invoke(GOAL_HISTORY, { id }, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: true, value: { items: [{ kind: "created" }] } });
  });

  test("returns not_found for a goal that does not exist or is another user's", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const id = await setGoal(owner.id);

    const missing = await ctx.dispatcher.invoke(
      GOAL_HISTORY,
      { id: ctx.ids.next() },
      ctx.as.user(owner.id),
    );
    const notTheirs = await ctx.dispatcher.invoke(GOAL_HISTORY, { id }, ctx.as.user(other.id));

    expect(missing).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(notTheirs).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("is denied to an agent", async () => {
    const user = await ctx.createUser();
    const id = await setGoal(user.id);

    const result = await ctx.dispatcher.invoke(GOAL_HISTORY, { id }, ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});
