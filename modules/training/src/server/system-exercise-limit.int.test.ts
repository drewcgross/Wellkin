import { grantAdministrator, type Invocation } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { expect, test } from "vitest";
import { trainingServer } from "../../server.ts";
import { BASELINE } from "../baseline/catalogue.ts";
import { writeSeedExercises } from "../seed/write-exercises.ts";
import { MAX_SYSTEM_EXERCISES } from "./exercise-writes.ts";
import { baselineId } from "./import-baseline.ts";

// Its own database: filling the system catalogue to its limit would refuse every other test's
// new system exercise.
const ctx = await createTestContext({ modules: [trainingServer] });
const administrator = await ctx.createUser();
await grantAdministrator(ctx.db, ctx, {
  userId: administrator.id,
  grantedBy: { kind: "system", id: "operator" },
});
const onGlobal: Invocation = {
  principal: { kind: "user", id: administrator.id },
  subject: { kind: "global" },
};
const create = (name: string) =>
  ctx.dispatcher.invoke(
    "modules.training.createSystemExercise",
    {
      id: ctx.ids.next(),
      name,
      activityCategoryId: baselineId("activity", "strength"),
      equipmentRequirement: { kind: "none" },
    },
    onGlobal,
  );

test("an administrator can't add a system exercise past the most there may be, retired ones counted", async () => {
  const now = new Date("2026-03-01T09:30:00Z");
  // All but one already there, the shipped baseline's among them, and one of them retired.
  await ctx.seed((tx) =>
    writeSeedExercises(
      tx,
      Array.from({ length: MAX_SYSTEM_EXERCISES - BASELINE.exercises.length - 1 }, (_, index) => ({
        id: ctx.ids.next(),
        ownerId: null,
        name: `Drill ${index + 1}`,
        activity: "strength",
        equipment: { kind: "none" },
        performanceFields: ["repetitions"],
        retiredAt: index === 0 ? now : null,
      })),
      now,
    ),
  );

  expect(await create("The last one")).toMatchObject({ ok: true });
  expect(await create("One too many")).toMatchObject({
    ok: false,
    error: {
      code: "rule_violation",
      details: { violations: [{ field: "id", rule: "too_many" }] },
    },
  });
});
