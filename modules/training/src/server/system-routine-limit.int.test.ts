import { grantAdministrator, type Invocation } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { expect, test } from "vitest";
import { trainingServer } from "../../server.ts";
import { writeSeedRoutines } from "../seed/write-routines.ts";
import { STARTERS } from "../starter/catalogue.ts";
import { MAX_SYSTEM_ROUTINES } from "./routine-writes.ts";

// Its own database: filling the system catalogue to its limit would refuse every other test's
// new system routine.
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
    "modules.training.createSystemRoutine",
    { id: ctx.ids.next(), name, steps: [] },
    onGlobal,
  );

test("an administrator can't add a system routine past the most there may be", async () => {
  await ctx.seed((tx) =>
    writeSeedRoutines(
      tx,
      Array.from({ length: MAX_SYSTEM_ROUTINES - STARTERS.routines.length - 1 }, (_, index) => ({
        id: ctx.ids.next(),
        ownerId: null,
        name: `Circuit ${index + 1}`,
        steps: [],
      })),
      new Date("2026-03-01T09:30:00Z"),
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
