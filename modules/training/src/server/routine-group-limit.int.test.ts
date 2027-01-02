import { grantAdministrator } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { expect, test } from "vitest";
import { trainingServer } from "../../server.ts";
import { MAX_ROUTINE_GROUPS } from "../routine/group-input.ts";
import { writeSeedRoutineGroups } from "../seed/write-routine-groups.ts";
import { writeSeedRoutines } from "../seed/write-routines.ts";
import { STARTERS } from "../starter/catalogue.ts";

// Its own database: filling the catalogue to its limit would refuse every other test's new group.
const ctx = await createTestContext({ modules: [trainingServer] });
const administrator = await ctx.createUser();
await grantAdministrator(ctx.db, ctx, {
  userId: administrator.id,
  grantedBy: { kind: "system", id: "operator" },
});
const ROUTINE = ctx.ids.next();
const create = (name: string) =>
  ctx.dispatcher.invoke(
    "modules.training.createRoutineGroup",
    { id: ctx.ids.next(), name, routines: [ROUTINE] },
    { principal: { kind: "user", id: administrator.id }, subject: { kind: "global" } },
  );

test("an administrator can't add a group past the most there may be", async () => {
  const now = new Date("2026-03-01T09:30:00Z");
  await ctx.seed(async (tx) => {
    await writeSeedRoutines(tx, [{ id: ROUTINE, ownerId: null, name: "Circuit", steps: [] }], now);
    await writeSeedRoutineGroups(
      tx,
      Array.from({ length: MAX_ROUTINE_GROUPS - STARTERS.groups.length - 1 }, (_, index) => ({
        id: ctx.ids.next(),
        name: `Group ${index + 1}`,
        routines: [ROUTINE],
      })),
      now,
    );
  });

  expect(await create("The last one")).toMatchObject({ ok: true });
  expect(await create("One too many")).toMatchObject({
    ok: false,
    error: {
      code: "rule_violation",
      details: { violations: [{ field: "id", rule: "too_many" }] },
    },
  });
});
