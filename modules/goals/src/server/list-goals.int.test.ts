import { describe, expect, test } from "vitest";
import { z } from "zod";
import { createGoalsTestKit, valueOf } from "./testing/goals-test-kit.ts";

// Now is 2026-03-01T09:30:00Z; goals are set on 2026-01-01 unless a test says otherwise.
const { ctx, scale, at, dark } = await createGoalsTestKit();
const january = at("2026-01-01T12:00:00Z");

const CREATE_GOAL = "modules.goals.createGoal";
const LIST_GOALS = "modules.goals.listGoals";
const WEIGHT = "modules.scale.weight";

const goalPage = z.object({
  items: z.array(z.object({ id: z.string(), progress: z.unknown(), deadlinePassed: z.boolean() })),
  nextCursor: z.string().nullable(),
});

async function setGoal(userId: string, overrides: Record<string, unknown> = {}, by = january) {
  const id = ctx.ids.next();
  valueOf(
    await by.invoke(
      CREATE_GOAL,
      {
        id,
        metricId: WEIGHT,
        kind: "reach",
        direction: "at_most",
        target: { value: 80, unit: "kg" },
        ...overrides,
      },
      ctx.as.user(userId),
    ),
  );
  return id;
}

async function list(userId: string, input: Record<string, unknown> = { state: "active" }) {
  return goalPage.parse(
    valueOf(await ctx.dispatcher.invoke(LIST_GOALS, input, ctx.as.user(userId))),
  );
}

describe("modules.goals.listGoals", () => {
  test("lists the user's active goals newest first, and none of another user's", async () => {
    const user = await ctx.createUser();
    const other = await ctx.createUser();
    const older = await setGoal(user.id);
    const newer = await setGoal(
      user.id,
      {
        metricId: "modules.scale.body-fat",
        target: { value: 20, unit: "percent" },
      },
      ctx.dispatcher,
    );
    await setGoal(other.id);

    const page = await list(user.id);

    expect(page.items.map(({ id }) => id)).toEqual([newer, older]);
    expect(page.nextCursor).toBeNull();
  });

  test("lists no closed goals while every goal is active", async () => {
    const user = await ctx.createUser();
    await setGoal(user.id);

    expect(await list(user.id, { state: "closed" })).toEqual({ items: [], nextCursor: null });
  });

  test("pages with a cursor", async () => {
    const user = await ctx.createUser();
    const first = await setGoal(user.id);
    const second = await setGoal(user.id, {
      metricId: "modules.scale.body-fat",
      target: { value: 20, unit: "percent" },
    });

    const one = await list(user.id, { state: "active", limit: 1 });
    const two = await list(user.id, { state: "active", limit: 1, cursor: one.nextCursor });

    expect(one.items.map(({ id }) => id)).toEqual([second]);
    expect(two).toMatchObject({ items: [{ id: first }], nextCursor: null });
  });

  test("describes progress from the values since the goal started", async () => {
    const user = await ctx.createUser();
    // Before the start: meets the target, but does not count as first met.
    scale.record(user.id, WEIGHT, 79, "2025-12-20T08:00:00Z");
    scale.record(user.id, WEIGHT, 83, "2026-01-10T08:00:00Z");
    scale.record(user.id, WEIGHT, 79.5, "2026-02-01T08:00:00Z");
    scale.record(user.id, WEIGHT, 80.5, "2026-02-20T08:00:00Z");
    await setGoal(user.id);

    const [goal] = (await list(user.id)).items;

    expect(goal?.progress).toEqual({
      available: true,
      current: { takenAt: "2026-02-20T08:00:00.000Z", value: { value: 80.5, unit: "kg" } },
      remaining: { value: 0.5, unit: "kg" },
      met: false,
      firstMetAt: "2026-02-01T08:00:00.000Z",
    });
  });

  test("is met, with nothing remaining, when the current value is exactly the target", async () => {
    const user = await ctx.createUser();
    scale.record(user.id, "modules.scale.body-fat", 18, "2026-01-05T08:00:00Z");
    scale.record(user.id, "modules.scale.body-fat", 21, "2026-02-05T08:00:00Z");
    await setGoal(user.id, {
      metricId: "modules.scale.body-fat",
      direction: "at_least",
      target: { value: 21, unit: "percent" },
    });

    const [goal] = (await list(user.id)).items;

    expect(goal?.progress).toEqual({
      available: true,
      current: { takenAt: "2026-02-05T08:00:00.000Z", value: { value: 21, unit: "percent" } },
      remaining: null,
      met: true,
      firstMetAt: "2026-02-05T08:00:00.000Z",
    });
  });

  test("takes the current value from before the start until one is taken since", async () => {
    const user = await ctx.createUser();
    scale.record(user.id, WEIGHT, 84, "2025-12-01T08:00:00Z");
    scale.record(user.id, WEIGHT, 83, "2025-12-28T08:00:00Z");
    await setGoal(user.id);

    const [goal] = (await list(user.id)).items;

    expect(goal?.progress).toEqual({
      available: true,
      current: { takenAt: "2025-12-28T08:00:00.000Z", value: { value: 83, unit: "kg" } },
      remaining: { value: 3, unit: "kg" },
      met: false,
      firstMetAt: null,
    });
  });

  test("has no current value, remaining or met before the metric's first value", async () => {
    const user = await ctx.createUser();
    await setGoal(user.id);

    const [goal] = (await list(user.id)).items;

    expect(goal?.progress).toEqual({
      available: true,
      current: null,
      remaining: null,
      met: false,
      firstMetAt: null,
    });
  });

  test("states that the deadline has passed after its day, not on it", async () => {
    const user = await ctx.createUser();
    const passed = await setGoal(user.id, { deadline: "2026-02-28" });
    const today = await setGoal(user.id, {
      metricId: "modules.scale.body-fat",
      target: { value: 20, unit: "percent" },
      deadline: "2026-03-01",
    });

    const byId = new Map((await list(user.id)).items.map((goal) => [goal.id, goal]));

    expect(byId.get(passed)?.deadlinePassed).toBe(true);
    expect(byId.get(today)?.deadlinePassed).toBe(false);
  });

  test("keeps a goal whose metric's module is dark, with progress unavailable", async () => {
    const user = await ctx.createUser();
    scale.record(user.id, WEIGHT, 83, "2026-02-01T08:00:00Z");
    const id = await setGoal(user.id);

    const result = await dark().invoke(LIST_GOALS, { state: "active" }, ctx.as.user(user.id));

    expect(result).toMatchObject({
      ok: true,
      value: { items: [{ id, target: { value: 80, unit: "kg" }, progress: { available: false } }] },
    });
  });

  test.each([
    ["an unknown state", { state: "met" }],
    ["a malformed cursor", { state: "active", cursor: "not-a-cursor" }],
    ["a user id", { state: "active", userId: "019ca8bb-b5c0-7000-8000-000000000001" }],
  ])("rejects %s as invalid_input", async (_, input) => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(LIST_GOALS, input, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("is denied to an agent", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      LIST_GOALS,
      { state: "active" },
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});
