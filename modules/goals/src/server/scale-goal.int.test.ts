import { describe, expect, test } from "vitest";
import { createGoalsTestKit, valueOf } from "./testing/goals-test-kit.ts";

// Goals on a scale metric (spec #51): values are whole numbers from min to max, in the unit
// `scale:<min>-<max>`. Now is 2026-03-01T09:30:00Z.
const { ctx, scale } = await createGoalsTestKit();

const PAIN = "modules.scale.pain";
const UNIT = "scale:0-10";
const pain = { id: PAIN, name: { text: "Pain" }, values: "modules.scale.metricValues" };

async function userWithPain() {
  const user = await ctx.createUser();
  scale.declare(user.id, { ...pain, scale: { min: 0, max: 10 } });
  return user;
}

function createGoal(userId: string, target: { value: number; unit: string }, id = ctx.ids.next()) {
  return ctx.dispatcher.invoke(
    "modules.goals.createGoal",
    { id, metricId: PAIN, kind: "reach", direction: "at_most", target, deadline: null },
    ctx.as.user(userId),
  );
}

describe("a goal on a scale metric", () => {
  test("takes a whole-number target in the scale's unit, with progress from its values", async () => {
    const user = await userWithPain();
    scale.record(user.id, PAIN, 6, "2026-02-28T08:00:00Z");

    const result = await createGoal(user.id, { value: 3, unit: UNIT });

    expect(result).toMatchObject({
      ok: true,
      value: {
        metricId: PAIN,
        target: { value: 3, unit: UNIT },
        progress: {
          available: true,
          current: { takenAt: "2026-02-28T08:00:00.000Z", value: { value: 6, unit: UNIT } },
          remaining: { value: 3, unit: UNIT },
          met: false,
        },
      },
    });
  });

  test("replays a retried create", async () => {
    const user = await userWithPain();
    const id = ctx.ids.next();
    valueOf(await createGoal(user.id, { value: 3, unit: UNIT }, id));

    const retried = await createGoal(user.id, { value: 3, unit: UNIT }, id);

    expect(retried).toMatchObject({ ok: true, meta: { outcome: "replayed" } });
  });

  test("rejects a target in another unit, another scale's included, as invalid_input", async () => {
    const user = await userWithPain();

    const quantity = await createGoal(user.id, { value: 3, unit: "count" });
    const otherScale = await createGoal(user.id, { value: 3, unit: "scale:0-5" });

    for (const result of [quantity, otherScale]) {
      expect(result).toMatchObject({
        ok: false,
        error: { code: "invalid_input", details: { issues: [{ path: ["target", "unit"] }] } },
      });
    }
  });

  test("rejects a target that is not a whole number, or outside the scale's bounds", async () => {
    const user = await userWithPain();

    const fraction = await createGoal(user.id, { value: 2.5, unit: UNIT });
    const above = await createGoal(user.id, { value: 11, unit: UNIT });

    expect(fraction).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "target", rule: "not_whole_number" }] },
      },
    });
    expect(above).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "target", rule: "outside_limits" }] },
      },
    });
  });

  test("edits the target to another whole number, never to a fraction", async () => {
    const user = await userWithPain();
    const id = ctx.ids.next();
    valueOf(await createGoal(user.id, { value: 3, unit: UNIT }, id));
    const edit = (value: number, expectedVersion: number) =>
      ctx.dispatcher.invoke(
        "modules.goals.editGoal",
        { id, target: { value, unit: UNIT }, expectedVersion },
        ctx.as.user(user.id),
      );

    const fraction = await edit(1.5, 1);
    const whole = await edit(2, 1);

    expect(fraction).toMatchObject({
      ok: false,
      error: { details: { violations: [{ field: "target", rule: "not_whole_number" }] } },
    });
    expect(whole).toMatchObject({ ok: true, value: { target: { value: 2, unit: UNIT } } });
  });

  test("becomes unavailable once the scale's bounds change", async () => {
    const user = await userWithPain();
    const id = ctx.ids.next();
    valueOf(await createGoal(user.id, { value: 3, unit: UNIT }, id));
    scale.declare(user.id, { ...pain, scale: { min: 1, max: 5 } });

    const result = await ctx.dispatcher.invoke(
      "modules.goals.getGoal",
      { id },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { target: { value: 3, unit: UNIT }, progress: { available: false } },
    });
  });
});
